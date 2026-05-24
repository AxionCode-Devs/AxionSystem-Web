import React, { useState, useEffect } from 'react';
import { Save, Printer, Lock, Plug, AppWindow, RefreshCw, CheckCircle, Briefcase, Wrench, Hash, AlertTriangle, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import FichaTecnicaImpresion, { type DatosFicha } from '../components/Ficha';

// ✅ IMPORTAMOS EL HOOK DE BLOQUEO (UX)
import { usePrompt } from '../hooks/usePrompt';

// UI Helpers
import toast from 'react-hot-toast';
import { useConfirm } from '../context/ConfirmContext';
import { HeaderClasico } from '../components/Headers';

// ✅ IMPORTAMOS FUNCIONES DE LA API
import { getUltimoCorrelativo, createFicha, getTecnicos, API_URL } from '../services/api';

interface TecnicoOption {
    id: string;
    nombre: string;
}

export default function ActivosPage() {
    const { user } = useAuth();
    const { confirm } = useConfirm(); 
    const usuarioNombre = user?.nombre || "Usuario Invitado";
    
    // --- ESTADOS ---
    const [loading, setLoading] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [isDirty, setIsDirty] = useState(false);
    const [listaTecnicos, setListaTecnicos] = useState<TecnicoOption[]>([]);

    // --- FORMULARIO ---
    const [ficha, setFicha] = useState<DatosFicha>({
        correlativo: 'Cargando...', 
        nombre: '',
        edificio: '',
        telefono: '',
        usuarioRed: '',
        password: '',
        ip: '',
        host: '',
        falla: '',
        comentario: '',
        apps: '',
        windows: '',
        fuente: 'NO', 
        tecnico_id: '', 
        fecha: new Date().toLocaleDateString('es-ES')
    });

    // 🛡️ 1. BLOQUEO DE NAVEGACIÓN INTERNA
    usePrompt(
        "⚠️ Tienes datos sin guardar.\n\n¿Seguro que quieres salir de esta pantalla? Perderás los cambios.",
        isDirty && !isSaved
    );

    // 🛡️ 2. BLOQUEO DE NAVEGADOR (CERRAR PESTAÑA)
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isDirty && !isSaved) {
                e.preventDefault();
                e.returnValue = '';
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isDirty, isSaved]);

    // 🛡️ 3. LIMPIEZA DE NOTIFICACIONES AL SALIR
    useEffect(() => {
        return () => {
            toast.dismiss();
        };
    }, []);

    // 🛡️ 4. CARGA INICIAL (Token y Datos)
    useEffect(() => {
        let montado = true;
        const cargarDatos = async () => {
            try {
                // A. CARGA DE TÉCNICOS MOCK
                const tecnicos = await getTecnicos();
                if (montado) {
                    const listMapped = tecnicos
                        .filter(t => t.activo)
                        .map(t => ({ id: String(t.id), nombre: t.nombre }));
                    setListaTecnicos(listMapped);
                }

                // B. CARGA DE CORRELATIVO
                const dataCorr = await getUltimoCorrelativo();
                if (montado && dataCorr.correlativo) {
                    setFicha(prev => ({ ...prev, correlativo: dataCorr.correlativo }));
                }

            } catch (error) {
                console.error(error);
                if (montado) toast.error("Error conectando al servidor.");
            }
        };
        cargarDatos();
        return () => { montado = false; };
    }, []); 

    // --- HANDLERS ---
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFicha(prev => ({ ...prev, [name]: value }));
        if (!isSaved) setIsDirty(true);
    };

    const handleFuenteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFicha(prev => ({ ...prev, fuente: e.target.checked ? 'SI' : 'NO' }));
        setIsDirty(true);
    };

    // --- VALIDACIONES OBLIGATORIAS (Sin IP estricta) ---
    const validarFormulario = (): boolean => {
        if (!ficha.nombre.trim()) { toast.error("⚠️ El Nombre del Solicitante es obligatorio"); return false; }
        if (!ficha.usuarioRed.trim()) { toast.error("⚠️ El Usuario de Red es obligatorio"); return false; }
        if (!ficha.ip.trim()) { toast.error("⚠️ La Dirección IP es obligatoria"); return false; }
        if (!ficha.tecnico_id) { toast.error("⚠️ Debes asignar un Técnico"); return false; }
        if (!ficha.falla.trim()) { toast.error("⚠️ Debes describir la Falla Reportada"); return false; }
        return true;
    };

    // --- GUARDAR FICHA ---
    const guardarFicha = async () => {
        if (!validarFormulario()) return;
        
        const esSeguro = await confirm({
            title: 'Guardar Ficha',
            message: `¿Estás seguro de guardar la ficha?`
        });
        if (!esSeguro) return;

        setLoading(true);
        try {
            // Preparamos el payload
            // NOTA: Aunque mandamos el correlativo, el backend debería confirmar el final.
            const payloadBD = {
                correlativo: ficha.correlativo, 
                nombre_solicitante: ficha.nombre.trim().toUpperCase(),
                edificio: ficha.edificio.trim().toUpperCase(),
                telefono: ficha.telefono.trim(),
                usuario_red: ficha.usuarioRed.trim(),
                ip: ficha.ip.trim(), // Se envía tal cual, sin validación estricta
                host: ficha.host.toUpperCase().trim(),
                windows: ficha.windows.trim(),
                fuente: ficha.fuente,
                falla: ficha.falla.trim(),
                comentario: ficha.comentario.trim(),
                apps: ficha.apps.trim(),
                tecnico_id: ficha.tecnico_id
            };

            const data = await createFicha(payloadBD);

            // Actualizamos UI con éxito
            setFicha(prev => ({ ...prev, correlativo: data.correlativo })); // Actualizamos con el real del server
            
            toast.success(`✅ Ficha #${data.correlativo} registrada.`);
            setIsSaved(true); 
            setIsDirty(false); // Reset de estado sucio

        } catch (error: any) {
            toast.error(`❌ Error: ${error.message || 'No se pudo guardar'}`);
        } finally {
            setLoading(false);
        }
    };

    const handleImprimir = () => {
        if (isDirty && !isSaved) toast("⚠️ Imprimiendo borrador no guardado.", { icon: '🖨️' });
        window.print();
    };

    const generarNuevo = async (preguntar = true) => {
        if (isDirty && !isSaved && preguntar) {
            const perderDatos = await confirm({
                title: '¿Limpiar Formulario?',
                message: 'Perderás los datos no guardados.'
            });
            if (!perderDatos) return;
        }

        setIsSaved(false);
        setIsDirty(false);
        
        setFicha({
            correlativo: '...',
            nombre: '',
            edificio: '',
            telefono: '',
            usuarioRed: '',
            password: '',
            ip: '',
            host: '',
            falla: '',
            comentario: '',
            apps: '',
            windows: '',
            fuente: 'NO', 
            tecnico_id: '', 
            fecha: new Date().toLocaleDateString('es-ES')
        });
        
        try {
            const data = await getUltimoCorrelativo();
            setFicha(prev => ({ ...prev, correlativo: data.correlativo }));
        } catch (e) { console.error(e); }

        if(preguntar) toast('Formulario listo', { icon: '✨' });
    };

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-slate-800 pb-20">
            
            <div className="-mt-6 -mx-6 md:-mt-8 md:-mx-8 mb-8">
                <HeaderClasico title="Ficha Técnica" icon={Wrench}>
                    <div className="bg-white text-brand-primary px-4 py-2 rounded-lg shadow-sm flex items-center gap-3">
                        <div className="flex items-center gap-1 opacity-60">
                            <Hash size={16} strokeWidth={2.5} />
                            <span className="text-xs font-bold uppercase tracking-wider">Correlativo</span>
                        </div>
                        <div className="w-px h-4 bg-gray-300"></div>
                        <span className="text-xl font-black tracking-tight leading-none">{ficha.correlativo}</span>
                    </div>
                </HeaderClasico>
            </div>

            <main className="max-w-6xl mx-auto px-2 md:px-0 print:p-0 print:w-full">
                
                {/* BARRA SUPERIOR */}
                <div className="flex justify-between items-center mb-6 print:hidden">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800">Nueva Ficha de Soporte</h2>
                        <div className="flex items-center gap-2 text-slate-500 text-sm">
                            Responsable: <span className="font-semibold text-slate-700">{usuarioNombre}</span>
                            {isDirty && !isSaved && <span className="text-amber-500 font-bold text-xs bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1 animate-pulse"><AlertTriangle size={10}/> Cambios sin guardar</span>}
                        </div>
                    </div>
                    <div className="flex gap-3">
                        <button 
                            onClick={() => generarNuevo(true)} 
                            className="flex items-center gap-2 bg-white text-slate-600 border border-gray-300 px-4 py-2.5 rounded-lg font-medium hover:bg-gray-50 hover:text-brand-primary transition-all shadow-sm active:scale-95"
                        >
                            <RefreshCw size={18} />
                            <span className="hidden sm:inline">Limpiar</span>
                        </button>
                    </div>
                </div>

                {/* FORMULARIO */}
                <div className={`bg-white rounded-xl shadow-md border overflow-hidden print:hidden transition-all duration-300 ${isDirty && !isSaved ? 'border-amber-300 ring-1 ring-amber-100' : 'border-gray-200'}`}>
                    <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                        
                        {/* 1. USUARIO */}
                        <div className="space-y-4 lg:col-span-1">
                            <h3 className="text-xs font-bold text-brand-primary uppercase tracking-wider mb-2 border-b border-cyan-100 pb-1">1. Usuario</h3>
                            
                            {/* NOMBRE (Obligatorio *) */}
                            <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Nombre *</label><input name="nombre" value={ficha.nombre} onChange={handleChange} maxLength={100} autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all text-sm uppercase" placeholder="Nombre..." disabled={isSaved} /></div>
                            
                            {/* EDIFICIO (Opcional) */}
                            <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Edificio / Agencia</label><input name="edificio" value={ficha.edificio} onChange={handleChange} maxLength={100} autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all text-sm uppercase" placeholder="EDIFICIO/AGENCIA" disabled={isSaved} /></div>
                            
                            {/* TELÉFONO (Opcional) */}
                            <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Teléfono / Extensión</label><input name="telefono" value={ficha.telefono} onChange={handleChange} maxLength={30} autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all text-sm" placeholder="####-####" disabled={isSaved} /></div>
                        </div>

                        {/* 2. EQUIPO */}
                        <div className="space-y-4 lg:col-span-1">
                            <h3 className="text-xs font-bold text-brand-primary uppercase tracking-wider mb-2 border-b border-cyan-100 pb-1">2. Equipo</h3>
                            <div className="grid grid-cols-2 gap-3">
                                {/* USUARIO RED (Obligatorio *) */}
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Usuario Red *</label><input name="usuarioRed" value={ficha.usuarioRed} onChange={handleChange} maxLength={30} autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all text-sm" disabled={isSaved} /></div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 flex items-center gap-1"><Lock size={12}/> Pass (Auto)</label>
                                    <input name="password" value={ficha.password} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-sm bg-gray-100 text-gray-500 cursor-not-allowed" placeholder="Bloqueado" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {/* IP (Sin Validación Estricta) */}
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 flex items-center gap-1"><Globe size={12}/> IP *</label>
                                    <input name="ip" value={ficha.ip} onChange={handleChange} maxLength={20} autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all text-sm font-mono" placeholder="X.X.X.X" disabled={isSaved} />
                                </div>
                                
                                {/* HOST (Opcional) */}
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Host</label><input name="host" value={ficha.host} onChange={handleChange} maxLength={30} autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all text-sm font-mono uppercase" placeholder="PC-001" disabled={isSaved} /></div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {/* WINDOWS (Opcional) */}
                                <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Windows</label><input name="windows" value={ficha.windows} onChange={handleChange} maxLength={50} autoComplete="off" className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none transition-all text-sm" placeholder="Win 10/11" disabled={isSaved} /></div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 flex items-center gap-1"><Plug size={12}/> Fuente</label>
                                    <label className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-sm cursor-pointer hover:bg-gray-50">
                                        <input type="checkbox" checked={ficha.fuente === 'SI'} onChange={handleFuenteChange} className="accent-green-600" disabled={isSaved} />
                                        <span className="text-xs font-bold">{ficha.fuente === 'SI' ? 'Sí' : 'No'}</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        {/* 3. DIAGNÓSTICO */}
                        <div className="space-y-4 lg:col-span-1">
                            <h3 className="text-xs font-bold text-brand-primary uppercase tracking-wider mb-2 border-b border-cyan-100 pb-1">3. Diagnóstico</h3>
                            
                            {/* COMBOBOX TÉCNICO (Obligatorio *) */}
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 flex items-center gap-1">
                                    <Briefcase size={12}/> Técnico que recibe *
                                </label>
                                <div className="relative">
                                    <select
                                        name="tecnico_id"
                                        value={ficha.tecnico_id || ""}
                                        onChange={handleChange}
                                        disabled={isSaved}
                                        className={`w-full px-3 py-2 bg-yellow-50/50 border rounded-sm focus:ring-1 focus:ring-brand-primary outline-none transition-all text-sm appearance-none cursor-pointer font-medium text-gray-700 ${!ficha.tecnico_id && isDirty ? 'border-red-300 animate-pulse' : 'border-gray-300'}`}
                                    >
                                        <option value="">-- Seleccionar Técnico --</option>
                                        {listaTecnicos.map((tecnico) => (
                                            <option key={tecnico.id} value={tecnico.id}>
                                                {tecnico.nombre}
                                            </option>
                                        ))}
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                                        <svg className="fill-current h-4 w-4" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                    </div>
                                </div>
                            </div>

                            {/* FALLA (Obligatorio *) */}
                            <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Falla Reportada *</label><textarea name="falla" value={ficha.falla} onChange={handleChange} rows={3} maxLength={600} className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary bg-red-50/30 outline-none resize-none transition-all text-sm" disabled={isSaved}></textarea></div>
                            
                            {/* COMENTARIOS Y APPS (Opcionales) */}
                            <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1">Comentarios</label><textarea name="comentario" value={ficha.comentario} onChange={handleChange} rows={2} maxLength={600} className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none resize-none transition-all text-sm" disabled={isSaved}></textarea></div>
                            <div><label className="block text-xs font-bold text-gray-500 mb-1.5 ml-1 flex items-center gap-1"><AppWindow size={12}/> Software / Apps</label><textarea name="apps" value={ficha.apps} onChange={handleChange} rows={2} maxLength={250} className="w-full px-3 py-2 border border-gray-300 rounded-sm focus:ring-1 focus:ring-brand-primary focus:border-brand-primary outline-none resize-none bg-blue-50/30 transition-all text-sm"  disabled={isSaved}></textarea></div>
                        </div>
                    </div>

                    <div className="px-8 py-5 bg-gray-50 border-t border-gray-100 flex justify-end gap-4">
                        <button onClick={handleImprimir} className="flex items-center gap-2 bg-white text-slate-700 border border-gray-300 px-6 py-2.5 rounded-lg font-bold hover:bg-gray-50 transition-all shadow-sm"><Printer size={18} /> Imprimir</button>
                        
                        {!isSaved ? (
                            <button onClick={guardarFicha} disabled={loading} className="flex items-center gap-2 bg-brand-primary text-white px-8 py-2.5 rounded-lg font-bold shadow-md shadow-slate-200 hover:bg-brand-dark hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                                {loading ? <RefreshCw size={18} className="animate-spin"/> : <Save size={18} />} 
                                {loading ? 'Guardando...' : 'Guardar Ficha'}
                            </button>
                        ) : (
                            <div className="flex items-center gap-2 bg-green-100 text-green-800 border border-green-200 px-6 py-2.5 rounded-lg font-bold animate-in fade-in slide-in-from-bottom-2">
                                <CheckCircle size={18} />
                                <span>Guardado - Ficha #{ficha.correlativo}</span>
                            </div>
                        )}
                    </div>
                </div>

                <div className="hidden print:block w-full">
                    <FichaTecnicaImpresion datos={ficha} />
                </div>
            </main>
        </div>
    );
}
