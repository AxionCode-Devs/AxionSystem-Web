import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { 
    Home, 
    Truck, 
    ClipboardList, 
    History, 
    Settings, 
    Package, 
    LogOut, 
    ChevronLeft, 
    ChevronRight,
    Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { Logo, LogoIcon } from '../Logo';

// --- CONFIGURACIÓN DE MENÚ INTELIGENTE ---
const NAV_ITEMS = [
    { 
        name: 'Menú Principal', 
        path: '/dashboard', 
        icon: Home, 
        requiredPermission: 'ver_movimientos'
    },
    { 
        name: 'Movimientos', 
        path: '/dashboard/movimientos', 
        icon: Truck, 
        requiredPermission: 'ver_movimientos'
    }, 
    { 
        name: 'Fichas Técnicas', 
        path: '/dashboard/activos', 
        icon: ClipboardList, 
        requiredPermission: 'ver_activos'
    }, 
    { 
        name: 'Historial', 
        path: '/dashboard/historial', 
        icon: History, 
        requiredPermission: 'ver_historial'
    },
    { 
        name: 'Carga de Inventario', 
        path: '/dashboard/inventario', 
        icon: Package, 
        requiredPermission: 'ver_inventario'
    },
    { 
        name: 'Administración', 
        path: '/dashboard/catalogos', 
        icon: Settings, 
        requiredPermission: 'ver_admin'
    }
];

const WIDTH_OPEN = 'w-72';
const WIDTH_CLOSED = 'w-20';

interface MainLayoutProps {
    children: React.ReactNode;
}

const NavItem = ({ item, isActive, isCollapsed }: { item: typeof NAV_ITEMS[0], isActive: boolean, isCollapsed: boolean }) => (
    <li className="relative mb-1 px-3">
        <Link
            to={item.path}
            className={`
                flex items-center h-11 rounded-xl transition-all duration-200 ease-in-out font-medium
                ${isActive 
                    ? 'bg-brand-primary text-white shadow-lg shadow-slate-200' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-brand-primary'}
                ${isCollapsed ? 'justify-center px-0' : 'px-4'}
            `}
            title={isCollapsed ? item.name : ''}
        >
            <div className={`flex items-center justify-center min-w-[24px] shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`}>
                <item.icon size={20} strokeWidth={2} />
            </div>
            <div className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-in-out ${isCollapsed ? 'w-0 opacity-0 ml-0' : 'w-40 opacity-100 ml-3'}`}>
                <span className="text-sm">{item.name}</span>
            </div>
        </Link>
    </li>
);

const MainLayout = ({ children }: MainLayoutProps) => {
    const { user, logout, hasPermission } = useAuth();
    const { confirm } = useConfirm(); 
    const location = useLocation();
    const navigate = useNavigate();
    
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
        return localStorage.getItem('sidebar_state') === 'collapsed';
    });

    useEffect(() => {
        localStorage.setItem('sidebar_state', isSidebarCollapsed ? 'collapsed' : 'expanded');
    }, [isSidebarCollapsed]);

    const filteredNavItems = useMemo(() => {
        return NAV_ITEMS.filter(item => hasPermission(item.requiredPermission));
    }, [hasPermission]);

    useEffect(() => {
        if (location.pathname === '/dashboard') {
            const canSeeHome = hasPermission('ver_movimientos');
            if (!canSeeHome && filteredNavItems.length > 0) {
                navigate(filteredNavItems[0].path, { replace: true });
            }
        }
    }, [location.pathname, hasPermission, filteredNavItems, navigate]);

    // ✅ CORRECCIÓN: Detectamos si estamos en la raíz para ocultar el sidebar
    const isDashboardRoot = location.pathname === '/dashboard';

    const handleLogout = async () => {
        if (await confirm({ title: 'Cerrar Sesión', message: '¿Estás seguro que deseas salir?' })) {
            logout();
            navigate('/login');
        }
    };

    const getIniciales = () => {
        if (user?.nombre) return user.nombre.substring(0, 2).toUpperCase();
        return user?.username?.substring(0, 2).toUpperCase() || 'AU';
    };

    return (
        <div className="flex min-h-screen bg-[#f8f9fa] font-sans text-slate-900 overflow-x-hidden">
            
            {/* ASIDE: Agregado 'hidden' condicional si isDashboardRoot es true */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 flex flex-col bg-white border-r border-slate-200 shadow-xl 
                transition-all duration-300 ease-in-out print:hidden 
                ${isDashboardRoot ? 'hidden' : ''} 
                ${isSidebarCollapsed ? WIDTH_CLOSED : WIDTH_OPEN}
            `}>
                
                {/* Header Logo */}
                <div className="h-20 flex items-center border-b border-slate-100 shrink-0 relative bg-white z-20">
                    <div className={`flex items-center w-full transition-all duration-300 ${isSidebarCollapsed ? 'justify-center px-0' : 'px-6'}`}>
                        {isSidebarCollapsed ? (
                            <LogoIcon size={36} />
                        ) : (
                            <Logo size={36} showText={true} />
                        )}
                    </div>
                    <button 
                        onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
                        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-brand-primary hover:border-brand-primary shadow-sm hover:shadow-md transition-all duration-200 z-50 cursor-pointer"
                    >
                        {isSidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
                    </button>
                </div>

                {/* Navegación */}
                <div className="flex-1 py-6 overflow-y-auto overflow-x-hidden custom-scrollbar flex flex-col justify-between">
                    <nav>
                        <div className={`px-6 mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap overflow-hidden transition-all duration-300 ${isSidebarCollapsed ? 'opacity-0 h-0' : 'opacity-100 h-auto'}`}>
                            Módulos
                        </div>
                        <ul className="space-y-1">
                            {filteredNavItems.map((item) => (
                                <NavItem key={item.path} item={item} isActive={location.pathname === item.path} isCollapsed={isSidebarCollapsed} />
                            ))}
                        </ul>
                    </nav>
                    
                </div>

                {/* Perfil Footer */}
                <div className="border-t border-slate-100 bg-slate-50/50 p-4 shrink-0">
                    <div className={`flex items-center transition-all duration-300 ${isSidebarCollapsed ? 'justify-center' : ''}`}>
                        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-slate-600 shrink-0 font-bold border border-slate-200 shadow-sm text-sm">
                            {getIniciales()}
                        </div>
                        <div className={`flex flex-col ml-3 overflow-hidden whitespace-nowrap transition-all duration-300 ${isSidebarCollapsed ? 'w-0 opacity-0' : 'w-32 opacity-100'}`}>
                            <span className="text-sm font-bold text-slate-800 truncate" title={user?.nombre}>{user?.nombre || user?.username}</span>
                            <span className="text-[10px] text-slate-500 truncate uppercase font-medium bg-slate-200/50 px-1.5 py-0.5 rounded w-fit mt-0.5">
                                {user?.rol || 'Usuario'}
                            </span>
                        </div>
                        {!isSidebarCollapsed && (
                            <button onClick={handleLogout} className="ml-auto text-slate-400 hover:text-brand-primary p-2 rounded-lg hover:bg-white hover:shadow-sm transition-all" title="Salir">
                                <LogOut size={18} />
                            </button>
                        )}
                    </div>
                </div>
            </aside>

            {/* MAIN: Margen 0 si estamos en root, sino respeta el sidebar */}
            <main className={`
                flex-1 transition-all duration-300 ease-in-out print:ml-0 print:w-full relative
                ${isDashboardRoot ? 'ml-0' : (isSidebarCollapsed ? 'ml-20' : 'ml-72')}
            `}>
                <div className={`w-full max-w-[1920px] mx-auto p-6 md:p-8 min-h-[calc(100vh)] print:p-0`}>
                    {children}
                </div>
            </main>
        </div>
    );
};

export default MainLayout;
