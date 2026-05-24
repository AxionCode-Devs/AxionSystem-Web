import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { 
    Search, FileText, Printer, Eye, X, Loader2, 
    ArrowRightLeft, ClipboardList, CheckCircle, Clock, Plus,
    FileSpreadsheet, CheckSquare, Calendar, User, CalendarDays,
    ChevronDown, History, AlertTriangle, WifiOff, Users
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Componentes
import TablaImpresion from '../components/TablaImpresion';
import FichaTecnicaImpresion, { type DatosFicha } from '../components/Ficha'; 

// UI
import toast from 'react-hot-toast';
import { useConfirm } from '../context/ConfirmContext';
import { useAuth } from '../context/AuthContext'; 

// Header
import { HeaderClasico } from '../components/Headers';

// Servicios
import { 
    getHistorialMovimientos, 
    getTecnicos, 
    getFichasTecnicas, 
    updateEstadoFicha,
    getAniosDisponibles
} from '../services/api';

import type { Tecnico, FichaTecnica } from '../services/api';

// TIPOS
interface MovimientoHistorico {
    id: string; 
    correlativo: number; 
    tipo_movimiento: string; 
    fecha: string;
    tecnico_entrega: string | any; 
    tecnico_recibe: string | any;  
    observaciones: string;
    items_json: any[]; 
    registrado_por: string; 
    autorizado_manual?: string; 
    total_conteo?: string | number; 
    gerente_area?: string; 
}

type PeriodoOption = 'TODO' | 'HOY' | 'SEMANA' | 'MES' | 'CUSTOM';

export default function HistorialPage() {
    const navigate = useNavigate();
    const { confirm } = useConfirm(); 
    const { hasPermission } = useAuth();
     
    // --- ESTADO DEL AÑO ---
    const currentYear = new Date().getFullYear();
    const [aniosDisponibles, setAniosDisponibles] = useState<number[]>([]); 
    const [selectedYear, setSelectedYear] = useState(currentYear);

    // --- ESTADOS ---
    const [modoVista, setModoVista] = useState<'MOVIMIENTOS' | 'FICHAS'>('MOVIMIENTOS');
    const [loading, setLoading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false); 

    // Control de Cancelación
    const abortControllerRef = useRef<AbortController | null>(null);

    // Datos
    const [movimientosDB, setMovimientosDB] = useState<MovimientoHistorico[]>([]);
    const [fichasDB, setFichasDB] = useState<FichaTecnica[]>([]);
    const [listaTecnicos, setListaTecnicos] = useState<Tecnico[]>([]);

    // --- FILTROS ---
    const [periodo, setPeriodo] = useState<PeriodoOption>('TODO');
    const [fechas, setFechas] = useState({ inicio: '', fin: '' });
    const [busqueda, setBusqueda] = useState('');
    
    // MANTENIDO: Filtro por Nombre Técnico (Sistema)
    const [filtroTecnico, setFiltroTecnico] = useState('');
    
    // ✅ NUEVO: Filtro por Persona que Recibe (Texto libre)
    const [filtroRecibe, setFiltroRecibe] = useState('');
    
    const [filtroTipoMov, setFiltroTipoMov] = useState('');
    const [filtroEstadoFicha, setFiltroEstadoFicha] = useState('');

    // Modales
    const [movimientoSeleccionado, setMovimientoSeleccionado] = useState<MovimientoHistorico | null>(null);
    const [fichaParaImprimir, setFichaParaImprimir] = useState<DatosFicha | null>(null);

    // Bloquear scroll al abrir modales
    useEffect(() => {
        if (movimientoSeleccionado || fichaParaImprimir) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        return () => { document.body.style.overflow = 'auto'; };
    }, [movimientoSeleccionado, fichaParaImprimir]);

    // SEGURIDAD
    useEffect(() => {
        const pm = hasPermission('ver_historial_movimientos');
        const pf = hasPermission('ver_historial_fichas');
        if (modoVista === 'MOVIMIENTOS' && !pm && pf) setModoVista('FICHAS');
        else if (modoVista === 'FICHAS' && !pf && pm) setModoVista('MOVIMIENTOS');
    }, [hasPermission, modoVista]);

    // CARGA INICIAL
    useEffect(() => {
        const inicializar = async () => {
            setLoading(true);
            try {
                getTecnicos().then(setListaTecnicos).catch(console.error);
                try {
                    const data = await getAniosDisponibles(); 
                    if (data && data.length > 0) {
                        setAniosDisponibles(data);
                        if (!data.includes(selectedYear)) setSelectedYear(data[0]);
                    } else {
                        setAniosDisponibles([currentYear]);
                    }
                } catch (err) {
                    console.error("Error años:", err);
                    setAniosDisponibles([currentYear]);
                }
                await recargarDatos(); 
            } catch (error) { console.error(error); } finally { setLoading(false); }
        };
        inicializar();
    }, []);

    // RECARGAR CON DEBOUNCE
    useEffect(() => {
        const timer = setTimeout(() => {
            recargarDatos();
        }, 400); 
        return () => clearTimeout(timer);
    }, [selectedYear, periodo, fechas.inicio, fechas.fin, filtroTipoMov, filtroTecnico, filtroEstadoFicha, busqueda, filtroRecibe]);

    const toLocalISO = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const obtenerRangoFechas = () => {
        if (periodo === 'TODO') return { inicio: `${selectedYear}-01-01`, fin: `${selectedYear}-12-31` };
        const hoy = new Date();
        if (periodo === 'HOY') {
            const hoyStr = toLocalISO(hoy);
            return { inicio: hoyStr, fin: hoyStr };
        }
        if (periodo === 'SEMANA') {
            const diaSemana = hoy.getDay() || 7; 
            const lunes = new Date(hoy);
            lunes.setDate(hoy.getDate() - diaSemana + 1);
            const domingo = new Date(lunes);
            domingo.setDate(lunes.getDate() + 6);
            return { inicio: toLocalISO(lunes), fin: toLocalISO(domingo) };
        }
        if (periodo === 'MES') {
            const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
            const ultimoDia = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0); 
            return { inicio: toLocalISO(primerDia), fin: toLocalISO(ultimoDia) };
        }
        if (periodo === 'CUSTOM') {
            if (!fechas.inicio || !fechas.fin) return null; 
            if (new Date(fechas.inicio) > new Date(fechas.fin)) return 'INVALID_RANGE'; 
            return { inicio: fechas.inicio, fin: fechas.fin };
        }
        return { inicio: `${selectedYear}-01-01`, fin: `${selectedYear}-12-31` };
    };

    // CARGA DE DATOS
    const recargarDatos = async () => {
        if (abortControllerRef.current) abortControllerRef.current.abort();
        abortControllerRef.current = new AbortController();
        const signal = abortControllerRef.current.signal;

        setLoading(true);

        try {
            const rango = obtenerRangoFechas();
            
            if (periodo === 'CUSTOM') {
                if (rango === null) { setLoading(false); return; } 
                if (rango === 'INVALID_RANGE') {
                    toast.error("La fecha final no puede ser menor a la inicial");
                    setLoading(false);
                    return;
                }
            }
            
            const { inicio, fin } = rango as { inicio: string, fin: string };
            const promesas = [];

            const busquedaLimpia = busqueda.trim().replace(/[^\w\s-]/gi, '');
            if (busquedaLimpia.length === 1 && isNaN(Number(busquedaLimpia))) {
                setLoading(false); return;
            }

            // 1. CARGAR MOVIMIENTOS
            if (hasPermission('ver_historial_movimientos')) {
                const filtrosBackend: any = {
                    fechaInicio: inicio,
                    fechaFin: fin,
                    tipo: filtroTipoMov || undefined,
                };

                if (filtroTecnico) {
                    const techObj = listaTecnicos.find(t => t.nombre === filtroTecnico);
                    if (techObj) filtrosBackend.tecnicoId = techObj.id;
                }

                

                promesas.push(getHistorialMovimientos(filtrosBackend));
            } else {
                promesas.push(Promise.resolve([]));
            }

            // 2. CARGAR FICHAS
            if (hasPermission('ver_historial_fichas')) {
                promesas.push(getFichasTecnicas());
            } else {
                promesas.push(Promise.resolve([]));
            }

            const resultados = await Promise.all(promesas);

            if (signal.aborted) return;

            setMovimientosDB((resultados[0] as any) || []);
            
            const rawFichas = (resultados[1] as any) || []; 
            const fichasFiltradas = rawFichas.filter((f: any) => {
                const dateObj = new Date(f.fecha_reporte);
                const fDateStr = toLocalISO(dateObj); 
                const fechaOk = fDateStr >= inicio && fDateStr <= fin;
                const estadoOk = !filtroEstadoFicha || f.estado === filtroEstadoFicha;
                const tecnicoOk = !filtroTecnico || f.tecnico_nombre === filtroTecnico; 
                return fechaOk && estadoOk && tecnicoOk;
            });
            setFichasDB(fichasFiltradas);

        } catch (error: any) {
            if (signal.aborted) return; 
            console.error(error);
            if (error.message === 'Network Error' || !navigator.onLine) {
                toast.error("Sin conexión a internet", { icon: <WifiOff /> });
            } else {
                toast.error("Error al obtener datos");
            }
        } finally {
            if (!signal.aborted) setLoading(false);
        }
    };

    const getItemsSeguros = (items: any) => {
        if (!items) return []; 
        if (Array.isArray(items)) return items; 
        try { return JSON.parse(items); } catch (e) { return []; }
    };

    const resolverNombreTecnico = useCallback((data: any) => {
        if (!data || data === 'null' || data === 'undefined') return '---';
        if (typeof data === 'object' && data.nombre) return data.nombre;
        if (typeof data === 'string' && isNaN(Number(data)) && data.includes(' ')) return data;

        const idBuscado = String(data);
        const tecnicoEncontrado = listaTecnicos.find(t => String(t.id) === idBuscado);
        
        if (tecnicoEncontrado) return tecnicoEncontrado.nombre;

        return String(data);
    }, [listaTecnicos]);

    const extraerDatosObservaciones = (obs: string) => {
        if (!obs) return { texto: '', gerente: '' };
        const regexGerente = /\|\s*\[Gerente Área:\s*([^\]]+)\]/i;
        const match = obs.match(regexGerente);
        if (match) {
            return {
                texto: obs.replace(regexGerente, '').trim(),
                gerente: match[1].trim().toUpperCase()
            };
        }
        return { texto: obs, gerente: '' };
    };

    
const datosFiltrados = useMemo(() => {
    const normalizar = (s: string | undefined | null) => {
        if (!s) return '';
        return s.toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    };
    const q = normalizar(busqueda.trim());
    const qRecibe = normalizar(filtroRecibe.trim());
    
    let data: any[] = [];

    if (modoVista === 'MOVIMIENTOS') {
        data = movimientosDB;
        
        // 1. Filtro Global (Buscador General - AHORA BUSCA TODO)
        if (q) { // <--- ELIMINADO EL CHECK isNaN(Number(q))
            data = data.filter((m: any) => {
                // A. Buscar en datos generales del movimiento
                const matchHeader = 
                    m.correlativo.toString().includes(q) || // Permite buscar correlativo aquí también
                    normalizar(m.observaciones).includes(q) || 
                    normalizar(m.registrado_por).includes(q) ||
                    normalizar(m.tecnico_entrega).includes(q) ||
                    normalizar(m.autorizado_manual).includes(q); 
                
                // B. Buscar DENTRO de los items (Series, Modelos, etc)
                const items = getItemsSeguros((m as MovimientoHistorico).items_json);
                const matchItems = items.some((i: any) => 
                    normalizar(i.serie).includes(q) ||      // <--- BÚSQUEDA DIRECTA DE SERIE
                    normalizar(i.codigo_inv).includes(q) || // <--- BÚSQUEDA DE INVENTARIO
                    normalizar(i.modelo).includes(q) ||     // <--- BÚSQUEDA DE MODELO
                    normalizar(i.descripcion).includes(q)
                );

                return matchHeader || matchItems;
            });
        }

        // 2. Filtro Específico: Quien Recibe
        if (qRecibe) {
            data = data.filter((m: any) => {
                const recibeManual = normalizar(m.autorizado_manual);
                const recibeTecnico = normalizar(resolverNombreTecnico(m.tecnico_recibe));
                return recibeManual.includes(qRecibe) || recibeTecnico.includes(qRecibe);
            });
        }

    } else {
        // ... (Filtros Fichas queda igual) ...
        data = fichasDB; 
        if (q) {
            data = data.filter((f: any) => 
                [f.correlativo, f.nombre_solicitante, f.edificio, f.falla].some(val => normalizar(val).includes(q))
            );
        }
    }

    return data.sort((a, b) => {
        const fechaA = new Date(modoVista === 'MOVIMIENTOS' ? a.fecha : a.fecha_reporte).getTime();
        const fechaB = new Date(modoVista === 'MOVIMIENTOS' ? b.fecha : b.fecha_reporte).getTime();
        return fechaB - fechaA;
    });

    }, [movimientosDB, fichasDB, modoVista, busqueda, filtroRecibe, resolverNombreTecnico]);

    const toggleEstadoFicha = async (id: string | number, estadoActual: string) => {
        if (isProcessing) return; 
        
        const nuevoEstado = estadoActual === 'PENDIENTE' ? 'FINALIZADO' : 'PENDIENTE';
        const esSeguro = await confirm({ title: 'Cambiar Estado', message: `¿Cambiar estado a ${nuevoEstado}?` });
        
        if (!esSeguro) return;
        
        setIsProcessing(true);
        try {
            await updateEstadoFicha(id, nuevoEstado);
            setFichasDB(prev => prev.map(f => String(f.id) === String(id) ? { ...f, estado: nuevoEstado as any } : f));
            toast.success(`Estado actualizado`);
            if (fichaParaImprimir && fichaParaImprimir.id === String(id)) setFichaParaImprimir(prev => prev ? ({...prev, estadoOriginal: nuevoEstado} as any) : null);
        } catch (error) { 
            console.error(error); 
            toast.error('Error al actualizar estado'); 
        } finally {
            setIsProcessing(false);
        }
    };

    const abrirVistaFicha = (ficha: FichaTecnica) => {
        setFichaParaImprimir({
            id: String(ficha.id), correlativo: ficha.correlativo, nombre: ficha.nombre_solicitante, edificio: ficha.edificio,
            telefono: ficha.telefono || '', usuarioRed: ficha.usuario_red || '', ip: ficha.ip || '', host: ficha.host || '',
            falla: ficha.falla, comentario: ficha.comentario || '', apps: ficha.apps || '', windows: ficha.windows || '',
            fuente: ficha.fuente || 'NO', fecha: new Date(ficha.fecha_reporte).toLocaleDateString('es-ES'), estadoOriginal: ficha.estado 
        } as any);
    };

    const limpiarFiltros = () => {
        setPeriodo('TODO'); 
        setBusqueda(''); 
        setFiltroTecnico(''); 
        setFiltroRecibe(''); 
        setFiltroTipoMov(''); 
        setFiltroEstadoFicha(''); 
        setFechas({ inicio: '', fin: '' });
        toast.success("Filtros limpiados");
    };

    const getBadgeColor = (tipo: string) => {
        const t = tipo?.toUpperCase() || '';
        if (t === 'INGRESO_AF') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
        if (t === 'TRASLADO') return 'bg-blue-100 text-blue-700 border-blue-200';
        if (t === 'PRESTAMO') return 'bg-amber-100 text-amber-700 border-amber-200';
        if (t === 'DESCARGO') return 'bg-red-100 text-red-700 border-red-200';
        return 'bg-slate-100 text-slate-700 border-slate-200';
    };

    const totalMovimientosReal = useMemo(() => {
        if (movimientosDB.length === 0) return 0;
        if (movimientosDB[0].total_conteo !== undefined && movimientosDB[0].total_conteo !== null) {
            return Number(movimientosDB[0].total_conteo);
        }
        return movimientosDB.length;
    }, [movimientosDB]);

    // HELPER: Obtener nombre de quien recibe
    const getNombreRecibe = (item: MovimientoHistorico) => {
        if (item.autorizado_manual) return item.autorizado_manual; 
        if (item.tecnico_recibe) return resolverNombreTecnico(item.tecnico_recibe);
        return '---';
    };

    const renderFilaConGrupoMes = (item: any, index: number, items: any[]) => {
        const fechaActual = new Date(modoVista === 'MOVIMIENTOS' ? item.fecha : item.fecha_reporte);
        const mesActualStr = fechaActual.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
        let mesAnteriorStr = '';
        if (index > 0) {
            const fechaAnterior = new Date(modoVista === 'MOVIMIENTOS' ? items[index-1].fecha : items[index-1].fecha_reporte);
            mesAnteriorStr = fechaAnterior.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
        }
        const mostrarHeader = index === 0 || mesActualStr !== mesAnteriorStr;

        let obsParaTabla = '';
        if (modoVista === 'MOVIMIENTOS') {
             const parsed = extraerDatosObservaciones(item.observaciones);
             obsParaTabla = parsed.texto;
        }

        return (
            <React.Fragment key={item.id}>
                {mostrarHeader && (
                    <tr>
                        <td colSpan={10} className="p-0 border-none">
                            <div className="sticky top-0 z-10">
                                <div className="flex items-center gap-3 bg-slate-100/95 backdrop-blur-md py-3 px-6 border-l-[6px] border-[#133848] border-y border-slate-200 shadow-sm">
                                    <div className="p-1.5 bg-teal-50 rounded-md text-[#133848]"><CalendarDays size={20} strokeWidth={2.5} /></div>
                                    <span className="text-sm font-black text-slate-700 uppercase tracking-widest">{mesActualStr}</span>
                                    <div className="flex-1 h-px bg-slate-300 ml-4 opacity-50"></div>
                                </div>
                            </div>
                        </td>
                    </tr>
                )}
                
                {modoVista === 'MOVIMIENTOS' ? (
                    <tr className="hover:bg-teal-50/20 transition-colors group border-b border-gray-50">
                        <td className="px-6 py-4 font-mono text-[#133848] font-bold">{item.correlativo}</td>
                        <td className="px-6 py-4 text-slate-600">
                            <div className="font-medium">{fechaActual.toLocaleDateString()}</div>
                            <div className="text-xs text-gray-400">{fechaActual.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                        </td>
                        
                        <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-md text-xs font-bold border ${getBadgeColor(item.tipo_movimiento)}`}>
                                {/* ✅ CAMBIO VISUAL AQUÍ */}
                                {item.tipo_movimiento === 'TRASLADO' ? 'ASIGN. A USUARIO' : item.tipo_movimiento}
                            </span>
                        </td>

                        <td className="px-6 py-4 text-xs">
                            <div className="font-bold text-slate-800 text-sm flex items-center gap-1">
                                <User size={14} className="text-slate-400"/>
                                <span className="uppercase">{getNombreRecibe(item)}</span>
                            </div>
                            <div className="text-gray-400 text-[10px] mt-0.5 ml-5">
                                Reg: {item.registrado_por || 'Sistema'}
                            </div>
                        </td>

                        <td className="px-6 py-4 text-center font-bold text-slate-500">{getItemsSeguros(item.items_json).length}</td>
                        <td className="px-6 py-4 text-right">
                            <button onClick={() => setMovimientoSeleccionado(item)} className="text-slate-400 hover:text-[#133848] p-2 rounded-lg transition-all bg-transparent hover:bg-teal-50"><Eye size={20}/></button>
                        </td>
                    </tr>
                ) : (
                    <tr className="hover:bg-blue-50/10 transition-colors border-b border-gray-50">
                        <td className="px-6 py-4 font-mono font-bold text-blue-600">{item.correlativo}</td>
                        <td className="px-6 py-4 text-slate-600">{fechaActual.toLocaleDateString()}</td>
                        <td className="px-6 py-4 font-medium text-slate-900">{item.nombre_solicitante}</td>
                        <td className="px-6 py-4 text-slate-600">{item.edificio}</td>
                        <td className="px-6 py-4 text-slate-700">{item.tecnico_nombre || '---'}</td>
                        <td className="px-6 py-4 text-center">
                            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${item.estado === 'FINALIZADO' ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
                                {item.estado === 'FINALIZADO' ? <CheckCircle size={12}/> : <Clock size={12}/>} {item.estado}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                            <button onClick={() => abrirVistaFicha(item)} className="text-blue-600 hover:bg-blue-100 bg-blue-50 p-2 rounded-lg transition-all shadow-sm border border-blue-100"><Eye size={18}/></button>
                        </td>
                    </tr>
                )}
            </React.Fragment>
        );
    };

    // ✅ FUNCIÓN RENDERIZAR MODAL MOVIMIENTO (CORREGIDA PARA REINGRESO)
    const renderModalMovimiento = (esImpresion: boolean) => {
        if (!movimientoSeleccionado) return null;

        const datosLimpios = extraerDatosObservaciones(movimientoSeleccionado.observaciones);
        const gerenteFinal = movimientoSeleccionado.gerente_area || datosLimpios.gerente;
        const esReingreso = movimientoSeleccionado.tipo_movimiento === 'REINGRESO';

        // ✅ CORRECCIÓN CLAVE:
        // Si es Reingreso, el "Técnico Entrega" no es un técnico de la BD, es la persona manual.
        // Esa persona la guardamos en 'autorizado_manual'.
        let nombreEntregaFinal = resolverNombreTecnico(movimientoSeleccionado.tecnico_entrega);
        
        if (esReingreso) {
            nombreEntregaFinal = movimientoSeleccionado.autorizado_manual || "Usuario Externo";
        }

        return (
             <TablaImpresion 
                listaActivos={getItemsSeguros(movimientoSeleccionado.items_json)}
                tipoMovimiento={movimientoSeleccionado.tipo_movimiento}
                
                observacionesGlobales={datosLimpios.texto} 
                correlativoProp={movimientoSeleccionado.correlativo}
                
                // IT (Quien registra) siempre es el responsable del sistema
                tecnicoResponsableNombre={movimientoSeleccionado.registrado_por || "Sin Asignar"} 
                
                // ✅ Aquí pasamos el nombre corregido (Manual si es reingreso, del catálogo si es otro)
                tecnicoEntregaNombre={nombreEntregaFinal} 
                
                nombreAutorizaRecibe={movimientoSeleccionado.autorizado_manual || ""}
                fechaRegistro={movimientoSeleccionado.fecha} 
                
                // Pasamos los títulos estándar. TablaImpresion se encarga de cruzarlos si es REINGRESO.
                tituloFirmaIzq="DEPARTAMENTO DE SOPORTE TÉCNICO" 
                tituloFirmaDer="GERENCIA / ÁREA RECEPTORA"
                
                cargarParaEditar={()=>{}} eliminarDeLista={()=>{}} idEditando={undefined} readOnly={true}
                
                esDesecho={getItemsSeguros(movimientoSeleccionado.items_json).some((i: any) => i.clasificacion === 'Desecho')}
                nombreGerente={gerenteFinal} 
            />
        );
    };

    return (
        <div className="min-h-screen bg-gray-50 text-slate-800 pb-10 font-sans">
            <div className="-mt-6 -mx-6 md:-mt-8 md:-mx-8 mb-0 relative z-0">
                <HeaderClasico title="Historial de Operaciones" icon={FileText}/> 
            </div>
            <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 mt-6 mb-6">
                <div className="bg-white px-6 pt-2 pb-0 shadow-sm w-full border-x border-t border-gray-200 rounded-t-xl">
                    <div className="flex gap-6 overflow-x-auto">
                        {hasPermission('ver_historial_movimientos') && (
                            <button onClick={() => setModoVista('MOVIMIENTOS')} className={`group flex items-center gap-2 pb-3 text-sm font-bold transition-all duration-200 border-b-[3px] whitespace-nowrap ${modoVista === 'MOVIMIENTOS' ? 'border-[#133848] text-[#133848]' : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'}`}> 
                                <ArrowRightLeft size={16} className={modoVista === 'MOVIMIENTOS' ? 'text-[#133848]' : 'text-gray-400 group-hover:text-gray-600'} /> Movimientos 
                                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${modoVista === 'MOVIMIENTOS' ? 'bg-teal-50 text-[#133848] border-teal-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>{loading ? '...' : totalMovimientosReal}</span>
                            </button>
                        )}
                        {hasPermission('ver_historial_fichas') && (
                            <button onClick={() => setModoVista('FICHAS')} className={`group flex items-center gap-2 pb-3 text-sm font-bold transition-all duration-200 border-b-[3px] whitespace-nowrap ${modoVista === 'FICHAS' ? 'border-[#133848] text-[#133848]' : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'}`}> 
                                <ClipboardList size={16} className={modoVista === 'FICHAS' ? 'text-[#133848]' : 'text-gray-400 group-hover:text-gray-600'} /> Fichas Técnicas 
                                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${modoVista === 'FICHAS' ? 'bg-teal-50 text-[#133848] border-teal-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>{loading ? '...' : fichasDB.length}</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <div className="max-w-7xl mx-auto px-4 md:px-6 print:hidden">
                <div className="bg-white p-4 md:p-5 rounded-xl shadow-sm border border-gray-200 mb-6">
                    <div className="flex flex-wrap gap-4 items-end mb-4 border-b border-gray-100 pb-4">
                        <div className="w-full lg:flex-1 lg:min-w-[250px]">
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">{modoVista === 'MOVIMIENTOS' ? 'Buscar (Correlativo, Serie, Inv, Marca, Técnico)' : 'Buscar (Nombre, Edificio, Falla)'}</label>
                            <div className="relative"><Search className="absolute left-3 top-2.5 text-gray-400" size={18} /><input type="text" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Escribe para buscar..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-[#133848] focus:ring-1 focus:ring-[#133848] transition-all"/></div>
                        </div>
                        <div className="w-full sm:w-auto sm:min-w-[140px]">
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block flex items-center gap-1 text-[#133848]"><History size={12}/> Año</label>
                            <div className="relative"><select value={selectedYear} onChange={(e) => {setSelectedYear(parseInt(e.target.value)); toast(`Mostrando registros de ${e.target.value}`, { icon: '📅' });}} className={`w-full pl-3 pr-8 py-2 border rounded-lg text-sm outline-none font-bold appearance-none cursor-pointer ${selectedYear === currentYear ? 'border-gray-300 text-slate-700' : 'border-amber-300 bg-amber-50 text-amber-800'}`}>{aniosDisponibles.map(y => (<option key={y} value={y}>{y}</option>))}</select><ChevronDown size={16} className="absolute right-3 top-2.5 text-gray-400 pointer-events-none"/></div>
                        </div>
                        <div className="w-full sm:w-auto sm:min-w-[160px]">
                            <label className="text-xs font-bold text-gray-500 uppercase mb-1 block flex items-center gap-1"><Calendar size={12}/> Rango</label>
                            <select value={periodo} onChange={(e) => setPeriodo(e.target.value as PeriodoOption)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-blue-500 font-medium"><option value="TODO">Todo el Año</option><option value="HOY">📅 Hoy</option><option value="SEMANA">📅 Esta Semana</option><option value="MES">📅 Este Mes</option><option value="CUSTOM">🔧 Personalizado...</option></select>
                        </div>
                        {periodo === 'CUSTOM' && (<div className="w-full sm:w-auto flex gap-2 animate-in fade-in slide-in-from-left-4"><input type="date" value={fechas.inicio} onChange={(e) => setFechas(p => ({...p, inicio: e.target.value}))} className="w-full sm:w-auto px-3 py-2 border rounded-lg text-sm" /><span className="self-center text-gray-400">-</span><input type="date" value={fechas.fin} onChange={(e) => setFechas(p => ({...p, fin: e.target.value}))} className="w-full sm:w-auto px-3 py-2 border rounded-lg text-sm" /></div>)}
                        <div className="w-full sm:w-auto sm:ml-auto flex justify-between sm:justify-start gap-2"><button onClick={recargarDatos} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" title="Recargar"><Loader2 size={20} className={loading ? "animate-spin" : ""} /></button><button onClick={limpiarFiltros} className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">Limpiar</button></div>
                    </div>
                    <div className="flex flex-wrap gap-4 items-end">
                        {modoVista === 'MOVIMIENTOS' && (<div className="w-full sm:w-[180px]"><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Tipo Movimiento</label><select value={filtroTipoMov} onChange={(e) => setFiltroTipoMov(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-[#133848]"><option value="">Todos</option><option value="TRASLADO">Asign. a usuario</option><option value="INGRESO_AF">Ingreso AF</option><option value="PRESTAMO">Préstamo</option><option value="DESCARGO">Descargo</option></select></div>)}
                        {modoVista === 'FICHAS' && (<div className="w-full sm:w-[180px]"><label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Estado</label><select value={filtroEstadoFicha} onChange={(e) => setFiltroEstadoFicha(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-blue-500"><option value="">Todos</option><option value="PENDIENTE">⏳ Pendientes</option><option value="FINALIZADO">✅ Finalizados</option></select></div>)}
                        <div className="w-full sm:w-[200px]"><label className="text-xs font-bold text-gray-500 uppercase mb-1 block flex items-center gap-1"><User size={12}/> Técnico (Sistema)</label><select value={filtroTecnico} onChange={(e) => setFiltroTecnico(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white outline-none focus:border-gray-500"><option value="">Todos</option>{listaTecnicos.map(t => <option key={t.id} value={t.nombre}>{t.nombre}</option>)}</select></div>
                        {modoVista === 'MOVIMIENTOS' && (<div className="w-full sm:w-[220px]"><label className="text-xs font-bold text-gray-500 uppercase mb-1 block flex items-center gap-1"><Users size={12}/> Persona Recibe</label><input type="text" value={filtroRecibe} onChange={(e) => setFiltroRecibe(e.target.value)} placeholder="Nombre..." className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-gray-500"/></div>)}
                        {modoVista === 'FICHAS' && (<div className="w-full sm:w-auto sm:ml-auto"><button onClick={() => navigate('/dashboard/activos')} className="w-full sm:w-auto bg-[#133848] text-white px-5 py-2 rounded-lg font-bold shadow hover:bg-[#1a4b60] flex items-center justify-center gap-2 transition-all active:scale-95"><Plus size={18} /> Nueva Ficha</button></div>)}
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden relative">
                    {loading && (
                        <div className="absolute inset-0 bg-white/70 z-20 flex justify-center items-start pt-20 backdrop-blur-sm">
                            <div className="flex items-center gap-3 bg-white px-6 py-4 rounded-xl shadow-xl border border-gray-100">
                                <Loader2 className="animate-spin text-[#133848]" size={24} />
                                <span className="font-bold text-slate-700">Cargando datos...</span>
                            </div>
                        </div>
                    )}

                    <div className="overflow-x-auto custom-scrollbar w-full">
                        <table className="w-full text-left border-collapse min-w-[700px]">
                            <thead className={`text-xs uppercase font-bold border-b border-gray-200 ${modoVista === 'MOVIMIENTOS' ? 'bg-teal-50 text-[#133848]' : 'bg-blue-50 text-blue-700'}`}>
                                <tr>{modoVista === 'MOVIMIENTOS' ? (<> <th className="px-6 py-4"># Corr.</th> <th className="px-6 py-4">Fecha</th> <th className="px-6 py-4">Tipo</th> <th className="px-6 py-4">Recibe / Autoriza</th> <th className="px-6 py-4 text-center">Ítems</th> <th className="px-6 py-4 text-right">Ver</th> </>) : (<> <th className="px-6 py-4">Ficha ID</th> <th className="px-6 py-4">Fecha</th> <th className="px-6 py-4">Solicitante</th> <th className="px-6 py-4">Ubicación</th> <th className="px-6 py-4">Técnico Recibe</th> <th className="px-6 py-4 text-center">Estado</th> <th className="px-6 py-4 text-center">Ver</th> </>)}</tr>
                            </thead>
                            <tbody className="text-sm">{datosFiltrados.map((item, idx) => renderFilaConGrupoMes(item, idx, datosFiltrados))}</tbody>
                        </table>
                    </div>
                    {!loading && datosFiltrados.length === 0 && (<div className="p-12 text-center text-gray-400 flex flex-col items-center"><AlertTriangle size={48} className="mb-4 opacity-20"/><p>No se encontraron registros con los filtros actuales.</p></div>)}
                </div>
            </div>

            {fichaParaImprimir && (
                <>
                    <div className="fixed inset-0 bg-slate-900/90 z-[60] flex flex-col backdrop-blur-sm animate-in fade-in duration-200 print:hidden">
                        <div className="bg-slate-800 text-white px-6 py-3 flex justify-between items-center shadow-lg border-b border-slate-700">
                             <div className="flex items-center gap-4"><h2 className="text-xl font-bold flex items-center gap-2"><FileText className="text-blue-400"/> Ficha {fichaParaImprimir.correlativo}</h2><span className={`px-3 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${(fichaParaImprimir as any).estadoOriginal === 'FINALIZADO' ? 'bg-green-500 text-white' : 'bg-amber-500 text-black'}`}>{(fichaParaImprimir as any).estadoOriginal}</span></div>
                             <div className="flex items-center gap-4">{(fichaParaImprimir as any).id && (<button onClick={() => toggleEstadoFicha((fichaParaImprimir as any).id, (fichaParaImprimir as any).estadoOriginal)} className={`flex items-center gap-2 px-4 py-2 rounded font-bold shadow transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${(fichaParaImprimir as any).estadoOriginal === 'PENDIENTE' ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-amber-600 hover:bg-amber-500 text-white'}`}>{isProcessing ? <Loader2 className="animate-spin" size={18}/> : ((fichaParaImprimir as any).estadoOriginal === 'PENDIENTE' ? <><CheckSquare size={18}/> Finalizar</> : <><Clock size={18}/> Reabrir</>)}</button>)}<div className="h-6 w-px bg-slate-600 mx-2"></div><button onClick={() => window.print()} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-lg font-bold shadow"><Printer size={18}/> Imprimir</button><button onClick={() => setFichaParaImprimir(null)} className="text-slate-400 hover:text-white p-2"><X size={28}/></button></div>
                        </div>
                        <div className="flex-1 overflow-auto bg-gray-600 p-4 md:p-8 flex justify-start md:justify-center"><div className="bg-white shadow-2xl min-w-[210mm] max-w-[210mm] min-h-[297mm]"><FichaTecnicaImpresion datos={fichaParaImprimir} /></div></div>
                    </div>
                    <div className="hidden print:block print:fixed print:inset-0 print:z-[9999] print:bg-white print:w-screen print:h-screen"><FichaTecnicaImpresion datos={fichaParaImprimir} /></div>
                </>
            )}

            {movimientoSeleccionado && (
                <>
                    <div className="fixed inset-0 bg-slate-900/90 z-[60] flex flex-col backdrop-blur-sm animate-in fade-in duration-200 print:hidden">
                        <div className="bg-slate-800 text-white px-6 py-4 flex justify-between items-center shadow-lg border-b border-slate-700">
                            <h2 className="text-xl font-bold flex items-center gap-2"><FileSpreadsheet className="text-[#133848]"/> Movimiento #{movimientoSeleccionado.correlativo}</h2>
                            <div className="flex gap-3">
                                <button onClick={() => window.print()} className="flex items-center gap-2 bg-[#133848] hover:bg-[#1a4b60] text-white px-5 py-2 rounded-lg font-bold shadow"><Printer size={18}/> Imprimir</button>
                                <button onClick={() => setMovimientoSeleccionado(null)} className="text-slate-400 hover:text-white p-2"><X size={28}/></button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-auto bg-gray-800/50 p-4 md:p-8 flex justify-start md:justify-center items-start">
                             <div className="bg-white shadow-2xl min-w-[279mm] max-w-[279mm] min-h-[215mm]">
                                {renderModalMovimiento(false)}
                            </div>
                        </div>
                    </div>
                    
                    <div className="hidden print:block print:fixed print:inset-0 print:z-[9999] print:bg-white print:w-screen print:h-screen print:landscape">
                         {renderModalMovimiento(true)}
                    </div>
                </>
            )}
        </div>
    );
}
