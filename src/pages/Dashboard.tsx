import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
    Truck, 
    History, 
    Settings, 
    ClipboardList, 
    LogOut, 
    User,
    ChevronRight,
    AlertTriangle,
    Boxes,
    Calendar
} from 'lucide-react';
import Logo from "../components/Logo";
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

// --- CONFIGURACIÓN DE MÓDULOS ---
const MODULES = [
    { 
        title: 'Movimientos', 
        description: 'Gestión de traslados, ingresos y salidas de equipos.', 
        icon: Truck, 
        path: '/dashboard/movimientos', 
        requiredPermission: 'ver_movimientos',
        colorText: 'text-blue-600',
        bgIcon: 'bg-blue-50',
        bgHoverSolid: 'group-hover:bg-blue-600', 
        borderHover: 'hover:border-blue-500', 
        shadowHover: 'hover:shadow-blue-100',
        bgButtonHover: 'group-hover:bg-blue-600'
    },
    { 
        title: 'Fichas Técnicas', 
        description: 'Registro de equipos ingresados por fallas.', 
        icon: ClipboardList, 
        path: '/dashboard/activos', 
        requiredPermission: 'ver_activos',
        colorText: 'text-brand-primary', 
        bgIcon: 'bg-teal-50',
        bgHoverSolid: 'group-hover:bg-brand-primary', 
        borderHover: 'hover:border-brand-primary', 
        shadowHover: 'hover:shadow-slate-100',
        bgButtonHover: 'group-hover:bg-brand-primary'
    },
    { 
        title: 'Historial', 
        description: 'Consulta y administración de registros.', 
        icon: History, 
        path: '/dashboard/historial', 
        requiredPermission: 'ver_historial',
        colorText: 'text-indigo-600', 
        bgIcon: 'bg-indigo-50',
        bgHoverSolid: 'group-hover:bg-indigo-600', 
        borderHover: 'hover:border-indigo-500', 
        shadowHover: 'hover:shadow-indigo-100',
        bgButtonHover: 'group-hover:bg-indigo-600'
    },
    { 
        title: 'Gestión de Inventario', 
        description: 'Carga masiva y control de stock.', 
        icon: Boxes, 
        path: '/dashboard/inventario', 
        requiredPermission: 'ver_inventario',
        colorText: 'text-emerald-600', 
        bgIcon: 'bg-emerald-50',
        bgHoverSolid: 'group-hover:bg-emerald-600', 
        borderHover: 'hover:border-emerald-500', 
        shadowHover: 'hover:shadow-emerald-100',
        bgButtonHover: 'group-hover:bg-emerald-600'
    },
    { 
        title: 'Administración', 
        description: 'Gestión de usuarios y catálogos del sistema.', 
        icon: Settings, 
        path: '/dashboard/catalogos', 
        requiredPermission: 'ver_admin',
        colorText: 'text-slate-600', 
        bgIcon: 'bg-slate-100',
        bgHoverSolid: 'group-hover:bg-slate-700', 
        borderHover: 'hover:border-slate-500', 
        shadowHover: 'hover:shadow-slate-100',
        bgButtonHover: 'group-hover:bg-slate-700'
    },
];

const Dashboard: React.FC = () => {
    const { user, logout, hasPermission } = useAuth();
    const navigate = useNavigate();
    const [showLogoutModal, setShowLogoutModal] = useState(false);
    
    // Estado para controlar la animación de entrada
    const [animateEnter, setAnimateEnter] = useState(false);
    const [fechaHoy, setFechaHoy] = useState('');

    useEffect(() => {
        setAnimateEnter(true);
        const opciones: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const fecha = new Date().toLocaleDateString('es-ES', opciones);
        setFechaHoy(fecha.charAt(0).toUpperCase() + fecha.slice(1));
    }, []);

    const handleLogoutClick = () => { setShowLogoutModal(true); };

    const confirmLogout = () => {
        logout();
        toast.success("Sesión cerrada correctamente");
        navigate('/login');
    };

    const modulosVisibles = MODULES.filter(mod => hasPermission(mod.requiredPermission));

    return (
        <div className="min-h-screen bg-[#f0f2f5] font-sans flex flex-col relative text-slate-900 selection:bg-teal-100 selection:text-teal-900">
            
            {/* Fondo con Cuadrícula (Fixed) */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                 <div className="absolute inset-0 bg-gradient-to-b from-white via-[#f8fafc] to-[#f0f2f5]"></div>
                 <div className="absolute inset-0 opacity-[0.06]" 
                      style={{ backgroundImage: 'linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
                 </div>
            </div>

            {/* --- TOP BAR (BORDES NOTABLES) --- */}
            {/* ✅ CAMBIOS APLICADOS:
               1. 'border-b border-slate-300': Borde gris medio para que se note el corte.
               2. 'shadow-md': Sombra mediana para despegarla del fondo.
               3. 'rounded-b-[2rem]': Curva suave abajo.
               4. 'style={{ borderTop... }}': Línea roja forzada.
            */}
            <nav className="w-full px-8 py-4 flex justify-between items-center bg-white/95 backdrop-blur-md border-b border-slate-300 sticky top-0 z-50 shadow-md rounded-b-[2rem] transition-all"
                 style={{ borderTop: '4px solid #133848' }}>
                <div className="flex items-center gap-4">
                    <Logo size={28} showText={true} />
                    <div className="hidden sm:block w-px h-8 bg-slate-300"></div>
                    <span className="hidden sm:block text-xs font-bold text-slate-500 uppercase tracking-[0.2em]">
                        Portal de Activos
                    </span>
                </div>
                
                <div className="flex items-center gap-4">
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-bold text-slate-800">{user?.nombre}</p>
                        <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded inline-block">
                            {user?.rol || 'Usuario'}
                        </p>
                    </div>
                    <div className="h-10 w-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-600 border border-slate-300 shadow-sm">
                        <User size={18} />
                    </div>
                    <button 
                        onClick={handleLogoutClick}
                        className="ml-2 text-slate-400 hover:text-brand-primary hover:bg-slate-50 p-2 rounded-xl transition-all"
                        title="Cerrar Sesión"
                    >
                        <LogOut size={20} />
                    </button>
                </div>
            </nav>

            {/* --- CONTENIDO PRINCIPAL --- */}
            <div className="flex-1 flex flex-col justify-start items-center p-6 pt-16 z-10">
                <div className="w-full max-w-[1450px]">
                    
                    {/* Header con animación */}
                    <div className={`text-center mb-12 transition-all duration-700 ease-out transform ${animateEnter ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
                        <h1 className="text-4xl md:text-6xl font-black text-slate-900 mb-4 tracking-tighter">
                            Hola, <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#133848] to-[#2dd4bf]">{user?.nombre?.split(' ')[0]}</span>
                        </h1>
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-slate-300 text-slate-500 text-sm font-medium">
                            <Calendar size={16} className="text-brand-primary"/>
                            {fechaHoy}
                        </div>
                    </div>

                    {/* --- CONTENIDO --- */}
                    {modulosVisibles.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 justify-center">
                            {modulosVisibles.map((mod, idx) => (
                                <Link 
                                    key={idx} 
                                    to={mod.path}
                                    style={{ transitionDelay: `${idx * 100}ms` }} 
                                    className={`
                                        group relative bg-white rounded-[24px] p-8 
                                        
                                        /* ✅ BORDES DE TARJETA: Slate-300 para que se noten bien */
                                        border border-slate-300 shadow-md
                                        
                                        flex flex-col justify-between min-h-[260px]
                                        
                                        /* Interacción */
                                        hover:-translate-y-2 hover:shadow-xl ${mod.shadowHover}
                                        ${mod.borderHover}
                                        
                                        /* Animación de entrada fluida */
                                        transition-all duration-700 cubic-bezier(0.34, 1.56, 0.64, 1) transform
                                        ${animateEnter ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'}
                                    `}
                                >
                                    <div>
                                        <div className="mb-6 flex justify-between items-start">
                                            <div className={`
                                                w-14 h-14 rounded-2xl flex items-center justify-center 
                                                ${mod.bgIcon} ${mod.colorText}
                                                border border-slate-200 shadow-sm ring-1 ring-slate-100
                                                group-hover:scale-110 
                                                ${mod.bgHoverSolid} group-hover:text-white 
                                                transition-all duration-300
                                            `}>
                                                <mod.icon size={26} strokeWidth={2.5} />
                                            </div>
                                        </div>

                                        <h3 className="text-xl font-bold text-slate-800 mb-2 group-hover:text-black tracking-tight">
                                            {mod.title}
                                        </h3>
                                        <p className="text-sm text-slate-600 leading-relaxed font-medium">
                                            {mod.description}
                                        </p>
                                    </div>

                                    <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest group-hover:text-slate-600 transition-colors">
                                            Ingresar
                                        </span>
                                        <div className={`
                                            bg-slate-50 text-slate-300 p-2 rounded-full 
                                            transform translate-x-0
                                            group-hover:translate-x-1 ${mod.bgButtonHover} group-hover:text-white
                                            transition-all duration-300
                                        `}>
                                            <ChevronRight size={16} strokeWidth={3} />
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className={`text-center py-10 transition-all duration-700 ${animateEnter ? 'opacity-70 translate-y-0' : 'opacity-0 translate-y-4'}`}>
                            <div className="bg-slate-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4 border border-slate-300">
                                <AlertTriangle className="h-8 w-8 text-slate-400" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-700">Sin accesos disponibles</h3>
                            <p className="text-sm text-slate-500 mt-1">Tu rol actual no tiene permisos asignados.</p>
                        </div>
                    )}
                </div>
            </div>

            {showLogoutModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden border border-slate-300 ring-1 ring-slate-200 animate-in zoom-in-95 duration-200">
                        <div className="p-8 text-center">
                            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-slate-50 mb-6 border border-slate-200">
                                <AlertTriangle className="h-8 w-8 text-brand-primary" />
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mb-2">¿Cerrar Sesión?</h3>
                            <p className="text-sm text-slate-500 px-4">
                                Estás a punto de salir del sistema.
                            </p>
                        </div>
                        <div className="bg-slate-50 p-4 flex gap-3 justify-center border-t border-slate-100">
                            <button onClick={() => setShowLogoutModal(false)} className="flex-1 py-3 bg-white text-slate-700 font-bold text-sm rounded-xl border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all">Cancelar</button>
                            <button onClick={confirmLogout} className="flex-1 py-3 bg-brand-primary text-white font-bold text-sm rounded-xl hover:bg-brand-dark shadow-lg shadow-slate-200 transition-all active:scale-95">Sí, salir</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
