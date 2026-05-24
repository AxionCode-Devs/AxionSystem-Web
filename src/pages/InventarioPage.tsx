import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
    HardDrive, Plus, Save, Trash2, FileSpreadsheet, 
    Monitor, Keyboard, MousePointer2, 
    Cpu, CheckCircle, RefreshCw, X,
    Search, Database, PlusCircle, Laptop, MemoryStick, Box, Tag,
    FileText, FolderOpen, Download, Eye,
    UploadCloud, Printer, FileUp, Filter, ShieldAlert, 
    ArrowRightLeft, ArrowUpCircle, UserCheck, ArrowDownCircle,
    AlertTriangle, Info, FileDown, 
    ChevronLeft, ChevronRight, 
    Archive, ArchiveRestore, Edit3, Battery, Cable, Edit
} from 'lucide-react';
import * as XLSX from 'xlsx'; 
import toast from 'react-hot-toast';
import { 
    getActivos, 
    getListaActas, 
    crearActa, 
    procesarDestruccion, 
    getItemsPorActa, 
    getDownloadUrl, 
    uploadInventario, 
    verificarConflictosCarga, 
    cambiarEstadoActa, 
    renombrarActaAPI,
    eliminarActa,
    updateActivo 
} from '../services/api'; 

import { useAuth } from '../context/AuthContext'; 
import { HeaderClasico } from '../components/Headers'; 
import { usePrompt } from '../hooks/usePrompt'; 

// --- INTERFACES ---
interface ItemInventario { id: string; inventario: string; marca: string; modelo: string; tipo: string; estado: string; origen: 'Manual' | 'Excel'; subTipo?: string; capacidad?: string; serie?: string; situacion?: string; }
interface Acta { id: number; numero_acta: string; tipo: string; pdf_url?: string; fecha_creacion?: string; observaciones?: string; total_items?: number; activa?: boolean; }
interface ActivoBD { id: string; codigo_inv: string; serie: string; marca: string; modelo: string; tipo_activo: string; estado: string; numero_acta?: string; clasificacion?: string; ultimo_movimiento?: string; situacion?: string; pdf_url?: string; total_conteo?: string | number; }
interface ItemDetalle { codigo_inv: string; marca: string; modelo: string; tipo_activo: string; estado: string; }

// --- HELPER DESCARGA EXCEL ---
const descargarPlantillaXLSX = () => {
    const ws = XLSX.utils.aoa_to_sheet([["Inventario", "Serie", "Marca", "Modelo", "Tipo", "Tecnologia", "Capacidad", "Estado"]]);
    const wb = XLSX.utils.book_new(); 
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla");
    XLSX.writeFile(wb, "Plantilla_Carga.xlsx");
};

// --- HELPER DESCARGA PDF SEGURA ---
const handleDescargarPDF = async (id: number, nombreArchivo: string) => {
    const toastId = toast.loading("Descargando documento...");
    try {
        const token = localStorage.getItem('axionsystem_token');
        const url = getDownloadUrl(id); 
        const response = await fetch(url, { method: 'GET', headers: { 'Authorization': `Bearer ${token}` } });
        if (!response.ok) throw new Error("No se pudo descargar el archivo.");
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl; a.download = `${nombreArchivo}.pdf`;
        document.body.appendChild(a); a.click(); a.remove();
        window.URL.revokeObjectURL(downloadUrl);
        toast.dismiss(toastId); toast.success("Descarga lista ✅");
    } catch (error) { console.error(error); toast.dismiss(toastId); toast.error("Error al descargar PDF"); }
};

// --- COMPONENTE INTERNO: MODAL GENÉRICO ---
const CustomModal = ({ isOpen, onClose, onConfirm, title, message, type = 'info', isLoading = false }: { isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; message: React.ReactNode; type?: 'danger' | 'info' | 'warning'; isLoading?: boolean; }) => {
    if (!isOpen) return null;
    const colors = { danger: { bg: 'bg-red-50', icon: 'text-red-600', btn: 'bg-red-600 hover:bg-red-700', border: 'border-red-100' }, warning: { bg: 'bg-amber-50', icon: 'text-amber-600', btn: 'bg-amber-600 hover:bg-amber-700', border: 'border-amber-100' }, info: { bg: 'bg-blue-50', icon: 'text-blue-600', btn: 'bg-blue-600 hover:bg-blue-700', border: 'border-blue-100' } };
    const style = colors[type];
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className={`bg-white rounded-2xl shadow-2xl w-full max-w-md border ${style.border} transform scale-100 animate-in zoom-in-95 duration-200`}>
                <div className={`p-6 flex gap-4 ${style.bg} rounded-t-2xl border-b ${style.border}`}><div className={`p-3 bg-white rounded-full shadow-sm h-fit ${style.icon}`}>{type === 'danger' && <ShieldAlert size={24} />}{type === 'warning' && <AlertTriangle size={24} />}{type === 'info' && <Info size={24} />}</div><div><h3 className={`text-lg font-bold ${type === 'danger' ? 'text-red-900' : 'text-gray-900'}`}>{title}</h3></div></div>
                <div className="p-6"><div className="text-sm text-gray-600 whitespace-pre-line leading-relaxed">{message}</div></div>
                <div className="p-4 bg-gray-50 rounded-b-2xl flex justify-end gap-3 border-t border-gray-100"><button onClick={onClose} disabled={isLoading} className="px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-lg disabled:opacity-50">Cancelar</button><button onClick={onConfirm} disabled={isLoading} className={`px-6 py-2 text-sm font-bold text-white rounded-lg shadow-md flex items-center gap-2 ${style.btn} disabled:opacity-70`}>{isLoading && <RefreshCw size={14} className="animate-spin"/>} Confirmar</button></div>
            </div>
        </div>
    );
};

// --- HELPERS VISUALES ---
const getIconoActivo = (tipo: string) => { 
    const t = (tipo || '').toLowerCase(); 
    if (t.includes('laptop')) return <Laptop size={20} className="text-blue-600" />; 
    if (t.includes('computadora') || t.includes('desktop') || t.includes('aio') || t.includes('all in one')) return <Monitor size={20} className="text-indigo-600" />; 
    if (t.includes('disco')) return <HardDrive size={20} className="text-emerald-600" />; 
    if (t.includes('teclado')) return <Keyboard size={20} className="text-slate-500" />; 
    if (t.includes('mouse')) return <MousePointer2 size={20} className="text-purple-500" />;
    if (t.includes('bater') || t.includes('pila')) return <Battery size={20} className="text-green-600" />;
    if (t.includes('kit')) return <Box size={20} className="text-orange-500" />;
    if (t.includes('pantalla') || t.includes('monitor')) return <Monitor size={20} className="text-cyan-600" />;
    return <Box size={20} className="text-gray-400" />; 
};

const getClaseEstado = (e: string) => { 
    const s = (e||'').toLowerCase(); 
    if (s==='nuevo') return 'bg-blue-100 text-blue-700 border-blue-200'; 
    if (s.includes('destru')) return 'bg-gray-800 text-white border-gray-900'; 
    return 'bg-gray-50 text-gray-700 border-gray-200'; 
};

const getBadgeMovimiento = (m: string) => { 
    const mov = (m || '').toUpperCase();
    if (mov === 'REINGRESO') return <span className="flex items-center gap-1 text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-1 rounded border border-teal-100"><ArrowDownCircle size={12}/> REINGRESO</span>;
    if (['INGRESO', 'INGRESO_AF'].includes(mov)) return <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-100"><ArrowDownCircle size={12}/> INGRESO</span>;
    if (mov === 'TRASLADO') return <span className="flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded border border-blue-100"><ArrowRightLeft size={12}/> ASIGNADO</span>;
    if (['PRESTAMO'].includes(mov)) return <span className="flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-1 rounded border border-purple-100"><UserCheck size={12}/> PRÉSTAMO</span>;
    if (mov === 'DESCARGO' || mov.includes('BAJA')) return <span className="flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 px-2 py-1 rounded border border-red-100"><ArrowUpCircle size={12}/> BAJA</span>;
    return <span className="text-[10px] text-gray-400 font-medium">---</span>; 
};

// ============================================================================
// 1. VISTA CONSULTA
// ============================================================================
const VistaConsulta = () => {
    const { hasPermission } = useAuth();
    const [activos, setActivos] = useState<ActivoBD[]>([]);
    const [filtrados, setFiltrados] = useState<ActivoBD[]>([]);
    const [busqueda, setBusqueda] = useState('');
    const [fMarca, setFMarca] = useState('');
    const [fModelo, setFModelo] = useState('');
    const [fEstado, setFEstado] = useState('');
    const [categoriaVisual, setCategoriaVisual] = useState<'Computadora' | 'Periférico'>('Computadora');
    const [paginaActual, setPaginaActual] = useState(1);
    const itemsPorPagina = 50;

    const [itemEditar, setItemEditar] = useState<ActivoBD | null>(null);
    const [itemOriginal, setItemOriginal] = useState<ActivoBD | null>(null); 
    const [savingEdit, setSavingEdit] = useState(false);
    
    const [confirmModal, setConfirmModal] = useState<{show: boolean, title: string, message: React.ReactNode, onConfirm: () => void}>({ show: false, title: '', message: '', onConfirm: () => {} });

    const cargarDatos = () => {
        getActivos({ q: busqueda, marca: fMarca, modelo: fModelo, estado: fEstado }).then(res => { 
            const data = Array.isArray(res) ? res.filter((a: any) => !a.tipo_activo?.toLowerCase().includes('caja')) : []; 
            setActivos(data); 
        }); 
    };

    useEffect(() => { cargarDatos(); }, [busqueda, fMarca, fModelo, fEstado]);

    // 🔥 CORRECCIÓN CRÍTICA: FILTRO VISUAL INTELIGENTE
    useEffect(() => {
        let res = activos.filter(item => {
            const tipo = (item.tipo_activo || '').toUpperCase();
            
            let esComputadora = false;
            
            // 1. Lista blanca estricta de computadoras
            if (['COMPUTADORA', 'LAPTOP', 'DESKTOP', 'SERVER', 'SERVIDOR', 'AIO', 'ALL IN ONE', 'CPU', 'NOTEBOOK'].some(k => tipo.includes(k))) {
                esComputadora = true;
            }
            
            // 2. Lista negra estricta (Si parece compu pero es un accesorio, lo sacamos)
            if (['MOUSE', 'TECLADO', 'MONITOR', 'PANTALLA', 'DISCO', 'HDD', 'SSD', 'CARGADOR', 'BATERIA', 'RAM', 'DOCKING', 'MOCHILA', 'CABLE'].some(k => tipo.includes(k))) {
                esComputadora = false;
            }

            const clasifCalculada = esComputadora ? 'Computadora' : 'Periférico';
            return clasifCalculada === categoriaVisual;
        });
        setFiltrados(res);
        setPaginaActual(1);
    }, [activos, categoriaVisual]);

    const datosPaginados = useMemo(() => filtrados.slice((paginaActual - 1) * itemsPorPagina, paginaActual * itemsPorPagina), [filtrados, paginaActual]);
    const totalPaginas = Math.ceil(filtrados.length / itemsPorPagina);
    const limpiarFiltros = () => { setBusqueda(''); setFMarca(''); setFModelo(''); setFEstado(''); };

    const handleStartEdit = (item: ActivoBD) => { setItemEditar({ ...item }); setItemOriginal({ ...item }); };

    const prepararGuardado = () => {
        if (!itemEditar || !itemOriginal) return;
        const cambios: React.ReactNode[] = [];
        if (itemEditar.codigo_inv !== itemOriginal.codigo_inv) cambios.push(<div key="inv"><strong>Inventario:</strong> {itemOriginal.codigo_inv} <ArrowRightLeft className="inline w-3 h-3"/> <span className="text-blue-600 font-bold">{itemEditar.codigo_inv}</span></div>);
        if (itemEditar.serie !== itemOriginal.serie) cambios.push(<div key="sn"><strong>Serie:</strong> {itemOriginal.serie} <ArrowRightLeft className="inline w-3 h-3"/> <span className="text-blue-600 font-bold">{itemEditar.serie}</span></div>);
        if (itemEditar.marca !== itemOriginal.marca) cambios.push(<div key="br"><strong>Marca:</strong> {itemOriginal.marca} <ArrowRightLeft className="inline w-3 h-3"/> <span className="text-blue-600 font-bold">{itemEditar.marca}</span></div>);
        if (itemEditar.modelo !== itemOriginal.modelo) cambios.push(<div key="md"><strong>Modelo:</strong> {itemOriginal.modelo} <ArrowRightLeft className="inline w-3 h-3"/> <span className="text-blue-600 font-bold">{itemEditar.modelo}</span></div>);

        if (cambios.length === 0) return toast('No realizaste ningún cambio.', { icon: 'ℹ️' });

        setConfirmModal({
            show: true, title: 'Confirmar Corrección',
            message: (<div><p className="mb-3 font-medium text-gray-700">Estás a punto de modificar datos históricos. Verifica los cambios:</p><div className="bg-yellow-50 p-3 rounded border border-yellow-200 text-sm text-slate-700 flex flex-col gap-1">{cambios}</div></div>),
            onConfirm: ejecutarGuardado 
        });
    };

    const ejecutarGuardado = async () => {
        setConfirmModal(prev => ({ ...prev, show: false })); 
        if (!itemEditar) return;
        setSavingEdit(true);
        try {
            await updateActivo(itemEditar.id, itemEditar);
            toast.success("Datos actualizados correctamente");
            setItemEditar(null); setItemOriginal(null); cargarDatos(); 
        } catch (error) { console.error(error); toast.error("Error al actualizar activo"); } finally { setSavingEdit(false); }
    };

    return (
        <div className="space-y-6 animate-in fade-in h-full flex flex-col">
            <CustomModal isOpen={confirmModal.show} onClose={() => setConfirmModal(prev => ({ ...prev, show: false }))} onConfirm={confirmModal.onConfirm} title={confirmModal.title} message={confirmModal.message} type="warning" isLoading={savingEdit} />
            {itemEditar && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg border border-gray-200 animate-in zoom-in-95">
                        <div className="p-5 border-b flex justify-between items-center bg-gray-50 rounded-t-2xl"><h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><Edit size={20} className="text-blue-600"/> Editar Datos Maestros</h3><button onClick={() => setItemEditar(null)} className="text-gray-400 hover:text-red-500"><X size={20}/></button></div>
                        <div className="p-6 space-y-4">
                            <div className="bg-blue-50 text-blue-800 text-xs p-3 rounded border border-blue-100 flex gap-2"><Info size={16} className="shrink-0"/><p>Solo se permite corregir errores de registro (Typos). Para cambios de estado físico o bajas, utilice los procesos de Movimiento o Acta.</p></div>
                            <div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 block mb-1">Inventario</label><input value={itemEditar.codigo_inv} onChange={e => setItemEditar({...itemEditar, codigo_inv: e.target.value.toUpperCase()})} className="w-full border p-2 rounded text-sm font-mono uppercase bg-white focus:ring-2 focus:ring-blue-500 outline-none" /></div><div><label className="text-xs font-bold text-gray-500 block mb-1">Serie</label><input value={itemEditar.serie} onChange={e => setItemEditar({...itemEditar, serie: e.target.value.toUpperCase()})} className="w-full border p-2 rounded text-sm font-mono uppercase bg-white focus:ring-2 focus:ring-blue-500 outline-none" /></div></div>
                            <div className="grid grid-cols-2 gap-4"><div><label className="text-xs font-bold text-gray-500 block mb-1">Marca</label><input value={itemEditar.marca} onChange={e => setItemEditar({...itemEditar, marca: e.target.value.toUpperCase()})} className="w-full border p-2 rounded text-sm uppercase bg-white focus:ring-2 focus:ring-blue-500 outline-none" /></div><div><label className="text-xs font-bold text-gray-500 block mb-1">Modelo</label><input value={itemEditar.modelo} onChange={e => setItemEditar({...itemEditar, modelo: e.target.value.toUpperCase()})} className="w-full border p-2 rounded text-sm uppercase bg-white focus:ring-2 focus:ring-blue-500 outline-none" /></div></div>
                            <div><label className="text-xs font-bold text-gray-400 block mb-1">Estado Físico (No editable aquí)</label><div className="w-full border p-2 rounded text-sm bg-gray-100 text-gray-500 font-bold select-none cursor-not-allowed">{itemEditar.estado}</div></div>
                        </div>
                        <div className="p-4 bg-gray-50 rounded-b-2xl flex justify-end gap-3 border-t"><button onClick={() => setItemEditar(null)} className="px-4 py-2 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-lg">Cancelar</button><button onClick={prepararGuardado} className="px-6 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow flex items-center gap-2"><Save size={16}/> Guardar Corrección</button></div>
                    </div>
                </div>
            )}
            <div className="flex justify-center mb-2"><div className="bg-slate-100 p-1 rounded-xl flex shadow-inner"><button onClick={() => setCategoriaVisual('Computadora')} className={`px-6 py-2 rounded-lg text-sm font-bold ${categoriaVisual === 'Computadora' ? 'bg-white shadow text-blue-700' : 'text-slate-500'}`}>Computadoras</button><button onClick={() => setCategoriaVisual('Periférico')} className={`px-6 py-2 rounded-lg text-sm font-bold ${categoriaVisual === 'Periférico' ? 'bg-white shadow text-purple-700' : 'text-slate-500'}`}>Periféricos</button></div></div>
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-4"><div className="flex items-center gap-3"><label className="text-xs font-bold text-gray-500 uppercase flex items-center gap-2"><Filter size={14}/> Filtros Avanzados</label>{(busqueda || fMarca || fModelo || fEstado) && (<button onClick={limpiarFiltros} className="text-[10px] text-red-500 hover:text-red-700 font-bold hover:underline flex items-center gap-1"><X size={10} /> Limpiar todo</button>)}</div><div className="text-xs text-gray-500">Mostrando: <b>{filtrados.length}</b></div></div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div className="relative"><Search className="absolute left-2 top-2.5 text-gray-400" size={16} /><input type="text" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Serie, Código, Tipo..." className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-xs focus:border-brand-primary outline-none shadow-sm"/></div>
                    <input placeholder="Marca..." value={fMarca} onChange={e=>setFMarca(e.target.value)} className="border border-gray-300 rounded-lg p-2 text-xs outline-none focus:border-brand-primary"/>
                    <input placeholder="Modelo..." value={fModelo} onChange={e=>setFModelo(e.target.value)} className="border border-gray-300 rounded-lg p-2 text-xs outline-none focus:border-brand-primary"/>
                    <select value={fEstado} onChange={e=>setFEstado(e.target.value)} className="border border-gray-300 rounded-lg p-2 text-xs bg-white outline-none focus:border-brand-primary"><option value="">- Todos los Estados -</option><option>Nuevo</option><option>Bueno</option><option>Malo</option><option>Reciclado</option><option>Para Destruir</option><option>Destruido</option><option>Para la venta</option></select>
                </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-[600px]">
                <div className="flex-1 overflow-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-bold sticky top-0 border-b z-10">
                            <tr><th className="p-4">Tipo & Activo</th><th className="p-4">Identificación</th><th className="p-4">Detalles Técnicos</th><th className="p-4">Situación</th><th className="p-4 text-center">Estado</th><th className="p-4 text-center">Acta / Baja</th>{hasPermission('editar_activo') && <th className="p-4 text-center w-10">Acción</th>}</tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {datosPaginados.map(i => {
                                const inv = (i.codigo_inv || '').toString().toUpperCase();
                                const mostrarInv = inv && !inv.startsWith('NO-INV') && !inv.startsWith('GEN-') && inv !== 'S/I';
                                
                                const ser = (i.serie || '').toString().toUpperCase();
                                const mostrarSerie = ser && !ser.startsWith('NO-SERIE') && ser !== 'S/S';

                                return (
                                <tr key={i.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="p-4 flex items-center gap-3"><div className="p-2 bg-gray-50 rounded-lg border border-gray-100">{getIconoActivo(i.tipo_activo)}</div><span className="font-bold text-slate-700">{i.tipo_activo}</span></td>
                                    <td className="p-4">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-blue-400 w-[25px]">INV:</span>
                                                {mostrarInv ? (
                                                    <span className="font-mono text-sm bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100 font-bold">{i.codigo_inv}</span>
                                                ) : (
                                                    <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded border border-gray-200">S/I</span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-blue-400 w-[25px]">SN:</span>
                                                {mostrarSerie ? (
                                                    <span className="font-mono text-sm font-bold text-slate-700">{i.serie}</span>
                                                ) : (
                                                    <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded border border-gray-200">S/S</span>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4"><div className="flex flex-col"><span className="font-bold text-slate-700">{i.marca}</span><span className="text-xs text-gray-500 uppercase">{i.modelo}</span></div></td>
                                    <td className="p-4">{getBadgeMovimiento(i.ultimo_movimiento || i.situacion || 'INGRESO')}</td>
                                    <td className="p-4 text-center"><span className={`px-2 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${getClaseEstado(i.estado)}`}>{i.estado}</span></td>
                                    <td className="p-4 text-center">{i.numero_acta ? (<span className="inline-flex items-center gap-2 text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded border border-slate-200"><FileText size={12}/> {i.numero_acta}</span>) : <span className="text-gray-300 text-xs">-</span>}</td>
                                    {hasPermission('editar_activo') && (<td className="p-4 text-center"><button onClick={() => handleStartEdit(i)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Editar Información"><Edit size={16}/></button></td>)}
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
                {totalPaginas > 1 && (<div className="p-4 border-t border-gray-100 flex justify-between items-center bg-gray-50"><button onClick={() => setPaginaActual(p => Math.max(1, p - 1))} disabled={paginaActual === 1} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"><ChevronLeft size={16}/> Anterior</button><span className="text-sm font-bold text-slate-500">Página {paginaActual} de {totalPaginas}</span><button onClick={() => setPaginaActual(p => Math.min(totalPaginas, p + 1))} disabled={paginaActual === totalPaginas} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed">Siguiente <ChevronRight size={16}/></button></div>)}
            </div>
        </div>
    );
};

// ============================================================================
// 2. VISTA DESTRUCCIÓN
// ============================================================================
const VistaDestruccion = () => {
    const [candidatos, setCandidatos] = useState<ActivoBD[]>([]);
    const [seleccionados, setSeleccionados] = useState<string[]>([]);
    const [actas, setActas] = useState<Acta[]>([]);
    const [actaId, setActaId] = useState('');
    const [loading, setLoading] = useState(false);
    const [loteGeneradoId, setLoteGeneradoId] = useState<number | null>(null);
    const [confirmModal, setConfirmModal] = useState<{show: boolean, title: string, message: string, onConfirm: () => void}>({ show: false, title: '', message: '', onConfirm: () => {} });

    useEffect(() => { cargarDatos(); cargarActas(); }, []);

    const cargarDatos = () => {
        getActivos().then(res => {
            if(Array.isArray(res)) {
                const filtrados = res.filter((a: any) => (a.tipo_activo?.toLowerCase().includes('disco') || a.tipo_activo?.toLowerCase().includes('hdd') || a.tipo_activo?.toLowerCase().includes('ssd')) && a.estado === 'Para Destruir');
                setCandidatos(filtrados);
            }
        });
    };

    const cargarActas = () => { getListaActas().then(res => { if(Array.isArray(res)) setActas(res); }); };
    const handleSelectAll = () => setSeleccionados(seleccionados.length === candidatos.length ? [] : candidatos.map(c => c.id));
    const toggleSelect = (id: string) => setSeleccionados(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);

    const solicitarDestruccion = () => {
        if (seleccionados.length === 0) return toast.error("Selecciona equipos");
        if (!actaId) return toast.error("Selecciona Acta Madre");
        setConfirmModal({ show: true, title: '⚠️ CONFIRMACIÓN', message: `Vas a destruir ${seleccionados.length} equipos.\n¿Proceder?`, onConfirm: ejecutarDestruccion });
    };

    const ejecutarDestruccion = async () => {
        setConfirmModal(prev => ({ ...prev, show: false }));
        setLoading(true);
        try {
            const res = await procesarDestruccion({ ids: seleccionados, actaId });
            toast.success("Lote de Baja Generado", { style: { border: '1px solid #10B981', backgroundColor: '#D1FAE5'} });
            setLoteGeneradoId(res.nuevoLoteId); setSeleccionados([]); cargarDatos();
        } catch (e) { toast.error("Error al procesar"); } finally { setLoading(false); }
    };

    const descargarBaja = () => { if (loteGeneradoId) handleDescargarPDF(loteGeneradoId, `Acta_Baja_Lote_${loteGeneradoId}`); };
    const actasMadre = actas.filter(a => a.tipo === 'Destrucción' && !a.numero_acta.startsWith('BAJA-') && a.activa !== false);

    return (
        <div className="flex gap-6 h-[600px]">
            <CustomModal isOpen={confirmModal.show} onClose={() => setConfirmModal(prev => ({ ...prev, show: false }))} onConfirm={confirmModal.onConfirm} title={confirmModal.title} message={confirmModal.message} type="danger" isLoading={loading} />
            <div className="flex-1 bg-white p-5 rounded-xl shadow flex flex-col">
                <h3 className="font-bold text-red-800 mb-4 flex gap-2"><ShieldAlert/> Discos Para Destrucción</h3>
                <div className="flex-1 overflow-auto border rounded">
                    <table className="w-full text-sm text-left"><thead className="bg-red-50 text-red-700 sticky top-0"><tr><th className="p-3 w-10 text-center"><input type="checkbox" onChange={handleSelectAll} checked={candidatos.length>0 && seleccionados.length===candidatos.length} className="accent-red-600"/></th><th className="p-3">Equipo</th><th className="p-3">Estado</th></tr></thead>
                        <tbody>{candidatos.map(c => (<tr key={c.id} onClick={() => toggleSelect(c.id)} className="hover:bg-red-50 cursor-pointer border-b"><td className="p-3 text-center"><input type="checkbox" checked={seleccionados.includes(c.id)} readOnly className="accent-red-600"/></td><td className="p-3 font-mono">{c.codigo_inv} <span className="text-gray-400">({c.serie})</span></td><td className="p-3">
                            <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-bold whitespace-nowrap block w-max">{c.estado}</span>
                        </td></tr>))}</tbody>
                    </table>
                </div>
            </div>
            <div className="w-80 bg-white p-5 rounded-xl border h-fit shadow-sm">
                <h4 className="font-bold text-slate-700 mb-4">Ejecutar Baja</h4>
                <select className="w-full border rounded p-2 text-sm mb-4" value={actaId} onChange={e=>setActaId(e.target.value)}><option value="">-- Acta Madre --</option>{actasMadre.map(a => <option key={a.id} value={a.id}>{a.numero_acta}</option>)}</select>
                <button onClick={solicitarDestruccion} disabled={loading || seleccionados.length===0} className="w-full bg-red-600 text-white py-3 rounded font-bold shadow disabled:opacity-50">Confirmar Baja</button>
                {loteGeneradoId && (<button onClick={descargarBaja} className="w-full mt-4 text-blue-600 bg-blue-50 py-2 rounded-lg font-bold text-xs hover:bg-blue-100 flex items-center justify-center gap-2"><Download size={14}/> Descargar Acta Generada</button>)}
            </div>
        </div>
    );
};

// ============================================================================
// 3. VISTA CARGA (CORREGIDO: TIPOS COMPUTADORA + CÓDIGO FANTASMA)
// ============================================================================
const VistaCarga = ({ notifyChange }: { notifyChange?: (hasItems: boolean) => void }) => {
    const [subTab, setSubTab] = useState<'items' | 'acta'>('items');
    const [lista, setLista] = useState<ItemInventario[]>([]);
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [newActaMadre, setNewActaMadre] = useState({ numero: '', tipo: 'Destrucción', obs: '' });
    const [fileActaMadre, setFileActaMadre] = useState<File|null>(null);
    const [uploadingActa, setUploadingActa] = useState(false);
    const [actasMadre, setActasMadre] = useState<Acta[]>([]); 

    useEffect(() => { if (notifyChange) notifyChange(lista.length > 0); }, [lista, notifyChange]);

    const [tipoSeleccionado, setTipoSeleccionado] = useState('Pantalla');
    const [marca, setMarca] = useState('');
    const [modelo, setModelo] = useState('');
    const [serie, setSerie] = useState('');
    const [inventario, setInventario] = useState('');
    const [estado, setEstado] = useState('Nuevo');
    
    const [esGenerico, setEsGenerico] = useState(false); 
    const [sinSerie, setSinSerie] = useState(false);
    const [sinModelo, setSinModelo] = useState(false);
    const [sinInventario, setSinInventario] = useState(false);

    const [discoTecnologia, setDiscoTecnologia] = useState('SSD'); 
    const [discoCapacidad, setDiscoCapacidad] = useState(''); 
    const [discoEstado, setDiscoEstado] = useState('Nuevo'); 
    
    const [tipoComputadora, setTipoComputadora] = useState('Desktop'); 
    const [pantallaTipo, setPantallaTipo] = useState('Desktop');
    const [pantallaPulgadas, setPantallaPulgadas] = useState('19"');
    const [tecladoTipo, setTecladoTipo] = useState('Desktop');
    const [conexion, setConexion] = useState('USB');
    const [subTipoOtro, setSubTipoOtro] = useState('Batería');
    const [ramTecnologia, setRamTecnologia] = useState('DDR4');
    const [ramCapacidad, setRamCapacidad] = useState('8GB');
    const [ramFormato, setRamFormato] = useState('LAPTOP');
    const [bateriaTipo, setBateriaTipo] = useState('Laptop');

    const [confirmModal, setConfirmModal] = useState<{show: boolean, type: 'danger'|'info'|'warning', title: string, message: string, onConfirm: () => void}>({ show: false, type: 'info', title: '', message: '', onConfirm: () => {} });
    const opcionesOtro = ["Batería", "Kit de Teclado y Mouse Inalámbrico", "Cargador", "Diadema", "Docking Station", "Adaptador", "Mochila", "Cable de seguridad", ];

    const capitalizar = (texto: string) => { if (!texto) return ''; return texto.toString().toLowerCase().replace(/(?:^|\s)\S/g, function(a) { return a.toUpperCase(); }); };

    useEffect(() => {
        setEsGenerico(false); setSinSerie(false); setSinModelo(false); setSinInventario(false);
        setModelo(''); setSerie(''); setInventario(''); setDiscoCapacidad('');
        setTipoComputadora('Desktop'); setPantallaTipo('Desktop'); setTecladoTipo('Desktop'); setConexion('USB'); setBateriaTipo('Laptop');
        if (tipoSeleccionado === 'Otro') setSubTipoOtro('Batería');
    }, [tipoSeleccionado]);

    useEffect(() => { if (esGenerico) setModelo('GENERICO'); else setModelo(''); }, [esGenerico]);
    useEffect(() => { if (sinInventario) setInventario(''); }, [sinInventario]);
    useEffect(() => { if (sinSerie) setSerie(''); }, [sinSerie]);
    useEffect(() => { if (subTab === 'acta') setSubTab('items'); }, []);

    const cargarActasMadre = () => { getListaActas().then(res => { if(Array.isArray(res)) setActasMadre(res.filter(a => !a.numero_acta.startsWith('BAJA') && !a.tipo.includes('Lote'))); }); };
    const categoriasBotones = [{ id: 'Pantalla', icon: Monitor }, { id: 'Teclado', icon: Keyboard }, { id: 'Mouse', icon: MousePointer2 }, { id: 'Disco', icon: HardDrive }, { id: 'Computadora', icon: Laptop }, { id: 'Otro', icon: Box }];

    // 1. AGREGA MANUALMENTE A LA TABLA (Visual)
    const handleAddManual = () => {
        if (!marca.trim()) return toast.error("❌ Marca obligatoria");
        
        const noRequiereModelo = tipoSeleccionado === 'Disco' || 
                                 tipoSeleccionado === 'Mouse' || 
                                 tipoSeleccionado === 'Teclado' || 
                                 tipoSeleccionado === 'Pantalla' || 
                                 (tipoSeleccionado === 'Otro') || 
                                 esGenerico;
        
        if (!noRequiereModelo && !modelo.trim()) return toast.error("❌ Modelo obligatorio");
        
        const haySerieEscrita = serie.trim().length > 0;
        const hayInvEscrito = inventario.trim().length > 0;
        
        if (sinSerie && sinInventario) {
            return toast.error("❌ ERROR: No puedes dejar el equipo sin NINGUNA identificación (Inventario y Serie vacíos).");
        }

        if (!sinSerie && !haySerieEscrita) return toast.error("Falta el Número de Serie");
        if (!sinInventario && !hayInvEscrito) return toast.error("Falta el Código de Inventario");

        let finalModelo = esGenerico ? 'S/M' : modelo.toUpperCase();
        
        const finalInv = sinInventario ? '' : inventario.toUpperCase();
        const finalSerie = sinSerie ? '' : serie.toUpperCase();

        let sub = ''; let cap = ''; let tipoFinal = tipoSeleccionado;
        
        // 🔥 CORRECCIÓN: Si es computadora, usamos el tipo específico (Desktop/Laptop)
        if (tipoSeleccionado === 'Computadora') {
            sub = tipoComputadora; 
            tipoFinal = tipoComputadora; // Esto se guarda en la BD
        }
        
        if (tipoSeleccionado === 'Pantalla') { sub = pantallaTipo; if (pantallaTipo === 'Desktop') finalModelo = `Monitor ${pantallaPulgadas} ${finalModelo !== 'S/M' ? finalModelo : ''}`.trim(); else finalModelo = `Laptop ${finalModelo}`; }
        if (tipoSeleccionado === 'Teclado') { sub = tecladoTipo; if (tecladoTipo === 'Desktop') finalModelo = `Teclado ${conexion} ${finalModelo !== 'S/M' ? finalModelo : ''}`.trim(); else finalModelo = `Teclado Laptop ${finalModelo}`; }
        if (tipoSeleccionado === 'Mouse') finalModelo = `Mouse ${conexion} ${finalModelo !== 'S/M' ? finalModelo : ''}`.trim();
        if (tipoSeleccionado === 'Otro') { sub = subTipoOtro; if (subTipoOtro === 'Batería') { if (bateriaTipo === 'BIOS') finalModelo = 'CR2032'; else finalModelo = `Batería Laptop ${finalModelo}`; } else if (subTipoOtro === 'RAM') { finalModelo = `MEMORIA ${ramTecnologia} ${ramCapacidad} ${ramFormato}`; } else { if (!modelo.trim()) finalModelo = subTipoOtro.toUpperCase(); } }
        if(tipoSeleccionado==='Disco') { sub = discoTecnologia; cap = discoCapacidad.toUpperCase(); finalModelo = `${discoTecnologia} ${cap}`; }
        
        const marcaFinal = capitalizar(marca);
        
        setLista([...lista, { 
            id: Date.now().toString() + Math.random().toString(36).substring(2), 
            tipo: tipoFinal, 
            subTipo: sub, 
            capacidad: cap, 
            marca: marcaFinal, 
            modelo: finalModelo, 
            serie: finalSerie, 
            inventario: finalInv, 
            estado: tipoSeleccionado==='Disco' ? discoEstado : estado, 
            origen: 'Manual', 
            situacion: 'INGRESO' 
        }]);
        
        toast.success("✅ Agregado a la lista temporal"); 
        
        setSerie(''); setInventario(''); setMarca(''); setModelo(''); setDiscoCapacidad('');
        setSinSerie(false); setSinInventario(false); setEsGenerico(false);
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]; if(!file) return;
        const reader = new FileReader(); reader.readAsArrayBuffer(file);
        reader.onload = (evt) => {
            if (!evt.target?.result) return;
            const workbook = XLSX.read(evt.target.result, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const rawData = XLSX.utils.sheet_to_json(worksheet);
            const n: ItemInventario[] = [];
            rawData.forEach((rowRaw: any) => {
                const r = Object.keys(rowRaw).reduce((acc, key) => { acc[key.toLowerCase().trim()] = rowRaw[key]; return acc; }, {} as any);
                const invReal = r['inventario'] ? r['inventario'].toString().trim().toUpperCase() : ''; 
                const serieReal = r['serie'] ? r['serie'].toString().trim().toUpperCase() : 'S/N';
                if(invReal || (serieReal && serieReal !== 'S/N')) {
                    let sub = r['tecnologia'] || r['subtipo'] || ''; let cap = r['capacidad'] || '';
                    const tipoRaw = r['tipo'] ? r['tipo'].toString() : 'Equipo';
                    if (tipoRaw.toLowerCase() === 'disco') { const tec = sub.toString().toUpperCase(); if (tec.includes('SSD')) sub='SSD'; else if (tec.includes('HDD')) sub='HDD'; else if (tec.includes('M.2')) sub='M.2'; else sub='SSD'; }
                    else if (tipoRaw.toLowerCase().includes('computadora')) { sub = sub || 'Desktop'; }
                    const marcaLimpia = capitalizar(r['marca'] || 'GEN');
                    const modeloLimpio = capitalizar(r['modelo']?.toString() || 'S/M');
                    n.push({ id: Date.now().toString() + Math.random().toString(36).substring(2), inventario: invReal, serie: serieReal, marca: marcaLimpia, modelo: modeloLimpio, tipo: capitalizar(tipoRaw), subTipo: sub, estado: capitalizar(r['estado'] || 'Nuevo'), origen: 'Excel', situacion: 'INGRESO', capacidad: cap });
                }
            });
            if(n.length > 0) { setLista(prev => [...n, ...prev]); toast.success(`Cargados ${n.length} ítems`); } else { toast.error("No se encontraron datos válidos en el Excel."); }
            if(fileInputRef.current) fileInputRef.current.value = '';
        };
    };

    const solicitarGuardado = async () => { if (lista.length === 0) return toast.error("Lista vacía"); setLoading(true); try { const conflictos = await verificarConflictosCarga(lista); if (conflictos.length > 0) { const resumen = conflictos.slice(0, 5).map((c: any) => `• ${c.codigo}: ${c.cambios}`).join('\n'); setConfirmModal({ show: true, type: 'warning', title: '⚠️ CAMBIOS DETECTADOS', message: `Equipos existentes cambiarán:\n\n${resumen}\n\n¿Sobrescribir?`, onConfirm: ejecutarGuardado }); setLoading(false); } else { setConfirmModal({ show: true, type: 'info', title: 'CONFIRMACIÓN', message: `Vas a ingresar ${lista.length} ítems.\n¿Proceder?`, onConfirm: ejecutarGuardado }); setLoading(false); } } catch (e: any) { toast.error("Error: " + e.message); setLoading(false); } };

    // 2. GUARDA EN LA BASE DE DATOS (BLINDADO)
    const ejecutarGuardado = async () => { 
        setConfirmModal(prev => ({ ...prev, show: false })); 
        setLoading(true); 
        try { 
            const itemsParaEnviar = lista.map(i => { 
                let finalModel = i.modelo; 
                
                if (i.tipo === 'Disco') { 
                    const specs = `${i.subTipo || ''} ${i.capacidad || ''}`.trim(); 
                    const mUp = (i.modelo||'').toUpperCase(); 
                    if (!i.modelo || ['GEN','GENERICO','S/M'].includes(mUp)) finalModel = specs; 
                    else if (mUp.includes((i.capacidad||'').toUpperCase())) finalModel = i.modelo; 
                    else finalModel = `${i.modelo} ${specs}`.trim(); 
                } 
                
                let finalTipo = i.tipo; 
                
                // 1. PREPARAMOS LOS DATOS SEGUROS
                const invString = (i.inventario || '').trim();
                const serieString = (i.serie || '').trim();

                return { 
                    ...i, 
                    id: undefined, // Siempre creamos nuevo
                    tipo: finalTipo, 
                    modelo: finalModel,
                    
                    // Si el string está vacío, mandamos null
                    inventario: invString === '' ? null : invString,
                    serie: serieString === '' ? null : serieString,

                    ultimo_movimiento: 'INGRESO' 
                }; 
            }); 
            
            const formData = new FormData(); 
            formData.append('datos', JSON.stringify({ items: itemsParaEnviar, acta: { modo: 'omitir' } })); 
            
            await uploadInventario(formData); 
            toast.success(`✅ Guardado.`); 
            setLista([]); 
        } catch(e: any) { 
            console.error(e); 
            toast.error("Error: " + e.message); 
        } finally { 
            setLoading(false); 
        } 
    };

    const handleSubirActaMadre = async () => { 
        if(!newActaMadre.numero || !fileActaMadre) return toast.error("Faltan datos"); 
        setUploadingActa(true); 
        const fd = new FormData(); 
        fd.append('numero', newActaMadre.numero); 
        fd.append('tipo', 'Destrucción'); 
        fd.append('observaciones', newActaMadre.obs); 
        fd.append('pdf', fileActaMadre); 
        try { 
            await crearActa(fd); 
            toast.success("Acta subida"); 
            setNewActaMadre({numero:'',tipo:'Ingreso',obs:''}); 
            setFileActaMadre(null); 
            cargarActasMadre(); 
        } catch(e) { 
            toast.error("Error al subir acta"); 
        } finally { 
            setUploadingActa(false); 
        } 
    };   
    const handleToggleEstado = async (id: number, estadoActual: boolean) => { const accion = estadoActual ? "ARCHIVAR" : "REACTIVAR"; if(!confirm(`¿Deseas ${accion} esta Acta?`)) return; try { await cambiarEstadoActa(id, !estadoActual); toast.success("Estado actualizado"); cargarActasMadre(); } catch(e) { toast.error("Error"); } };
    const handleRenombrar = async (id: number, nombreActual: string) => { const nuevo = prompt("Nuevo nombre:", nombreActual); if (!nuevo || nuevo === nombreActual) return; try { await renombrarActaAPI(id, nuevo); toast.success("Renombrado"); cargarActasMadre(); } catch(e) { toast.error("Error"); } };

    // --- RENDERIZADO DE CAMPOS (CON CHECKBOXES N/A RESTAURADOS) ---
    const renderCampos = () => { 
        if (tipoSeleccionado === 'Disco') return (
            <div className="space-y-4 animate-in fade-in">
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-bold text-slate-500 mb-1 block">Tipo de Disco</label><div className="flex gap-2"><button onClick={() => setDiscoTecnologia('SSD')} className={`flex-1 py-2 text-xs rounded border ${discoTecnologia === 'SSD' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>SSD</button><button onClick={() => setDiscoTecnologia('HDD')} className={`flex-1 py-2 text-xs rounded border ${discoTecnologia === 'HDD' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>HDD</button><button onClick={() => setDiscoTecnologia('M.2')} className={`flex-1 py-2 text-xs rounded border ${discoTecnologia === 'M.2' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>M.2</button></div></div>
                    <div><label className="text-xs font-bold text-slate-500 mb-1 block">Capacidad</label><input className="w-full border rounded-lg p-2 text-sm" value={discoCapacidad} onChange={e => setDiscoCapacidad(e.target.value)} placeholder="Ej: 500GB"/></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-bold text-slate-500 block">Marca</label><input className="w-full border rounded-lg p-2 text-sm" value={marca} onChange={e => setMarca(e.target.value)} placeholder="Ej: Kingston"/></div>
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Inventario</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinInventario} onChange={e => setSinInventario(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm font-mono" value={inventario} onChange={e => setInventario(e.target.value)} placeholder="Etiqueta..." disabled={sinInventario}/></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Serie</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinSerie} onChange={e => setSinSerie(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm font-mono" value={serie} onChange={e => setSerie(e.target.value)} placeholder="SN..." disabled={sinSerie}/></div>
                    <div><label className="text-xs font-bold text-slate-500 block mb-1">Estado</label><select className="w-full border rounded-lg p-2 text-sm bg-white" value={discoEstado} onChange={(e) => setDiscoEstado(e.target.value)}><option>Nuevo</option><option>Reciclado</option><option>Para Destruir</option><option>Para la venta</option></select></div>
                </div>
            </div>
        ); 

        if (tipoSeleccionado === 'Pantalla') return (
            <div className="space-y-4 animate-in fade-in">
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-bold text-slate-500 mb-1 block">Tipo</label><div className="flex gap-2"><button onClick={() => setPantallaTipo('Desktop')} className={`flex-1 py-2 text-xs rounded border ${pantallaTipo === 'Desktop' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>Desktop</button><button onClick={() => setPantallaTipo('Laptop')} className={`flex-1 py-2 text-xs rounded border ${pantallaTipo === 'Laptop' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>Laptop</button></div></div>
                    {pantallaTipo === 'Desktop' && <div><label className="text-xs font-bold text-slate-500 block mb-1">Pulgadas</label><select className="w-full border rounded-lg p-2 text-sm bg-white" value={pantallaPulgadas} onChange={e => setPantallaPulgadas(e.target.value)}><option value='14"'>14"</option><option value='19"'>19"</option><option value='22"'>22"</option><option value='24"'>24"</option><option value='27"'>27"</option></select></div>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-bold text-slate-500 block">Marca</label><input className="w-full border rounded-lg p-2 text-sm" value={marca} onChange={e => setMarca(e.target.value)} placeholder="Marca..."/></div>
                    <div><label className="text-xs font-bold text-slate-500 block">Modelo</label><input className="w-full border rounded-lg p-2 text-sm" value={modelo} onChange={e => setModelo(e.target.value)} placeholder={pantallaTipo==='Laptop' ? 'Ej: Latitude 3420' : 'Opcional'}/></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Inventario</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinInventario} onChange={e => setSinInventario(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={inventario} onChange={e => setInventario(e.target.value)} disabled={sinInventario}/></div>
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Serie</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinSerie} onChange={e => setSinSerie(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={serie} onChange={e => setSerie(e.target.value)} disabled={sinSerie}/></div>
                </div>
                <div><label className="text-xs font-bold text-slate-500 block mb-1">Estado</label><select className="w-full border rounded-lg p-2 text-sm bg-white" value={estado} onChange={e => setEstado(e.target.value)}><option>Nuevo</option><option>Reciclado</option><option>Para Destruir</option><option>Para la venta</option></select></div>
            </div>
        );

        if (tipoSeleccionado === 'Teclado' || tipoSeleccionado === 'Mouse') {
            return (
                <div className="space-y-4 animate-in fade-in">
                    <div className="grid grid-cols-2 gap-4">
                        {tipoSeleccionado === 'Teclado' && (
                            <div><label className="text-xs font-bold text-slate-500 mb-1 block">Uso</label><div className="flex gap-2"><button onClick={() => setTecladoTipo('Desktop')} className={`flex-1 py-2 text-xs rounded border ${tecladoTipo === 'Desktop' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>Desktop</button><button onClick={() => setTecladoTipo('Laptop')} className={`flex-1 py-2 text-xs rounded border ${tecladoTipo === 'Laptop' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>Laptop</button></div></div>
                        )}
                        <div><label className="text-xs font-bold text-slate-500 mb-1 block">Conexión</label><select className="w-full border rounded-lg p-2 text-sm bg-white" value={conexion} onChange={e => setConexion(e.target.value)}><option>USB</option><option>Inalámbrico</option><option>Flex/Interno</option></select></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div><label className="text-xs font-bold text-slate-500 block">Marca</label><input className="w-full border rounded-lg p-2 text-sm" value={marca} onChange={e => setMarca(e.target.value)} placeholder="Ej: Genius"/></div>
                        <div><label className="text-xs font-bold text-slate-500 block">Modelo</label><input className="w-full border rounded-lg p-2 text-sm" value={modelo} onChange={e => setModelo(e.target.value)} placeholder="Opcional"/></div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Inventario</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinInventario} onChange={e => setSinInventario(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={inventario} onChange={e => setInventario(e.target.value)} disabled={sinInventario}/></div>
                        <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Serie</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinSerie} onChange={e => setSinSerie(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={serie} onChange={e => setSerie(e.target.value)} disabled={sinSerie}/></div>
                    </div>
                    <div><label className="text-xs font-bold text-slate-500 block mb-1">Estado</label><select className="w-full border rounded-lg p-2 text-sm bg-white" value={estado} onChange={e => setEstado(e.target.value)}><option>Nuevo</option><option>Reciclado</option><option>Para Destruir</option><option>Para la venta</option></select></div>
                </div>
            );
        }

        if (tipoSeleccionado === 'Otro') return (
            <div className="space-y-4 animate-in fade-in">
                <div>
                    <label className="text-xs font-bold text-slate-500 block mb-1">Tipo Accesorio</label>
                    <select className="w-full border rounded-lg p-2 text-sm bg-yellow-50" value={subTipoOtro} onChange={(e) => setSubTipoOtro(e.target.value)}>{opcionesOtro.map(o=><option key={o} value={o}>{o}</option>)}<option>RAM</option></select>
                </div>
                {subTipoOtro === 'Batería' && (<div className="bg-green-50 p-3 rounded-lg border border-green-100 mb-2"><label className="text-[10px] font-bold text-green-700 block mb-1">Tipo Batería</label><div className="flex gap-2"><button onClick={() => setBateriaTipo('Laptop')} className={`flex-1 py-1.5 text-xs rounded border ${bateriaTipo === 'Laptop' ? 'bg-white border-green-500 text-green-700 font-bold shadow-sm' : 'border-transparent text-green-600'}`}>Para Laptop</button><button onClick={() => setBateriaTipo('BIOS')} className={`flex-1 py-1.5 text-xs rounded border ${bateriaTipo === 'BIOS' ? 'bg-white border-green-500 text-green-700 font-bold shadow-sm' : 'border-transparent text-green-600'}`}>Para BIOS</button></div></div>)}
                {(subTipoOtro === 'RAM') && (<div className="bg-blue-50 p-3 rounded-lg border border-blue-100 grid grid-cols-3 gap-3"><div><label className="text-[10px] font-bold text-blue-700 block mb-1">Tecnología</label><select className="w-full border rounded p-1.5 text-xs" value={ramTecnologia} onChange={e=>setRamTecnologia(e.target.value)}><option>DDR3</option><option>DDR4</option><option>DDR5</option></select></div><div><label className="text-[10px] font-bold text-blue-700 block mb-1">Capacidad</label><select className="w-full border rounded p-1.5 text-xs" value={ramCapacidad} onChange={e=>setRamCapacidad(e.target.value)}><option>4GB</option><option>8GB</option><option>16GB</option><option>32GB</option></select></div><div><label className="text-[10px] font-bold text-blue-700 block mb-1">Formato</label><select className="w-full border rounded p-1.5 text-xs" value={ramFormato} onChange={e=>setRamFormato(e.target.value)}><option value="LAPTOP">LAPTOP</option><option value="DESKTOP">DESKTOP</option></select></div></div>)}
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-bold text-slate-500 block">Marca</label><input className="w-full border rounded-lg p-2 text-sm" value={marca} onChange={e => setMarca(e.target.value)} placeholder="Ej: Dell"/></div>
                    {(subTipoOtro !== 'RAM' && !(subTipoOtro === 'Batería' && bateriaTipo === 'BIOS')) && (<div><label className="text-xs font-bold text-slate-500 block">Modelo</label><input className="w-full border rounded-lg p-2 text-sm" value={modelo} onChange={e => setModelo(e.target.value)} placeholder="Ej: Latitude 3420"/></div>)}
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Inventario</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinInventario} onChange={e => setSinInventario(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={inventario} onChange={e => setInventario(e.target.value)} disabled={sinInventario}/></div>
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Serie</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinSerie} onChange={e => setSinSerie(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={serie} onChange={e => setSerie(e.target.value)} disabled={sinSerie}/></div>
                </div>
                <div><label className="text-xs font-bold text-slate-500 block mb-1">Estado</label><select className="w-full border rounded-lg p-2 text-sm bg-white" value={estado} onChange={e => setEstado(e.target.value)}><option>Nuevo</option><option>Reciclado</option><option>Para Destruir</option><option>Para la venta</option></select></div>
            </div>
        );

        return (
            <div className="space-y-4 animate-in fade-in">
                {tipoSeleccionado === 'Computadora' && (<div><label className="text-xs font-bold text-slate-500 mb-1 block">Tipo Computadora</label><div className="flex gap-2"><button onClick={() => setTipoComputadora('Desktop')} className={`flex-1 py-2 text-xs rounded border ${tipoComputadora === 'Desktop' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>Desktop</button><button onClick={() => setTipoComputadora('Laptop')} className={`flex-1 py-2 text-xs rounded border ${tipoComputadora === 'Laptop' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>Laptop</button><button onClick={() => setTipoComputadora('All in One')} className={`flex-1 py-2 text-xs rounded border ${tipoComputadora === 'All in One' ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'border-slate-300 text-slate-600'}`}>AIO</button></div></div>)}
                <div className="grid grid-cols-2 gap-4">
                    <div><label className="text-xs font-bold text-slate-500 block">Marca</label><input className="w-full border rounded-lg p-2 text-sm" value={marca} onChange={e => setMarca(e.target.value)} placeholder="Ej: Dell"/></div>
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Modelo</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={esGenerico} onChange={e => setEsGenerico(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">Es Genérico</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={modelo} onChange={e => setModelo(e.target.value)} disabled={esGenerico}/></div>
                </div>
                {/* ✅ CHECKBOXES AGREGADOS */}
                <div className="grid grid-cols-2 gap-4">
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Inventario</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinInventario} onChange={e => setSinInventario(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={inventario} onChange={e => setInventario(e.target.value)} disabled={sinInventario}/></div>
                    <div><div className="flex justify-between items-center mb-1"><label className="text-xs font-bold text-slate-500">Serie</label><label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinSerie} onChange={e => setSinSerie(e.target.checked)} className="w-3 h-3 accent-slate-600"/><span className="text-[10px] text-slate-400 font-bold">N/A</span></label></div><input className="w-full border rounded-lg p-2 text-sm" value={serie} onChange={e => setSerie(e.target.value)} disabled={sinSerie}/></div>
                </div>
                <div><label className="text-xs font-bold text-slate-500 block mb-1">Estado</label><select className="w-full border rounded-lg p-2 text-sm bg-white" value={estado} onChange={e => setEstado(e.target.value)}><option>Nuevo</option><option>Reciclado</option><option>Para Destruir</option><option>Para la venta</option></select></div>
            </div>
        );
    };

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <CustomModal isOpen={confirmModal.show} onClose={() => setConfirmModal(prev => ({ ...prev, show: false }))} onConfirm={confirmModal.onConfirm} title={confirmModal.title} message={confirmModal.message} type={confirmModal.type} isLoading={loading} />
            <div className="flex justify-center mb-6"><div className="bg-gray-100 p-1 rounded-xl flex gap-1 shadow-inner"><button onClick={() => setSubTab('items')} className={`px-6 py-2 rounded-lg text-sm font-bold ${subTab === 'items' ? 'bg-white shadow text-brand-primary' : 'text-gray-500'}`}>Items</button></div></div>
            {subTab === 'items' && (<div className="grid grid-cols-1 lg:grid-cols-12 gap-6"><div className="lg:col-span-4 space-y-6"><div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100 h-fit"><div className="mb-6 grid grid-cols-3 gap-2">{categoriasBotones.map(c=>(<button key={c.id} onClick={()=>setTipoSeleccionado(c.id)} className={`flex flex-col items-center p-2 rounded-lg border ${tipoSeleccionado===c.id?'border-brand-primary bg-teal-50/50 text-brand-primary':'border-slate-200 text-slate-500'}`}><c.icon size={20}/><span className="text-[10px] mt-1 font-bold">{c.id}</span></button>))}</div><div className="bg-slate-50 p-4 rounded-xl border border-slate-200">{renderCampos()}</div><button onClick={handleAddManual} className="w-full mt-4 bg-slate-800 text-white font-bold py-3 rounded-lg flex justify-center gap-2"><Plus size={20}/> Agregar a Lista</button><div className="pt-4 border-t mt-4"> <button onClick={descargarPlantillaXLSX} className="w-full mb-2 bg-slate-100 text-slate-600 border border-slate-300 font-bold py-2 rounded-xl hover:bg-slate-200 flex justify-center gap-2 text-sm"><FileDown size={18}/> Descargar Plantilla</button> <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".xlsx, .xls" /><button onClick={() => fileInputRef.current?.click()} className="w-full bg-green-50 text-green-700 border border-green-200 font-bold py-2 rounded-xl hover:bg-green-100 flex justify-center gap-2 text-sm"><FileSpreadsheet size={18}/> Importar Excel</button></div></div></div><div className="lg:col-span-8 bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden flex flex-col h-[750px]"><div className="p-4 bg-gray-50 border-b flex justify-between items-center"><h3 className="font-bold text-gray-700 flex items-center gap-2"><CheckCircle size={18} className="text-green-600"/> Previsualización ({lista.length})</h3>{lista.length > 0 && <button onClick={() => setLista([])} className="text-red-500 text-xs font-bold hover:underline">Limpiar Todo</button>}</div><div className="flex-1 overflow-auto"><table className="w-full text-xs text-left"><thead className="bg-gray-50 uppercase text-gray-400"><tr><th className="p-4">TIPO/SUB</th><th className="p-4">INV</th><th className="p-4">SERIE</th><th className="p-4">MARCA</th><th className="p-4">MODELO</th><th className="p-4">ESTADO</th><th className="p-4">SITUACIÓN</th><th className="p-4 w-10"></th></tr></thead>
            {/* ✅ TBODY CORREGIDO: MÁSCARA VISUAL PARA CÓDIGOS FANTASMA */}
            <tbody className="divide-y divide-slate-100">
                {lista.map(i => {
                    const inv = i.inventario ? String(i.inventario).toUpperCase().trim() : '';
                    const ser = i.serie ? String(i.serie).toUpperCase().trim() : '';

                    const esFantasmaInv = inv.startsWith('NO-INV') || inv.startsWith('GEN-') || inv.startsWith('S/I');
                    const mostrarInv = inv.length > 0 && !esFantasmaInv;

                    const esFantasmaSerie = ser.startsWith('NO-SERIE') || ser.startsWith('S/S') || ser === 'S/N';
                    const mostrarSerie = ser.length > 0 && !esFantasmaSerie;

                    return (
                        <tr key={i.id} className="border-b hover:bg-slate-50 transition-colors">
                            <td className="p-4 flex items-center gap-3">
                                <div className="p-2 bg-gray-50 rounded-lg border border-gray-100">{getIconoActivo(i.tipo)}</div>
                                <div className="flex flex-col">
                                    <span className="font-bold text-slate-700">{i.tipo}</span>
                                    <div className="text-[10px] text-gray-500">
                                        {i.subTipo && <span>{i.subTipo} </span>}
                                        {i.capacidad && <span className="text-blue-600 font-bold">{i.capacidad}</span>}
                                    </div>
                                </div>
                            </td>
                            
                            <td className="p-4">
                                {mostrarInv ? (
                                    <span className="font-mono text-sm bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100 font-bold">{i.inventario}</span>
                                ) : (
                                    <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded border border-gray-200">N/A</span>
                                )}
                            </td>

                            <td className="p-4">
                                {mostrarSerie ? (
                                    <span className="font-mono text-sm font-bold text-slate-700">{i.serie}</span>
                                ) : (
                                    <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded border border-gray-200">N/A</span>
                                )}
                            </td>

                            <td className="p-4 text-sm">{i.marca}</td>
                            <td className="p-4 text-sm uppercase">{i.modelo || 'S/M'}</td>
                            <td className="p-4 text-sm">{i.estado}</td>
                            <td className="p-4">{getBadgeMovimiento(i.situacion || 'INGRESO')}</td>
                            <td className="p-4">
                                <button onClick={() => setLista(l => l.filter(x => x.id !== i.id))} className="p-2 hover:bg-red-50 rounded-full transition-colors group">
                                    <Trash2 size={16} className="text-gray-400 group-hover:text-red-500"/>
                                </button>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
            </table></div><div className="p-4 border-t bg-gray-50"><button onClick={solicitarGuardado} disabled={lista.length === 0 || loading} className="w-full bg-green-600 text-white px-6 py-3 rounded-xl font-bold shadow disabled:opacity-50">Guardar Todo</button></div></div></div>)}
            {subTab === 'acta' && (<div className="flex flex-col lg:flex-row gap-6 animate-in fade-in slide-in-from-right-2"><div className="w-full lg:w-1/3 bg-white p-8 rounded-2xl shadow-xl border border-blue-100 h-fit"><h3 className="font-bold text-slate-800 mb-6 flex gap-3 items-center text-lg border-b pb-4"><UploadCloud className="text-blue-600"/> Importar Acta Madre</h3><div className="space-y-5"><div><label className="text-xs font-bold text-gray-500 block mb-1">Número de Acta</label><input className="border p-3 rounded-lg w-full uppercase text-sm" value={newActaMadre.numero} onChange={e=>setNewActaMadre({...newActaMadre, numero:e.target.value})}/></div><div><label className="text-xs font-bold text-gray-500 block mb-1">Tipo</label><div className="border p-3 rounded-lg w-full text-sm bg-gray-100 text-gray-600 font-bold flex items-center gap-2 cursor-not-allowed border-gray-200"><ShieldAlert size={16} className="text-red-500"/> Destrucción</div></div><div><label className="text-xs font-bold text-gray-500 block mb-1">Archivo PDF</label><input type="file" accept=".pdf" className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" onChange={e=>setFileActaMadre(e.target.files?.[0]||null)}/></div><button onClick={handleSubirActaMadre} disabled={uploadingActa} className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold shadow flex justify-center gap-2">{uploadingActa ? <RefreshCw className="animate-spin" size={20}/> : <Save size={20}/>} <span>Guardar</span></button></div></div><div className="flex-1 bg-white p-6 rounded-2xl shadow-md border border-gray-200 flex flex-col h-[600px]"><h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2 border-b pb-2"><FileText/> Actas Madre Disponibles</h3><div className="flex-1 overflow-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-slate-500 sticky top-0"><tr><th className="p-3">Acta</th><th className="p-3">Estado</th><th className="p-3 text-center">Acciones</th></tr></thead><tbody>{actasMadre.map(a => {const esActiva = a.activa !== false; return (<tr key={a.id} className={`hover:bg-slate-50 border-b ${!esActiva ? 'bg-gray-100 opacity-60' : ''}`}><td className="p-3"><div className="font-bold text-slate-700 flex gap-2 items-center">{a.numero_acta} <button onClick={()=>handleRenombrar(a.id, a.numero_acta)}><Edit3 size={12} className="text-gray-400 hover:text-blue-500"/></button></div><div className="text-[10px] text-gray-400">{new Date(a.fecha_creacion||'').toLocaleDateString()}</div></td><td className="p-3"><span className={`px-2 py-1 rounded text-[10px] font-bold border ${esActiva ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>{esActiva ? 'ACTIVA' : 'ARCHIVADA'}</span></td><td className="p-3 text-center flex justify-center gap-2"><a href={getDownloadUrl(a.id)} target="_blank" className="text-blue-500 p-2"><Download size={16}/></a><button onClick={() => handleToggleEstado(a.id, esActiva)} className={`p-2 rounded ${esActiva ? 'text-amber-500' : 'text-green-600'}`}>{esActiva ? <Archive size={16}/> : <ArchiveRestore size={16}/>}</button></td></tr>);})}</tbody></table></div></div></div>)}
        </div>
    );
};

// 4. VISTA HISTORIAL (SOLO ACTAS CON EQUIPOS)
const VistaActas = () => {
    const [actas, setActas] = useState<Acta[]>([]);
    const [actaSel, setActaSel] = useState<Acta|null>(null);
    const [itemsDetalle, setItemsDetalle] = useState<ItemDetalle[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => { setLoading(true); getListaActas().then(res => { if(Array.isArray(res)) setActas(res.filter(a => (a.total_items || 0) > 0)); }).finally(() => setLoading(false)); }, []);
    const verItems = async (acta: Acta) => { setActaSel(acta); const data = await getItemsPorActa(acta.id); setItemsDetalle(Array.isArray(data) ? data : []); };

    return (
        <div className="flex gap-4 h-[700px] animate-in fade-in">
            <div className={`bg-white p-5 rounded-xl shadow border flex-1 overflow-auto transition-all ${actaSel ? 'w-1/2' : 'w-full'}`}><h3 className="font-bold text-gray-700 mb-4 flex gap-2"><FileText className="text-brand-primary"/> Historial de Actas</h3>{loading && (<div className="flex justify-center p-10"><RefreshCw className="animate-spin text-blue-500" size={32} /></div>)}{!loading && (<table className="w-full text-left text-sm"><thead className="bg-gray-50 uppercase text-gray-500"><tr><th className="p-3">Acta</th><th className="p-3 text-center">Cant. Equipos</th><th className="p-3 text-center">Acciones</th></tr></thead><tbody>{(actas || []).map(a=>(<tr key={a.id} className={`border-b hover:bg-slate-50 ${actaSel?.id===a.id?'bg-blue-50':''}`}><td className="p-3 font-bold text-gray-700">{a.numero_acta}</td><td className="p-3 text-center font-bold text-slate-500">{a.total_items || 0}</td><td className="p-3 text-center flex justify-center gap-2"><button onClick={() => handleDescargarPDF(a.id, `Acta_${a.numero_acta}`)} className="p-2 text-blue-500 hover:bg-blue-50 rounded" title="Descargar PDF"><Download size={18}/></button><button onClick={()=>verItems(a)} className="p-2 text-purple-500 hover:bg-purple-50 rounded" title="Ver Detalle"><Eye size={18}/></button></td></tr>))}</tbody></table>)}</div>
            {actaSel && (<div className="w-1/2 bg-white p-0 rounded-xl shadow border overflow-hidden animate-in slide-in-from-right flex flex-col"><div className="p-4 bg-slate-50 border-b flex justify-between items-center"><div><h4 className="font-bold text-gray-800 text-lg">{actaSel.numero_acta}</h4><span className="text-xs text-gray-500">Listado de equipos vinculados</span></div><button onClick={()=>setActaSel(null)} className="text-gray-400 hover:text-red-500 transition-colors"><X size={20}/></button></div><div className="flex-1 overflow-auto p-0"><table className="w-full text-left text-xs"><thead className="bg-gray-100 text-gray-600 uppercase font-bold sticky top-0"><tr><th className="p-3 w-1/4">Inventario</th><th className="p-3 w-1/4">Marca / Modelo</th><th className="p-3 w-1/4">Tipo / Detalle</th><th className="p-3 w-1/4 text-center">Estado</th></tr></thead><tbody className="divide-y divide-gray-100">{(itemsDetalle || []).map((i,k)=>(<tr key={k} className="hover:bg-blue-50/30 transition-colors"><td className="p-3"><div className="font-mono text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded w-fit">{i.codigo_inv}</div></td><td className="p-3"><div className="font-bold text-slate-700">{i.marca}</div><div className="text-slate-500 text-[10px] uppercase">{i.modelo}</div></td><td className="p-3"><div className="font-medium text-slate-700">{i.tipo_activo}</div></td><td className="p-3 text-center"><span className={`px-2 py-1 rounded-full text-[10px] font-bold border ${getClaseEstado(i.estado)}`}>{i.estado}</span></td></tr>))}</tbody></table>{(itemsDetalle || []).length === 0 && (<div className="p-10 text-center text-gray-400 italic">No hay ítems visualizables en este lote.</div>)}</div></div>)}
        </div>
    );
};

// MAIN (CON VALIDACIÓN DE SALIDA - PUNTO 1)
export default function InventarioPage() {
    const { hasPermission } = useAuth();
    const [tabActual, setTabActual] = useState<'consulta' | 'carga'>('consulta');
    
    // ✅ ESTADO PARA CONTROLAR SI HAY DATOS SIN GUARDAR
    const [unsavedData, setUnsavedData] = useState(false);

    // ✅ HOOK DE PREVENCIÓN (Navegador)
    usePrompt('⚠️ ADVERTENCIA\n\nTienes ítems en la lista de Carga Masiva sin guardar.\nSi sales, perderás estos datos.\n\n¿Estás seguro?', unsavedData);

    // ✅ CONTROL MANUAL DE CAMBIO DE PESTAÑA
    const handleTabChange = (newTab: 'consulta' | 'carga') => {
        if (unsavedData && tabActual === 'carga' && newTab !== 'carga') {
            const confirmLeave = window.confirm('⚠️ ADVERTENCIA\n\nTienes datos sin guardar en la Carga Masiva.\n¿Seguro que quieres cambiar de pestaña? Se perderán los datos.');
            if (!confirmLeave) return;
            setUnsavedData(false); // Resetear bandera si acepta salir
        }
        setTabActual(newTab);
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-10">
            <div className="-mt-6 -mx-6 md:-mt-8 md:-mx-8 relative z-0">
                <HeaderClasico title="Gestión de Inventario" icon={HardDrive}/> 
            </div>
            <div className="max-w-7xl mx-auto px-6 relative z-10 -mt-4 mb-6">
                <div className="bg-white px-6 pt-6 pb-0 shadow-lg border-x border-t border-gray-200 rounded-t-xl">
                    <div className="flex gap-8 overflow-x-auto">
                        <button onClick={() => handleTabChange('consulta')} className={`group flex items-center gap-2 pb-4 text-sm font-bold border-b-[4px] transition-all ${tabActual === 'consulta' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-500 hover:text-gray-800'}`}><Search size={18}/> Consulta</button>
                        {hasPermission('ver_inventario_carga') && (<button onClick={() => handleTabChange('carga')} className={`group flex items-center gap-2 pb-4 text-sm font-bold border-b-[4px] transition-all ${tabActual === 'carga' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-500 hover:text-gray-800'}`}><PlusCircle size={18}/> Carga Masiva {unsavedData && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}</button>)}
                    </div>
                </div>
            </div>
            <div className="max-w-7xl mx-auto px-6">
                {tabActual === 'consulta' && <VistaConsulta />}
                {/* ✅ PASAMOS LA FUNCIÓN NOTIFICADORA AL COMPONENTE HIJO */}
                {tabActual === 'carga' && hasPermission('ver_inventario_carga') && <VistaCarga notifyChange={setUnsavedData} />} 
            </div>
        </div>
    );
};
