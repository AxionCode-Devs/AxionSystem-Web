import { useEffect } from 'react'; // 👈 Importante importar esto
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Props {
    allowedRoles?: string[];
}

export const ProtectedRoute = ({ allowedRoles }: Props) => {
    const { user, isAuthenticated, loading, logout } = useAuth();

    // Verificamos si hay un problema con el rol (si está logueado pero no tiene rol)
    const userRol = user?.rol || 'invitado';
    const isRoleProblem = isAuthenticated && (userRol === 'invitado' || userRol === 'undefined');

    // ✅ SOLUCIÓN AL BUCLE: Usamos useEffect para cerrar sesión de forma segura
    useEffect(() => {
        if (isRoleProblem) {
            console.warn("⚠️ Detectado usuario sin rol. Cerrando sesión para recargar...");
            logout();
        }
    }, [isRoleProblem, logout]);

    if (loading) return <div className="p-10 text-center text-gray-500">Cargando permisos...</div>;

    // 1. Si no está logueado o hay problema de rol -> Mandar al Login
    if (!isAuthenticated || !user || isRoleProblem) {
        return <Navigate to="/login" replace />;
    }

    // 2. Si el usuario tiene un rol pero NO es el permitido
    if (allowedRoles && !allowedRoles.includes(userRol)) {
        // Si es 'recepcion' queriendo entrar a admin -> Moverlo a su zona segura
        if (userRol === 'recepcion') {
            return <Navigate to="/dashboard/activos" replace />;
        }
        // Cualquier otro caso -> Login
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};
