import React, { useState, useEffect } from 'react';
import { 
    Settings, User, HardDrive, Plus, X, Trash2, Loader2, Edit, Save, Check, RotateCcw,
    Calendar, TrendingUp, Shield, ShieldAlert, Lock, Database, FileText, Info
} from 'lucide-react';

// Importamos servicios
import { 
    getTecnicos, getMarcas, getTipos, createTecnico, updateTecnico, deleteTecnico, activateTecnico,
    createMarca, deleteMarca, createModelo, deleteModelo, getModelos,
    getHistorialMovimientos, getFichasTecnicas,
    getRoles, createRole, updateRole, deleteRole, getEstadisticasMovimientos
} from '../services/api'; 
import type { Tecnico, Marca, TipoActivo, Modelo, Role } from '../services/api'; 

import toast from 'react-hot-toast';
import { useConfirm } from '../context/ConfirmContext';
import { useAuth } from '../context/AuthContext';
import { HeaderClasico } from '../components/Headers';

// --- INTERFACES ---
interface CatalogosState {
    tecnicos: Tecnico[];
    marcas: Marca[];
    tipos: TipoActivo[];
    roles: Role[];
}

interface YearStats {
    year: number;
    movimientos: number;
    fichas: number;
}

// 1. SISTEMA DE PERMISOS (ACTUALIZADO CON DASHBOARD) ✅
const SYSTEM_PERMISSIONS = [
    { id: 'ver_admin', label: 'Acceso Total (Admin)', desc: 'Control total del sistema', category: 'Sistema' },
    { id: 'ver_dashboard', label: 'Ver Dashboard (Inicio)', desc: 'Acceso a la pantalla principal', category: 'Sistema' }, 
    
    { id: 'ver_movimientos', label: 'Gestión de Movimientos', desc: 'Acceso completo al módulo', category: 'Movimientos' },
    
    { id: 'ver_activos', label: 'Gestión de Fichas Técnicas', desc: 'Acceso completo al módulo', category: 'Taller' },
    
    { id: 'ver_historial', label: 'Ver Historial General', desc: 'Acceso principal al módulo', category: 'Historial' },
    { id: 'ver_historial_movimientos', label: 'Ver Hist. Movimientos', desc: 'Listado de movimientos', category: 'Historial' },
    { id: 'ver_historial_fichas', label: 'Ver Hist. Fichas', desc: 'Listado de fichas', category: 'Historial' },
    
    { id: 'ver_inventario', label: 'Ver Inventario', desc: 'Acceso principal al módulo', category: 'Inventario' },
    { id: 'ver_inventario_stock', label: 'Consultar Stock', desc: 'Ver stock', category: 'Inventario' },
    { id: 'ver_inventario_carga', label: 'Carga Masiva', desc: 'Subir Excel/PDFs', category: 'Inventario' },
    { id: 'ver_inventario_actas', label: 'Gestión de Actas', desc: 'Ver Actas Digitales', category: 'Inventario' },
    { id: 'editar_activo', label: 'Editar Datos Maestros', desc: 'Permite corregir Serie/Inv/Marca', category: 'Inventario' },
    { id: 'ver_inventario_bajas', label: 'Bajas y Destrucción', desc: 'Acceso a la pestaña de destrucción', category: 'Inventario' },
];

// ✅ FUNCIÓN AUXILIAR PARA LEER ERRORES DEL BACKEND
const extractError = (error: any, defaultMsg: string) => {
    if (error.response && error.response.data && error.response.data.message) {
        return error.response.data.message;
    }
    if (error.message && error.message !== 'Unexpected token') {
        return error.message;
    }
    return defaultMsg;
};

// ====================================================================
// 2. Módulo de Gestión de ROLES
// ====================================================================
const GestionRoles = ({ roles, loading, onCreateRole, onUpdateRole, onDeleteRole }: any) => {
    const { confirm } = useConfirm();
    
    const [nombreRol, setNombreRol] = useState('');
    const [selectedPermisos, setSelectedPermisos] = useState<string[]>([]);
    const [rolEditando, setRolEditando] = useState<Role | null>(null);

    useEffect(() => {
        if (rolEditando) {
            setNombreRol(rolEditando.nombre);
            setSelectedPermisos(rolEditando.permisos);
        } else {
            setNombreRol('');
            setSelectedPermisos([]);
        }
    }, [rolEditando]);

    const togglePermiso = (permisoId: string) => {
        if (rolEditando?.nombre === 'admin') return toast.error("El rol 'admin' debe mantener todos los permisos.");
        const clickedPerm = SYSTEM_PERMISSIONS.find(p => p.id === permisoId);
        if (!clickedPerm) return;

        setSelectedPermisos(prev => {
            const isCurrentlySelected = prev.includes(permisoId);
            let newSelection = [...prev];

            // Si seleccionan Admin, se selecciona TODO (incluido Dashboard)
            if (permisoId === 'ver_admin') return isCurrentlySelected ? [] : SYSTEM_PERMISSIONS.map(p => p.id); 
            
            const parentIds = ['ver_movimientos', 'ver_activos', 'ver_historial', 'ver_inventario'];
            if (parentIds.includes(permisoId)) {
                const children = SYSTEM_PERMISSIONS.filter(p => p.category === clickedPerm.category).map(p => p.id);
                if (isCurrentlySelected) newSelection = newSelection.filter(id => !children.includes(id));
                else newSelection = [...new Set([...newSelection, ...children])];
                return newSelection;
            }
            
            if (isCurrentlySelected) newSelection = newSelection.filter(id => id !== permisoId);
            else {
                newSelection.push(permisoId);
                const parentMap: Record<string, string> = { 'Movimientos': 'ver_movimientos', 'Taller': 'ver_activos', 'Historial': 'ver_historial', 'Inventario': 'ver_inventario' };
                const parentId = parentMap[clickedPerm.category];
                if (parentId && !newSelection.includes(parentId)) newSelection.push(parentId);
            }
            return newSelection;
        });
    };

    const handleSubmit = async () => {
        if (!nombreRol.trim()) return toast.error("Escribe un nombre para el rol");
        if (selectedPermisos.length === 0) return toast.error("El rol debe tener al menos un permiso");

        if (rolEditando) {
            await onUpdateRole(rolEditando.id, { nombre: nombreRol.trim(), permisos: selectedPermisos, descripcion: `Editado: ${new Date().toLocaleDateString()}` });
            setRolEditando(null);
        } else {
            await onCreateRole({ nombre: nombreRol.trim(), permisos: selectedPermisos, descripcion: `Creado: ${new Date().toLocaleDateString()}` });
        }
        setNombreRol('');
        setSelectedPermisos([]);
    };

    const handleDeleteClick = async (rol: Role) => {
        if (rol.nombre === 'admin') return toast.error("CRÍTICO: No puedes eliminar el rol de Super Administrador.");
        const ok = await confirm({ title: 'Eliminar Rol', message: `¿Estás seguro de eliminar "${rol.nombre}"?` });
        if (ok) onDeleteRole(rol.id);
    };

    const permisosPorCategoria = SYSTEM_PERMISSIONS.reduce((acc, curr) => {
        if (!acc[curr.category]) acc[curr.category] = [];
        acc[curr.category].push(curr);
        return acc;
    }, {} as Record<string, typeof SYSTEM_PERMISSIONS>);

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-bold mb-4 text-slate-700 flex items-center gap-2"><Shield size={20} className="text-[#133848]" /> Gestión de Roles y Permisos</h3>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 space-y-4">
                    <div className={`p-5 rounded-xl border transition-colors ${rolEditando ? 'bg-blue-50 border-blue-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex justify-between items-center mb-3">
                            <h4 className={`text-sm font-bold uppercase tracking-wide ${rolEditando ? 'text-blue-700' : 'text-slate-600'}`}>{rolEditando ? 'Editando Rol' : 'Nuevo Rol'}</h4>
                            {rolEditando && <button onClick={() => {setRolEditando(null); setNombreRol(''); setSelectedPermisos([]);}} className="text-xs text-slate-500 underline hover:text-slate-800">Cancelar</button>}
                        </div>
                        <div className="mb-4">
                            <label className="text-xs text-gray-500 font-semibold ml-1">Nombre del Rol</label>
                            <input type="text" className="w-full mt-1 p-2 border border-gray-300 rounded-lg focus:border-[#133848] outline-none disabled:bg-gray-200" placeholder="Nombre" value={nombreRol} onChange={e => setNombreRol(e.target.value)} disabled={rolEditando?.nombre === 'admin' || loading} />
                        </div>
                        <div className="mb-4">
                            <label className="text-xs text-gray-500 font-semibold ml-1 mb-2 block">Permisos Disponibles</label>
                            <div className="bg-white p-3 rounded-lg border border-gray-200 max-h-[400px] overflow-y-auto space-y-4 custom-scrollbar">
                                {Object.entries(permisosPorCategoria).map(([cat, perms]) => (
                                    <div key={cat}>
                                        <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 ml-1">{cat}</h5>
                                        <div className="space-y-1">
                                            {perms.map(p => (
                                                <label key={p.id} className="flex items-start gap-3 p-2 hover:bg-slate-50 rounded cursor-pointer group transition-colors">
                                                    <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${selectedPermisos.includes(p.id) ? 'bg-[#133848] border-[#133848]' : 'border-gray-300 bg-white'}`}>
                                                        {selectedPermisos.includes(p.id) && <Check size={12} className="text-white" />}
                                                    </div>
                                                    <input type="checkbox" className="hidden" checked={selectedPermisos.includes(p.id)} onChange={() => togglePermiso(p.id)} disabled={rolEditando?.nombre === 'admin'} />
                                                    <div><p className={`text-sm font-medium leading-tight ${selectedPermisos.includes(p.id) ? 'text-[#133848]' : 'text-gray-700'}`}>{p.label}</p><p className="text-[10px] text-gray-400">{p.desc}</p></div>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <button onClick={handleSubmit} disabled={loading} className={`w-full py-2.5 text-white rounded-lg font-bold text-sm flex items-center justify-center gap-2 ${rolEditando ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-800 hover:bg-slate-900'} disabled:opacity-50`}>
                            {loading ? <Loader2 className="animate-spin" /> : (rolEditando ? <><Save size={16}/> Actualizar Rol</> : <><Plus size={16}/> Guardar Rol</>)}
                        </button>
                    </div>
                </div>
                <div className="lg:col-span-7">
                    <h4 className="text-sm font-bold text-slate-600 mb-3 uppercase tracking-wide">Roles Existentes</h4>
                    <div className="space-y-3">
                        {roles.map((rol: Role) => (
                            <div key={rol.id} className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white border rounded-xl shadow-sm hover:shadow-md transition-all ${rolEditando?.id === rol.id ? 'border-blue-500 ring-1 ring-blue-100' : 'border-slate-100'}`}>
                                <div className="mb-3 sm:mb-0">
                                    <div className="flex items-center gap-2">
                                        <h5 className="font-bold text-slate-800">{rol.nombre}</h5>
                                        {rol.nombre === 'admin' && <span className="bg-purple-100 text-purple-700 text-[10px] px-2 py-0.5 rounded-full font-bold">SISTEMA</span>}
                                    </div>
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {rol.permisos.slice(0, 6).map(p => (<span key={p} className="text-[10px] bg-slate-50 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200">{SYSTEM_PERMISSIONS.find(sp => sp.id === p)?.label.replace('Ver ','') || p}</span>))}
                                        {rol.permisos.length > 6 && <span className="text-[10px] text-slate-400 px-1">+{rol.permisos.length - 6} más...</span>}
                                    </div>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                    <button onClick={() => setRolEditando(rol)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Edit size={18} /></button>
                                    {rol.nombre !== 'admin' ? 
                                        <button onClick={() => handleDeleteClick(rol)} className="p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Eliminar"><Trash2 size={18} /></button>
                                        : <Lock size={18} className="text-slate-300 m-2"/>
                                    }
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

// ====================================================================
// 3. Módulo de Configuración General (CORREGIDO PARA TOTALES REALES)
// ====================================================================
const GestionPeriodos = () => {
    const currentYear = new Date().getFullYear();
    const [loadingStats, setLoadingStats] = useState(true);
    const [nextMovimiento, setNextMovimiento] = useState(1);
    const [totalFichasAnio, setTotalFichasAnio] = useState(0); 
    const [statsHistory, setStatsHistory] = useState<YearStats[]>([]);

    useEffect(() => {
        const calculateStats = async () => {
            setLoadingStats(true);
            try {
                // 1. Obtenemos: Estadísticas Reales, Historial Reciente y Fichas
                const [movimientosStats, historialReciente, allFichas] = await Promise.all([
                    getEstadisticasMovimientos(),
                    getHistorialMovimientos({}),
                    getFichasTecnicas()
                ]);

                // 2. Calcular próximo correlativo
                const ultimoMov = historialReciente[0]; 
                const maxMovCorr = ultimoMov?.id ? Number(ultimoMov.id) : 0;
                setNextMovimiento(maxMovCorr + 1);

                // 3. Métricas de Fichas
                const fichasEsteAnio = allFichas.filter((f: any) => new Date(f.fecha_reporte).getFullYear() === currentYear);
                setTotalFichasAnio(fichasEsteAnio.length);

                // 4. Construir Tabla Histórica Unificada
                const yearsMap = new Map<number, YearStats>();

                if (Array.isArray(movimientosStats)) {
                    movimientosStats.forEach((m: any) => {
                        const y = m.year;
                        const current = yearsMap.get(y) || { year: y, movimientos: 0, fichas: 0 };
                        current.movimientos = parseInt(m.total);
                        yearsMap.set(y, current);
                    });
                }

                if (Array.isArray(allFichas)) {
                    allFichas.forEach((f: any) => {
                        const y = new Date(f.fecha_reporte).getFullYear();
                        const current = yearsMap.get(y) || { year: y, movimientos: 0, fichas: 0 };
                        current.fichas++;
                        yearsMap.set(y, current);
                    });
                }

                const historyArray = Array.from(yearsMap.values()).sort((a, b) => b.year - a.year);
                
                const hasCurrentYear = historyArray.some(h => h.year === currentYear);
                if (!hasCurrentYear) {
                    historyArray.unshift({ year: currentYear, movimientos: 0, fichas: 0 });
                }
                
                setStatsHistory(historyArray);

            } catch (error) {
                console.error("Error calculando estadísticas:", error);
            } finally {
                setLoadingStats(false);
            }
        };
        calculateStats();
    }, [currentYear]);

    if (loadingStats) return <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-2"><Loader2 className="animate-spin" /> Calculando métricas...</div>;

    return (
        <div className="space-y-8 max-w-5xl mx-auto animate-in fade-in duration-300">
            <div className="bg-white p-8 rounded-xl shadow-lg border border-gray-100">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3"><Calendar className="text-[#133848]" size={28}/> Periodo {currentYear}</h2>
                        <p className="text-slate-500 mt-1">Resumen de operaciones del año en curso.</p>
                    </div>
                    <span className="bg-green-100 text-green-700 px-5 py-2 rounded-full text-sm font-bold border border-green-200 shadow-sm flex items-center gap-2">
                        <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span></span> SISTEMA OPERATIVO
                    </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-slate-50 p-6 rounded-2xl border-l-4 border-[#133848] relative overflow-hidden">
                        <div className="flex items-center gap-2 text-slate-600 text-xs font-bold uppercase mb-3"><TrendingUp size={16} className="text-[#133848]"/> Próximo Movimiento (Global)</div>
                        <div className="text-5xl font-mono font-black text-slate-800 tracking-tighter"># {String(nextMovimiento).padStart(6, '0')}</div>
                    </div>
                    <div className="bg-slate-50 p-6 rounded-2xl border-l-4 border-blue-500 relative overflow-hidden">
                        <div className="flex items-center gap-2 text-slate-600 text-xs font-bold uppercase mb-3"><FileText size={16} className="text-blue-600"/> Fichas Generadas ({currentYear})</div>
                        <div className="text-5xl font-mono font-black text-slate-800 tracking-tighter">{totalFichasAnio} <span className="text-2xl text-slate-400 font-bold">Total</span></div>
                    </div>
                </div>
            </div>
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                <div className="px-8 py-5 border-b border-gray-100 bg-gray-50/50"><h3 className="font-bold text-slate-700 flex items-center gap-2"><Database size={20} className="text-slate-400"/> Historial de Registros</h3></div>
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-100/50 border-b border-slate-200">
                        <tr><th className="px-8 py-4 font-bold">Año</th><th className="px-8 py-4 text-center font-bold">Movimientos</th><th className="px-8 py-4 text-center font-bold">Fichas</th><th className="px-8 py-4 text-right font-bold">Estado</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {statsHistory.map((stat) => (
                            <tr key={stat.year} className={`hover:bg-slate-50 transition-colors ${stat.year === currentYear ? 'bg-green-50/10' : ''}`}>
                                <td className="px-8 py-4 font-bold text-slate-700 text-lg">{stat.year}</td>
                                <td className="px-8 py-4 text-center text-slate-600 font-mono text-base">{stat.movimientos}</td>
                                <td className="px-8 py-4 text-center text-slate-600 font-mono text-base">{stat.fichas}</td>
                                <td className="px-8 py-4 text-right">{stat.year === currentYear ? <span className="text-xs font-bold px-3 py-1.5 rounded-full border bg-green-100 text-green-700 border-green-200">ACTIVO</span> : <span className="text-xs font-bold px-3 py-1.5 rounded-full border bg-gray-100 text-gray-500 border-gray-200">HISTÓRICO</span>}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ====================================================================
// 4. Módulo de Gestión de Marcas/Modelos
// ====================================================================
const GestionMarcasModelos = ({ marcas, tipos, loading, onCreateMarca, onDeleteMarca, onCreateModelo, onDeleteModelo }: any) => {
    const [nuevaMarca, setNuevaMarca] = useState('');
    const [marcaSeleccionada, setMarcaSeleccionada] = useState<string | number>('');
    const [listaModelos, setListaModelos] = useState<Modelo[]>([]);
    const { confirm } = useConfirm(); 
    const [nuevoModelo, setNuevoModelo] = useState({ nombre: '', tipoId: '' });

    useEffect(() => {
        const fetchModelos = async () => {
            if (marcaSeleccionada) {
                try {
                    const modelos = await getModelos(marcaSeleccionada);
                    setListaModelos(modelos);
                } catch (error) { setListaModelos([]); }
            } else {
                setListaModelos([]);
            }
        };
        fetchModelos();
    }, [marcaSeleccionada, loading]); 

    const handleDeleteMarcaClick = async (id: string | number) => {
        const ok = await confirm({title:'Borrar Marca', message:'¿Estás seguro? Se borrará permanentemente.'});
        if (ok) {
            try {
                await onDeleteMarca(id);
            } catch (error: any) {
                toast.error(extractError(error, "Error al eliminar marca."));
            }
        }
    };

    const handleCreateModelo = async () => {
        if (!nuevoModelo.nombre.trim() || !marcaSeleccionada || !nuevoModelo.tipoId) return toast.error("Faltan datos.");
        await onCreateModelo({
            nombre: nuevoModelo.nombre.trim().toUpperCase(),
            marcaId: marcaSeleccionada,
            tipoId: nuevoModelo.tipoId,
        });
        setNuevoModelo({nombre: '', tipoId: ''});
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-bold mb-4 text-slate-700 flex items-center gap-2"><HardDrive size={20} className="text-[#133848]" /> Marcas y Modelos</h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="border-b pb-6 lg:border-b-0 lg:pb-0 lg:border-r lg:pr-6">
                    <h4 className="text-lg font-semibold text-slate-600 mb-3 border-b pb-2">Gestión de Marcas</h4>
                    <div className="flex gap-2 mb-6">
                        <input type="text" placeholder="Nombre" className="w-full px-4 py-2 border rounded-lg uppercase" value={nuevaMarca} onChange={(e) => setNuevaMarca(e.target.value.toUpperCase())} disabled={loading} />
                        <button onClick={() => { if(nuevaMarca.trim()) { onCreateMarca(nuevaMarca.trim()); setNuevaMarca(''); } }} disabled={loading || !nuevaMarca.trim()} className="bg-[#133848] text-white px-5 py-2 rounded-lg font-bold hover:bg-[#1a4b60] disabled:bg-gray-400 transition-all"> <Plus size={16} /> </button>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-600 mb-3">Lista de Marcas ({marcas.length})</h4>
                    {loading ? <div className="text-center py-4"><Loader2 className="animate-spin inline" /></div> : (
                        <div className="relative">
                            <select value={marcaSeleccionada} onChange={(e) => setMarcaSeleccionada(e.target.value)} className="w-full px-4 py-2 border rounded-lg bg-gray-50 text-sm h-40 overflow-y-scroll" size={5} disabled={loading}>
                                <option value="">-- Seleccionar Marca --</option>
                                {marcas.map((m: any) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                            </select>
                            {marcaSeleccionada && (
                                <button onClick={() => handleDeleteMarcaClick(marcaSeleccionada)} className="absolute bottom-2 right-2 text-red-500 hover:text-red-700 bg-white p-1 rounded-full shadow-md" title="Eliminar Marca"> <Trash2 size={16} /> </button>
                            )}
                        </div>
                    )}
                </div>
                <div className="lg:col-span-2">
                    <h4 className="text-lg font-semibold text-slate-600 mb-3 border-b pb-2">Crear Modelo para: <span className="text-[#133848]">{marcas.find((m:any) => String(m.id) === String(marcaSeleccionada))?.nombre || '...'}</span></h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                        <select value={nuevoModelo.tipoId} onChange={(e) => setNuevoModelo(prev => ({...prev, tipoId: e.target.value}))} className="w-full px-4 py-2 border rounded-lg text-sm sm:col-span-1" disabled={!marcaSeleccionada || loading}>
                            <option value="">-- Tipo --</option>
                            {tipos.map((t: any) => <option key={t.id} value={t.id}>{t.nombre} ({t.clasificacion})</option>)}
                        </select>
                        <input type="text" placeholder="NOMBRE MODELO" className="w-full px-4 py-2 border rounded-lg uppercase sm:col-span-2" disabled={!marcaSeleccionada || loading} value={nuevoModelo.nombre} onChange={(e) => setNuevoModelo(prev => ({...prev, nombre: e.target.value.toUpperCase()}))} />
                    </div>
                    <button onClick={handleCreateModelo} disabled={loading || !marcaSeleccionada || !nuevoModelo.nombre.trim() || !nuevoModelo.tipoId} className="bg-blue-600 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50 transition-all"> <Plus size={16} /> Crear Modelo </button>
                    <h4 className="text-sm font-semibold text-slate-600 mt-6 mb-3 border-t pt-4">Modelos Existentes ({listaModelos.length})</h4>
                    <ul className="space-y-1 max-h-40 overflow-y-auto">
                        {listaModelos.length === 0 && !loading ? <li className="text-gray-500 italic text-sm">Seleccione una marca o no hay modelos.</li> : listaModelos.map(m => (
                            <li key={m.id} className="flex justify-between items-center bg-gray-50 p-2 rounded-lg text-sm border hover:bg-white hover:shadow-sm">
                                <span>{m.nombre}</span>
                                <button onClick={() => confirm({title:'Borrar Modelo', message:'¿Eliminar?'}).then(ok => ok && onDeleteModelo(m.id))} className="text-red-500 hover:text-red-700 p-1 rounded" disabled={loading}> <Trash2 size={14} /> </button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
};


// ====================================================================
// 5. Módulo de Gestión de Técnicos (BLINDADO)
// ====================================================================
const GestionTecnicos = ({ tecnicos, roles, loading, onUpdate, onCreate, onDelete, onActivate }: any) => {
    const { confirm } = useConfirm(); 
    const { user } = useAuth();
    
    const tecnicosActivos = tecnicos.filter((t: any) => t.activo);
    const tecnicosInactivos = tecnicos.filter((t: any) => !t.activo);
    
    const [nuevoTecnico, setNuevoTecnico] = useState({ nombre: '', usuario: '', password: '', rolId: '' });
    const [editando, setEditando] = useState<any>(null);

    const handleCreate = async () => {
        if (!nuevoTecnico.nombre.trim() || !nuevoTecnico.usuario.trim() || !nuevoTecnico.password.trim() || !nuevoTecnico.rolId) {
            return toast.error("Todos los campos son obligatorios.");
        }
        if (nuevoTecnico.password.length < 6) return toast.error("La contraseña debe tener al menos 6 caracteres.");
        
        await onCreate(nuevoTecnico);
        setNuevoTecnico({nombre: '', usuario: '', password: '', rolId: ''});
    };

    const handleUpdate = async () => {
        if (!editando) return;
        if (!editando.nombre.trim() || !editando.usuario.trim() || !editando.rolId) return toast.error("Campos vacíos.");
        
        const payload: any = { nombre: editando.nombre, usuario: editando.usuario, rolId: editando.rolId };
        if (editando.password && editando.password.trim()) {
            if (editando.password.length < 6) return toast.error("La contraseña debe tener al menos 6 caracteres.");
            payload.password = editando.password;
        }
        
        await onUpdate(editando.id, payload);
        setEditando(null);
    };

    const handleDeleteClick = async (t: any) => {
        if (user && user.username === t.usuario) {
            return toast.error("⚠️ No puedes desactivar tu propio usuario mientras estás conectado.");
        }
        
        const ok = await confirm({
            title: 'Desactivar Usuario', 
            message: `¿Desactivar a ${t.nombre}?\nYa no podrá ingresar al sistema.`
        });
        if (ok) onDelete(t.id);
    };
    
    const startEdit = (t: any) => {
        const roleObj = roles.find((r: Role) => r.nombre === t.rol);
        setEditando({
            ...t, 
            password: '', 
            rolId: t.rol_id || roleObj?.id || '' 
        });
    };

    const renderFila = (t: any, esActivo: boolean) => {
        const isEditing = editando && editando.id === t.id;
        const isMe = user?.username === t.usuario;

        if (isEditing) {
            return (
                <div key={t.id} className="flex items-center gap-2 p-2 bg-white border border-blue-500 rounded shadow-md ring-2 ring-blue-100 z-10 animate-in fade-in">
                    <input className="border border-slate-300 p-1.5 rounded text-sm flex-1 focus:border-blue-500 outline-none" value={editando.nombre} onChange={e => setEditando({...editando, nombre: e.target.value})} placeholder="Nombre" autoFocus />
                    <input className="border border-slate-300 p-1.5 rounded text-sm flex-1 focus:border-blue-500 outline-none" value={editando.usuario} onChange={e => setEditando({...editando, usuario: e.target.value})} placeholder="Usuario" disabled={t.rol === 'admin' && t.usuario === 'admin'} />
                    
                    <select className="border border-slate-300 p-1.5 rounded text-sm w-32 bg-white focus:border-blue-500 outline-none" value={editando.rolId} onChange={e => setEditando({...editando, rolId: e.target.value})}>
                        <option value="">Rol...</option>
                        {roles.map((r: Role) => (
                            <option key={r.id} value={r.id}>{r.nombre}</option>
                        ))}
                    </select>

                    <input className="border border-slate-300 p-1.5 rounded text-sm flex-1 focus:border-blue-500 outline-none" type="password" value={editando.password} onChange={e => setEditando({...editando, password: e.target.value})} placeholder="Nueva Clave (Opcional)" />
                    <div className="flex gap-1 ml-1 shrink-0">
                        <button onClick={handleUpdate} className="p-1.5 text-green-600 bg-green-50 hover:bg-green-100 rounded border border-green-200"><Save size={18}/></button>
                        <button onClick={() => setEditando(null)} className="p-1.5 text-red-600 bg-red-50 hover:bg-red-100 rounded border border-red-200"><X size={18}/></button>
                    </div>
                </div>
            );
        }

        return (
            <div key={t.id} className={`flex items-center justify-between p-3 bg-white border rounded hover:shadow-sm transition-all ${!esActivo ? 'border-yellow-200 bg-yellow-50' : 'border-slate-200'} ${isMe ? 'ring-1 ring-blue-200 bg-blue-50/30' : ''}`}>
                <div className="flex flex-col overflow-hidden">
                    <span className="font-semibold text-slate-800 text-sm truncate flex items-center gap-2">
                        {t.nombre} 
                        {isMe && <span className="text-[9px] bg-blue-100 text-blue-700 px-1.5 rounded-full border border-blue-200">TÚ</span>}
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200 truncate max-w-[150px]">
                            User: <strong className="text-slate-700">{t.usuario}</strong>
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border flex items-center gap-1 uppercase shrink-0 ${t.rol === 'admin' ? 'bg-purple-100 text-purple-700 border-purple-200' : 'bg-blue-100 text-blue-700 border-blue-200'}`}>
                            {t.rol === 'admin' ? <ShieldAlert size={8}/> : <Shield size={8}/>} {t.rol || 'N/A'}
                        </span>
                    </div>
                </div>
                <div className="flex gap-1 shrink-0 ml-2">
                    {esActivo ? (
                        <>
                            <button onClick={() => startEdit(t)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded transition-colors"><Edit size={16}/></button>
                            <button onClick={() => handleDeleteClick(t)} className={`p-1.5 rounded transition-colors ${isMe ? 'text-gray-300 cursor-not-allowed' : 'text-red-500 hover:bg-red-50'}`} disabled={isMe} title={isMe ? "No puedes eliminarte a ti mismo" : "Desactivar"}>
                                <Trash2 size={16}/>
                            </button>
                        </>
                    ) : (
                        <button onClick={() => onActivate(t.id)} className="px-2 py-1 text-xs font-bold text-green-700 bg-green-100 rounded hover:bg-green-200 flex items-center gap-1">
                            <RotateCcw size={12}/> Activar
                        </button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-bold mb-4 text-slate-700 flex items-center gap-2">
                <User size={20} className="text-[#133848]" /> Gestión de Personal Técnico
            </h3>
            
            <div className="bg-slate-50 p-5 rounded-lg border border-slate-200 shadow-sm mb-8">
                <h4 className="text-xs font-bold text-slate-500 uppercase mb-3">Crear Nuevo Usuario</h4>
                <div className="flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[140px]">
                        <input className="w-full border border-slate-300 p-2 rounded text-sm focus:ring-2 focus:ring-teal-100/50 outline-none" placeholder="Nombre Completo" value={nuevoTecnico.nombre} onChange={e => setNuevoTecnico({...nuevoTecnico, nombre: e.target.value})} disabled={loading || !!editando} />
                    </div>
                    <div className="flex-1 min-w-[140px]">
                        <input className="w-full border border-slate-300 p-2 rounded text-sm focus:ring-2 focus:ring-teal-100/50 outline-none" placeholder="Usuario (Login)" value={nuevoTecnico.usuario} onChange={e => setNuevoTecnico({...nuevoTecnico, usuario: e.target.value})} disabled={loading || !!editando} />
                    </div>
                    <div className="w-32 shrink-0">
                        <select className="w-full border border-slate-300 p-2 rounded text-sm bg-white focus:ring-2 focus:ring-teal-100/50 outline-none" value={nuevoTecnico.rolId} onChange={e => setNuevoTecnico({...nuevoTecnico, rolId: e.target.value})} disabled={loading || !!editando}>
                            <option value="">Rol...</option>
                            {roles.map((r: Role) => (
                                <option key={r.id} value={r.id}>{r.nombre}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 min-w-[140px]">
                        <input type="password" className="w-full border border-slate-300 p-2 rounded text-sm focus:ring-2 focus:ring-teal-100/50 outline-none" placeholder="Contraseña" value={nuevoTecnico.password} onChange={e => setNuevoTecnico({...nuevoTecnico, password: e.target.value})} disabled={loading || !!editando} />
                    </div>
                    <button onClick={handleCreate} disabled={loading || !!editando} className="bg-[#133848] text-white p-2 rounded hover:bg-[#1a4b60] h-[38px] w-[38px] flex items-center justify-center shadow-sm shrink-0 transition-transform active:scale-95"><Plus size={20}/></button>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-12 text-gray-500 flex justify-center gap-2"><Loader2 className="animate-spin" size={24} /> Cargando...</div>
            ) : (
                <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
                    <div className="lg:col-span-2 bg-white p-4 rounded-lg border border-slate-200 shadow-sm min-h-[300px]">
                        <h4 className="text-xs font-bold text-green-600 mb-4 flex items-center gap-2 uppercase tracking-wide border-b pb-2">
                            <Check size={16}/> Activos ({tecnicosActivos.length})
                        </h4>
                        <div className="space-y-2">{tecnicosActivos.map((t: any) => renderFila(t, true))}</div>
                    </div>
                    
                    <div className="lg:col-span-1 bg-white p-4 rounded-lg border border-slate-200 shadow-sm min-h-[300px]">
                        <h4 className="text-xs font-bold text-red-500 mb-4 flex items-center gap-2 uppercase tracking-wide border-b pb-2">
                            <X size={16}/> Inactivos ({tecnicosInactivos.length})
                        </h4>
                        <div className="space-y-2">
                            {tecnicosInactivos.length === 0 ? <p className="text-xs text-yellow-600 text-center p-4 bg-yellow-50 rounded">Sin inactivos</p> : tecnicosInactivos.map((t: any) => renderFila(t, false))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};


// ====================================================================
// COMPONENTE PRINCIPAL (Main)
// ====================================================================

export default function GestionDeActivosPage() {
    
    const [tabActiva, setTabActiva] = useState<'tecnicos' | 'marcas' | 'periodos' | 'roles'>('tecnicos');
    const [loading, setLoading] = useState(false);
    const [catalogos, setCatalogos] = useState<CatalogosState>({ tecnicos: [], marcas: [], tipos: [], roles: [] });
    
    useEffect(() => {
        return () => { toast.dismiss(); };
    }, []);

    const recargarCatalogos = async () => {
        setLoading(true);
        try {
            const [t, m, tip, r] = await Promise.all([
                getTecnicos(), 
                getMarcas(), 
                getTipos(), 
                getRoles()
            ]);
            setCatalogos({ tecnicos: t as Tecnico[], marcas: m, tipos: tip, roles: r });
        } catch (error) {
            console.error(error);
            toast.error("Error al cargar datos.");
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => { recargarCatalogos(); }, []);
    
    // Funciones CRUD Wrapper
    const handleCreateTecnico = async (p: any) => { 
        try { 
            await createTecnico(p); 
            toast.success(`Técnico creado.`); 
            await recargarCatalogos(); 
        } catch (e: any) { 
            toast.error(`⚠️ ${extractError(e, "Error al crear usuario.")}`); 
        } 
    };
    
    const handleUpdateTecnico = async (id: any, p: any) => { try { await updateTecnico(id, p); toast.success(`Actualizado.`); await recargarCatalogos(); } catch (e: any) { toast.error(extractError(e, "Error al actualizar.")); } };
    const handleDeleteTecnico = async (id: any) => { try { await deleteTecnico(id); toast.success(`Desactivado.`); await recargarCatalogos(); } catch (e: any) { toast.error(extractError(e, "Error al desactivar.")); } };
    const handleActivateTecnico = async (id: any) => { try { await activateTecnico(id); toast.success(`Activado.`); await recargarCatalogos(); } catch (e: any) { toast.error(extractError(e, "Error al activar.")); } };
    
    const handleCreateMarca = async (n: string) => { if(!n.trim()) return; try { await createMarca(n.trim()); toast.success(`Marca creada.`); await recargarCatalogos(); } catch (e: any) { toast.error(extractError(e, "Error al crear marca.")); } };
    const handleDeleteMarca = async (id: any) => { try { await deleteMarca(id); toast.success(`Eliminada.`); await recargarCatalogos(); } catch (e: any) { 
        toast.error(extractError(e, "Error al eliminar marca."));
    }};
    
    const handleCreateModelo = async (d: any) => { try { await createModelo(d); toast.success(`Modelo creado.`); setLoading(true); setTimeout(() => setLoading(false), 500); } catch (e: any) { toast.error(extractError(e, "Error al crear modelo.")); } };
    const handleDeleteModelo = async (id: any) => { try { await deleteModelo(id); toast.success(`Modelo eliminado.`); setLoading(true); setTimeout(() => setLoading(false), 500); } catch (e: any) { toast.error(extractError(e, "Error al eliminar modelo.")); } };
    
    const handleCreateRole = async (data: any) => { try { await createRole(data); toast.success("Rol creado"); await recargarCatalogos(); } catch(e:any) { toast.error(extractError(e, "Error al crear rol.")); } };
    const handleUpdateRole = async (id: number, data: any) => { try { await updateRole(id, data); toast.success("Rol actualizado"); await recargarCatalogos(); } catch(e:any) { toast.error(extractError(e, "Error al actualizar rol.")); } };
    const handleDeleteRole = async (id: number) => { try { await deleteRole(id); toast.success("Rol eliminado"); await recargarCatalogos(); } catch(e:any) { toast.error(extractError(e, "Error al eliminar rol.")); } };

    const tabs = [
        { id: 'tecnicos', name: 'Personal Técnico', icon: User, component: 
            <GestionTecnicos 
                tecnicos={catalogos.tecnicos} 
                roles={catalogos.roles} 
                loading={loading} 
                onCreate={handleCreateTecnico} 
                onUpdate={handleUpdateTecnico} 
                onDelete={handleDeleteTecnico} 
                onActivate={handleActivateTecnico} 
            /> 
        },
        { id: 'roles', name: 'Roles y Permisos', icon: Shield, component:
            <GestionRoles 
                roles={catalogos.roles}
                loading={loading}
                onCreateRole={handleCreateRole}
                onUpdateRole={handleUpdateRole}
                onDeleteRole={handleDeleteRole}
            />
        },
        { id: 'marcas', name: 'Marcas y Modelos', icon: HardDrive, component: 
            <GestionMarcasModelos marcas={catalogos.marcas} tipos={catalogos.tipos} loading={loading} onCreateMarca={handleCreateMarca} onDeleteMarca={handleDeleteMarca} onCreateModelo={handleCreateModelo} onDeleteModelo={handleDeleteModelo} /> 
        },
        { id: 'periodos', name: 'Configuración General', icon: Settings, component: <GestionPeriodos /> },
    ];

    return (
        <div className="space-y-0 animate-in fade-in duration-300">
            
            <div className="-mt-6 -mx-6 md:-mt-8 md:-mx-8 relative z-0">
                <HeaderClasico 
                    title="Administración del Sistema" 
                    icon={Settings} 
                /> 
            </div>
        
            <div className="bg-white border-b border-gray-200 px-6 pt-2 relative z-10 -mt-3 shadow-sm">
                <div className="flex gap-6 overflow-x-auto">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setTabActiva(tab.id as any)}
                            className={`
                                group flex items-center gap-2 pb-3 text-sm font-bold transition-all duration-200 border-b-[3px] whitespace-nowrap
                                ${tabActiva === tab.id 
                                    ? 'border-[#133848] text-[#133848]' 
                                    : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
                                }
                            `}
                        >
                            <tab.icon size={18} className={tabActiva === tab.id ? "text-[#133848]" : "text-gray-400 group-hover:text-gray-600"} /> 
                            {tab.name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="py-6">
                {tabs.find(tab => tab.id === tabActiva)?.component}
            </div>

        </div>
    );
};
