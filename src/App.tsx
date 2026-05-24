import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// --- CONTEXTOS ---
import { AuthProvider, useAuth } from './context/AuthContext';
import { ConfirmProvider } from './context/ConfirmContext'; 

import { Toaster } from 'react-hot-toast';

// --- LAYOUTS Y PAGINAS ---
import MainLayout from './components/layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ActivosPage from './pages/ActivosPage';
import MovimientosPage from './pages/movimientos';
import GestionDeActivosPage from './pages/GestionDeActivos';
import HistorialPage from './pages/HistorialPage';
import InventarioPage from './pages/InventarioPage'; 
import DemoBanner from './components/common/DemoBanner';

// ✅ COMPONENTE MEJORADO PARA PROTEGER RUTAS Y PERMISOS
const RutaProtegida = ({ 
    children, 
    permisoRequerido 
}: { 
    children: React.ReactNode, 
    permisoRequerido?: string // Opcional: Si se pasa, validamos permisos
}) => {
    const { isAuthenticated, loading, hasPermission } = useAuth();
    
    // 1. Mientras carga, mostramos spinner
    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#133848]"></div>
            </div>
        );
    }

    // 2. Si no está logueado -> Login
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // 3. Si requiere un permiso específico y NO lo tiene -> Dashboard
    if (permisoRequerido && !hasPermission(permisoRequerido)) {
        return <Navigate to="/dashboard" replace />;
    }
    
    // 4. Todo bien -> Mostrar contenido
    return <>{children}</>;
};

// Definición de las Rutas
function AppRoutes() {
    const { isAuthenticated } = useAuth();

    return (
        <Routes>
            <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" /> : <Login />} />
            <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />

            {/* --- RUTAS PRIVADAS --- */}
            
            {/* Dashboard General (Acceso base) */}
            <Route path="/dashboard" element={
                <RutaProtegida>
                    <MainLayout><Dashboard /></MainLayout>
                </RutaProtegida>
            } />

            {/* Gestión de Activos (Taller) */}
            <Route path="/dashboard/activos" element={
                <RutaProtegida permisoRequerido="ver_activos">
                    <MainLayout><ActivosPage /></MainLayout>
                </RutaProtegida>
            } />

            {/* Movimientos */}
            <Route path="/dashboard/movimientos" element={
                <RutaProtegida permisoRequerido="ver_movimientos">
                    <MainLayout><MovimientosPage /></MainLayout>
                </RutaProtegida>
            } />

            {/* Historial */}
            <Route path="/dashboard/historial" element={
                <RutaProtegida permisoRequerido="ver_historial">
                    <MainLayout><HistorialPage /></MainLayout>
                </RutaProtegida>
            } />

            {/* ✅ Administración (Catálogos) - BLINDADO */}
            <Route path="/dashboard/catalogos" element={
                <RutaProtegida permisoRequerido="ver_admin">
                    <MainLayout><GestionDeActivosPage/></MainLayout>
                </RutaProtegida>
            } />

            {/* Inventario */}
            <Route path="/dashboard/inventario" element={
                <RutaProtegida permisoRequerido="ver_inventario">
                    <MainLayout><InventarioPage /></MainLayout>
                </RutaProtegida>
            } />

            {/* Ruta por defecto para 404 */}
            <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
    );
}

// Componente Principal
function App() {
  return (
    <AuthProvider>
        <ConfirmProvider> 
            <BrowserRouter>
                
                {/* Configuración de Notificaciones */}
                 <Toaster 
                    position="bottom-right" 
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: '#1e293b',
                            color: '#fff',
                        },
                        success: {
                            style: {
                                background: '#f0fdf4',
                                color: '#15803d',
                                border: '1px solid #bbf7d0',
                                fontWeight: 500
                            },
                            iconTheme: { primary: '#15803d', secondary: '#fff' },
                        },
                        error: {
                            style: {
                                background: '#fef2f2',
                                color: '#b91c1c',
                                border: '1px solid #fecaca',
                                fontWeight: 500
                            },
                            iconTheme: { primary: '#b91c1c', secondary: '#fff' },
                        },
                    }}
                />

                <DemoBanner />
                <AppRoutes />
            </BrowserRouter>
        </ConfirmProvider>
    </AuthProvider>
  );
}

export default App;
