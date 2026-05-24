import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react'; 

// Importamos la definición actualizada y el servicio de verificación
import { loginService, verifyTokenService } from '../services/auth';
import type { User } from '../services/auth';

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    login: (user: string, pass: string) => Promise<void>;
    logout: () => void;
    loading: boolean;
    error: string | null;
    hasPermission: (permiso: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // ✅ VERIFICACIÓN ROBUSTA AL INICIAR
    useEffect(() => {
        const checkSession = async () => {
            const savedToken = localStorage.getItem('axionsystem_token'); 
            
            if (savedToken) {
                try {
                    // Preguntamos al Backend: "¿Este token sirve?"
                    const data = await verifyTokenService(savedToken);
                    
                    if (data.success && data.user) {
                        // Si sirve, cargamos los datos frescos del usuario
                        const userWithDefaults = data.user;
                        if (!userWithDefaults.rol) userWithDefaults.rol = 'recepcion';
                        if (!userWithDefaults.permisos) userWithDefaults.permisos = [];
                        
                        setUser(userWithDefaults);
                    } else {
                        throw new Error("Token inválido");
                    }
                } catch (e) {
                    console.warn("Sesión expirada o token inválido. Cerrando sesión.");
                    // Si falla, borramos todo para evitar errores visuales
                    localStorage.removeItem('axionsystem_user_session');
                    localStorage.removeItem('axionsystem_token');
                    setUser(null);
                }
            }
            setLoading(false);
        };

        checkSession();
    }, []);

    const login = async (username: string, pass: string) => {
        setError(null);
        try {
            const data = await loginService(username, pass);
            
            if (data.success && data.user && data.token) {
                const userWithRole = data.user;
                
                // Aseguramos defaults por si acaso
                if (!userWithRole.rol) userWithRole.rol = 'recepcion';
                if (!userWithRole.permisos) userWithRole.permisos = []; 

                setUser(userWithRole);
                
                // Guardamos sesión
                localStorage.setItem('axionsystem_user_session', JSON.stringify(userWithRole));
                localStorage.setItem('axionsystem_token', data.token);
            }
        } catch (err: any) {
            const mensaje = err instanceof Error ? err.message : 'Error desconocido';
            setError(mensaje);
            throw err;
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('axionsystem_user_session');
        localStorage.removeItem('axionsystem_token');
        // Opcional: Redirigir a login si es necesario, pero el App.tsx lo maneja
    };

    const hasPermission = (permisoRequerido: string): boolean => {
        if (!user) return false;
        // God Mode para admin
        if (user.rol === 'admin') return true;
        // Verificación granular
        if (user.permisos && user.permisos.includes(permisoRequerido)) {
            return true;
        }
        return false;
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, loading, error, hasPermission }}>
            {/* No renderizamos la app hasta saber si el usuario está logueado o no */}
            {!loading && children} 
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth debe usarse dentro de un AuthProvider');
    return context;
};
