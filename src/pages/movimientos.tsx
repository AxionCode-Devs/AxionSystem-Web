import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Printer, Database, Monitor, Mouse, X, Users, UserCheck, RefreshCw, Box, Truck, Trash2, Lock, UserPlus, AlertCircle, ArrowLeftRight } from 'lucide-react';
import { type ActivoFijo, PLANTILLAS_OBSERVACIONES } from '../data/constantes';
import TablaImpresion from '../components/TablaImpresion';
import FormularioMovimiento from '../components/FormularioMovimiento';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { useConfirm } from '../context/ConfirmContext';
import { crearMovimiento, getTecnicos, getMarcas, getTipos, getModelos } from '../services/api';
import type { Tecnico, Marca, TipoActivo } from '../services/api';
import { HeaderClasico } from '../components/Headers';

// Hook personalizado para evitar salir sin guardar
import { usePrompt } from '../hooks/usePrompt'; 

export default function Movimientos() {
    const { user } = useAuth();
    const { confirm } = useConfirm();
    
    // 1. TÉCNICO LLEVA: Es el usuario logueado (quien hace el registro)
    const USUARIO_SESION = user?.nombre || "Usuario Desconocido";

    // --- ESTADOS ---
    const [nombreAutoriza, setNombreAutoriza] = useState(''); 
    const [nombreGerente, setNombreGerente] = useState('');
    
    // Estados para entrega
    const [tecnicoEntregaId, setTecnicoEntregaId] = useState<string>(''); // Para ID (Select)
    const [personaEntregaManual, setPersonaEntregaManual] = useState(''); // ✅ Para Nombre Manual (Reingreso)

    const [correlativoRegistrado, setCorrelativoRegistrado] = useState<number | null>(null);

    const [catalogos, setCatalogos] = useState<{tecnicos: Tecnico[], marcas: Marca[], tipos: TipoActivo[]}>({
        tecnicos: [], marcas: [], tipos: []
    });

    useEffect(() => {
        const cargarDatos = async () => {
            try {
                const [t, m, tip] = await Promise.all([getTecnicos(), getMarcas(), getTipos()]);
                setCatalogos({ tecnicos: t, marcas: m, tipos: tip });
            } catch (error) {
                toast.error("Error cargando catálogos");
            }
        };
        cargarDatos();
    }, []);

    const [listaActivos, setListaActivos] = useState<ActivoFijo[]>([]);
    const [idsBackend, setIdsBackend] = useState<any[]>([]); 
    const [modalAbierto, setModalAbierto] = useState(false);
    
    // Tipo de movimiento
    const [tipoMovimiento, setTipoMovimiento] = useState<'DESCARGO' | 'TRASLADO' | 'INGRESO_AF' | 'PRESTAMO' | 'REINGRESO' | string>('TRASLADO');
    const [cargandoActivos, setCargandoActivos] = useState(false);

    const [form, setForm] = useState<Partial<ActivoFijo>>({ 
        clasificacion: undefined, estado: 'Nuevo', tecnico: USUARIO_SESION 
    });
    
    const [sinInventario, setSinInventario] = useState(false);
    const [sinSerie, setSinSerie] = useState(false);
    const [mensajeBusqueda, setMensajeBusqueda] = useState<any>(null);

    const [globalObservaciones, setGlobalObservaciones] = useState('');
    const [tituloFirmaIzq, setTituloFirmaIzq] = useState('DEPARTAMENTO DE SOPORTE TÉCNICO');
    const [tituloFirmaDer, setTituloFirmaDer] = useState('GERENCIA / ÁREA RECEPTORA');

    // Lógica de Modos
    const hayItems = listaActivos.length > 0;
    const esModoDesecho = hayItems && listaActivos[0].clasificacion === 'Desecho';
    const esModoActivoFijo = hayItems && listaActivos[0].clasificacion !== 'Desecho';
    const esReingreso = tipoMovimiento === 'REINGRESO';
    
    // Estado de bloqueo
    const tipoMovimientoBloqueado = hayItems || !!correlativoRegistrado;

    // Lógica de Firmas (Swap para Reingreso)
    const firmasCalculadas = useMemo(() => {
        if (esReingreso) {
            return { izq: tituloFirmaDer, der: tituloFirmaIzq };
        }
        return { izq: tituloFirmaIzq, der: tituloFirmaDer };
    }, [esReingreso, tituloFirmaIzq, tituloFirmaDer]);

    // ========================================================================
    // 🛡️ BLINDAJE CON HOOK PERSONALIZADO
    // ========================================================================
    const hayCambiosSinGuardar = (listaActivos.length > 0 || !!form.clasificacion) && !correlativoRegistrado;

    usePrompt(
        '⚠️ ADVERTENCIA DE SALIDA\n\nTienes un movimiento en curso sin guardar.\nSi sales ahora, perderás todos los datos ingresados.\n\n¿Estás seguro de que quieres abandonar esta página?',
        hayCambiosSinGuardar
    );

    const iniciarRegistro = (clasificacion: string) => {
        setSinInventario(false); setSinSerie(false);
        
        let estadoInicial = 'Nuevo';
        if (clasificacion === 'Desecho') estadoInicial = 'Malo';
        else if (esReingreso) estadoInicial = 'Reciclado';

        if (clasificacion === 'Desecho') setTipoMovimiento('DESCARGO');

        setForm({ 
            id: undefined, 
            clasificacion: clasificacion as any, 
            estado: estadoInicial as any, 
            tipo: '', marca: '', modelo: '', serie: '', inventario: '', 
            tecnico: USUARIO_SESION,
            cantidad: 1 
        });

        setModalAbierto(false); setMensajeBusqueda(null);
        setTimeout(() => document.getElementById('formulario-activo')?.scrollIntoView({ behavior: 'smooth' }), 100);
    };

    const handleClickAgregarItem = () => {
        setCorrelativoRegistrado(null);
        if (esModoDesecho) { iniciarRegistro('Desecho'); return; }
        setModalAbierto(true);
    };

    const cargarParaEditar = (activo: ActivoFijo) => {
        if (correlativoRegistrado) return;
        setSinInventario(activo.inventario === 'S/I');
        setSinSerie(activo.serie === 'S/S');
        setForm(activo);
        document.getElementById('formulario-activo')?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleBusquedaInventario = (codigo: string) => { setForm(prev => ({ ...prev, inventario: codigo.toUpperCase() })); };
    const handlePlantillaGlobal = (e: React.ChangeEvent<HTMLSelectElement>) => { if(e.target.value) setGlobalObservaciones(e.target.value); };

    // ========================================================================
    // 🛡️ GUARDAR ÍTEM EN LISTA
    // ========================================================================
    const guardarItemEnLista = async () => {
    const inventarioLimpio = form.inventario ? form.inventario.toUpperCase().replace(/\s+/g, '') : '';
    const serieLimpia = form.serie ? form.serie.toUpperCase().replace(/\s+/g, '') : '';
    const marcaLimpia = form.marca ? form.marca.trim().toUpperCase() : '';

    const formLimpio = { ...form, inventario: inventarioLimpio, serie: serieLimpia, marca: marcaLimpia };

    const itemEsDesecho = (form.clasificacion as string) === 'Desecho';
    const esDisco = form.tipo === 'Discos';

    if (!formLimpio.tipo) return toast.error("Selecciona el Tipo de Equipo.");
    
    if (!itemEsDesecho) {
        if (form.clasificacion === 'Computadora' && (!marcaLimpia || !form.modelo)) return toast.error("Para PC, Marca y Modelo son obligatorios.");
        if (form.clasificacion === 'Periférico' && !marcaLimpia) return toast.error("La Marca es obligatoria.");
        
        if (!sinInventario && (!inventarioLimpio || inventarioLimpio.length < 2)) return toast.error("El Código de Inventario es obligatorio y debe ser válido.");
        if (!sinSerie && (!serieLimpia || serieLimpia.length < 2)) return toast.error("El Número de Serie es obligatorio.");
    }

    if (esDisco) {
         if (!serieLimpia || serieLimpia === 'S/S' || serieLimpia.length < 2) return toast.error("⛔ SEGURIDAD: Para Discos, la Serie es OBLIGATORIA.");
    }

    // Validación de duplicados visuales (si no estamos editando uno ya existente en lista)
    if (!form.id || !listaActivos.some(a => a.id === form.id)) { 
        const duplicado = listaActivos.find(item => {
            const mismoInv = (inventarioLimpio.length > 2 && item.inventario !== 'S/I' && item.inventario === inventarioLimpio);
            const mismaSerie = (serieLimpia.length > 2 && item.serie !== 'S/S' && item.serie === serieLimpia);
            return mismoInv || mismaSerie;
        });

        if (duplicado) {
            toast.error(`⛔ DUPLICADO DETECTADO:\nEl activo (Inv: ${duplicado.inventario} / Serie: ${duplicado.serie}) YA está en la lista.`, { duration: 6000, icon: '🛑' });
            return; 
        }
    }

    const nombreMarca = catalogos.marcas.find(m => m.id === form.marca)?.nombre || form.marca;
    let nombreModelo = form.modelo; 
    
    if (form.marca && form.modelo) {
        try {
            const modelosDeMarca = await getModelos(form.marca);
            const modeloEncontrado = modelosDeMarca.find(m => m.id.toString() === form.modelo?.toString());
            if (modeloEncontrado) { nombreModelo = modeloEncontrado.nombre; }
        } catch (e) { console.error("Error buscando modelo:", e); }
    }

    const marcaFinal = nombreMarca || (itemEsDesecho ? 'GENÉRICO' : '');
    const modeloFinal = nombreModelo || (itemEsDesecho ? 'VARIOS' : '-');

    const itemVisual = { 
        ...form, 
        // Si no tiene ID o es nuevo en la lista, generamos ID temporal
        id: form.id || (Date.now().toString() + Math.random().toString(36).substring(2)),
        marca: marcaFinal,
        modelo: modeloFinal, 
        tecnico: USUARIO_SESION,
        inventario: sinInventario ? 'S/I' : inventarioLimpio, 
        serie: sinSerie ? 'S/S' : serieLimpia,
        cantidad: form.cantidad || 1
    } as ActivoFijo;

    setListaActivos(prev => {
        // 1. Verificamos si este ID ya existe en la lista actual VISUALMENTE
        const existeEnLista = form.id && prev.some(item => item.id === form.id);

        // 2. Si existe, lo actualizamos (Edición)
        if (existeEnLista) {
            return prev.map(item => (item.id === form.id ? itemVisual : item));
        }

        // 3. Si no existe en la lista (aunque venga de la BD), lo agregamos como nuevo
        return [...prev, itemVisual];
    });
    
    const clasifActual = form.clasificacion;
    
    // --- ESTA PARTE ES CRÍTICA PARA SOLUCIONAR EL BUG ---
    setForm({ 
        id: undefined, // <--- ✅ ESTO BORRA EL ID "PEGADO" DEL HP PRODESK
        clasificacion: clasifActual, 
        estado: (itemEsDesecho ? 'Malo' : (esReingreso ? 'Reciclado' : 'Nuevo')) as any, 
        tecnico: USUARIO_SESION, 
        cantidad: 1 
    });
    
    setSinInventario(false); 
    setSinSerie(false);
    
    // Mostramos mensaje diferente según si fue edición o agregado
    const esEdicionReal = form.id && listaActivos.some(a => a.id === form.id);
    toast.success(esEdicionReal ? "Ítem actualizado" : "Ítem agregado", { icon: '📝' });
};

    const eliminarDeLista = async (id: string) => {
        if (correlativoRegistrado) return;
        if(await confirm({ title: 'Eliminar', message: '¿Quitar ítem de la lista?' })) {
            setListaActivos(prev => prev.filter(a => a.id !== id));
        }
    };

    // ========================================================================
    // 💾 GUARDAR MOVIMIENTO
    // ========================================================================
    const guardarMovimientoCompleto = async (e?: React.MouseEvent) => {
        if (e) e.preventDefault();
        
        if (listaActivos.length === 0) return toast.error("La lista está vacía");
        
        // Validación dinámica según tipo
        if (esReingreso) {
            if (!personaEntregaManual.trim()) return toast.error("⚠️ Falta el nombre de la Persona que Entrega.");
        } else {
            if (!tecnicoEntregaId) return toast.error("⚠️ Debes seleccionar quién ENTREGA (Zona Verde).");
        }

        if (!user || !user.tecnico_id) return toast.error("Error crítico: Sesión inválida. Recarga la página.");
        if (esModoDesecho && !nombreGerente.trim()) return toast.error("⚠️ Falta el nombre del GERENTE DE ÁREA.");

        if (!await confirm({ title: 'Confirmar', message: `¿Procesar ${tipoMovimiento}?` })) return;

        setCargandoActivos(true);
        try {
            let observacionesFinales = globalObservaciones;
            if (esModoDesecho && nombreGerente) {
                observacionesFinales += ` | [Gerente Área: ${nombreGerente.toUpperCase()}]`;
            }

            // ✅ CORRECCIÓN AQUÍ: Usamos string vacío '' en lugar de null para satisfacer a TypeScript.
            // El backend convertirá este '' a NULL automáticamente.
            const entregaIdFinal = esReingreso ? '' : tecnicoEntregaId;
            const autorizadoFinal = esReingreso ? personaEntregaManual : nombreAutoriza;

            const movimientoData = {
                tipo_movimiento: tipoMovimiento,
                tecnico_entrega_id: entregaIdFinal, 
                tecnico_recibe_id: null, 
                observaciones: observacionesFinales, 
                items: listaActivos,
                autorizado: autorizadoFinal, 
                registrado_por_id: user.tecnico_id 
            };

            // @ts-ignore  <-- Si el error persiste, esto lo forzará, pero con el cambio a '' debería bastar.
            const respuesta = await crearMovimiento(movimientoData);
            
            setCorrelativoRegistrado(respuesta.id);
            toast.success(`✅ Movimiento #${respuesta.id} guardado.`);
            
        } catch (error: any) {
             console.error("Error completo:", error);
             let mensajeError = "Error desconocido al guardar.";
             if (error.response && error.response.data && error.response.data.message) {
                 mensajeError = error.response.data.message;
             } else if (error.message) {
                 mensajeError = error.message;
             }
             toast.error(`❌ ${mensajeError}`, { duration: 6000 });
        } finally {
            setCargandoActivos(false);
        }
    };

    const handleNuevoRegistro = async () => {
        if (hayCambiosSinGuardar) {
            const seguro = await confirm({
                title: '¿Abandonar cambios?',
                message: 'Tienes un movimiento en proceso sin guardar.',
            });
            if (!seguro) return;
        }

        setListaActivos([]);
        setIdsBackend([]);
        setGlobalObservaciones('');
        setNombreAutoriza('');
        setNombreGerente(''); 
        setTecnicoEntregaId('');
        setPersonaEntregaManual(''); // Reset manual
        setCorrelativoRegistrado(null);
        setForm({ clasificacion: undefined, estado: 'Nuevo', tecnico: USUARIO_SESION });
        toast('Listo para nuevo registro', { icon: '✨' });
    };

    // ✅ NOMBRE CALCULADO PARA IMPRESIÓN / VISTA
    const nombreTecnicoEntrega = useMemo(() => {
        if (esReingreso) {
            return personaEntregaManual || "---"; // Usamos el texto manual
        }
        if (!tecnicoEntregaId) return "---";
        const encontrado = catalogos.tecnicos.find(t => String(t.id) === String(tecnicoEntregaId));
        return encontrado ? encontrado.nombre : "---";
    }, [tecnicoEntregaId, catalogos.tecnicos, esReingreso, personaEntregaManual]);

    const handleImprimir = () => {
        setTimeout(() => window.print(), 100);
    };

    return (
        <div className="min-h-screen bg-gray-50 text-slate-800 font-sans pb-10">
             
            <div className="-mt-6 -mx-6 md:-mt-8 md:-mx-8 mb-8 relative z-0">
                <HeaderClasico title="Control de Movimientos" icon={Truck}/>
            </div>

            <main className="max-w-[1920px] mx-auto px-2 md:px-0 print:p-0 print:m-0 print:w-full">
                
                <div className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4 print:hidden">
                    <div className="flex gap-3 items-center">
                        <button onClick={handleNuevoRegistro} className="flex gap-2 bg-white text-slate-700 border border-gray-300 px-4 py-2.5 rounded-lg font-bold hover:bg-gray-50 hover:text-[#133848] transition-all shadow-sm">
                            <RefreshCw size={18} /><span>Nuevo Registro</span>
                        </button>

                        {!correlativoRegistrado && (
                            <>
                                <div className="w-px h-10 bg-gray-300 mx-2"></div>
                                <button onClick={handleClickAgregarItem} className="flex gap-2 bg-slate-800 text-white px-5 py-2.5 rounded-lg shadow hover:bg-slate-900 font-bold">
                                    <Plus size={18} /><span>Agregar Ítem</span>
                                </button>
                            </>
                        )}
                        
                        {listaActivos.length > 0 && (
                            <>
                                {!correlativoRegistrado ? (
                                    /* CASO 1: AÚN NO SE HA GUARDADO (Solo botón Guardar) */
                                    <button onClick={guardarMovimientoCompleto} disabled={cargandoActivos} className="flex gap-2 bg-green-600 text-white px-5 py-2.5 rounded-lg shadow hover:bg-green-700 disabled:opacity-50 font-bold">
                                        <Database size={18} /><span>{cargandoActivos ? 'Guardando...' : 'Guardar Todo'}</span>
                                    </button>
                                ) : (
                                    /* CASO 2: YA SE GUARDÓ (Mensaje de éxito + Botón Imprimir) */
                                    <>
                                        <div className="flex items-center gap-2 bg-blue-100 text-blue-800 px-4 py-2 rounded border border-blue-200">
                                            <span className="font-bold text-lg">#{correlativoRegistrado}</span><span className="text-xs">Guardado</span>
                                        </div>
                                        
                                        <button onClick={handleImprimir} className="flex gap-2 bg-white border text-gray-700 px-5 py-2.5 rounded-lg shadow hover:bg-gray-50 font-bold animate-in fade-in">
                                            <Printer size={18} /><span>Imprimir</span>
                                        </button>
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    <div className={`flex flex-col md:flex-row gap-4 items-center bg-white px-5 py-3 rounded-xl border border-gray-200 shadow-sm ${correlativoRegistrado ? 'opacity-50 pointer-events-none' : ''}`}>
                        {esModoDesecho ? (
                            <label className="flex items-center gap-2 px-3 py-1 bg-red-50 border border-red-100 rounded cursor-default">
                                <div className="w-3 h-3 bg-[#133848] rounded-full"></div>
                                <span className="text-sm font-bold text-[#133848]">DESECHO / BAJA</span>
                            </label>
                        ) : (
                            <div className="flex flex-wrap gap-4 items-center">
                                {['TRASLADO', 'REINGRESO', 'INGRESO_AF', 'PRESTAMO', 'DESCARGO'].map(tipo => (
                                    <label key={tipo} className={`flex items-center gap-2 cursor-pointer group select-none ${tipoMovimientoBloqueado && tipoMovimiento !== tipo ? 'opacity-40 cursor-not-allowed' : ''}`}>
                                        <input 
                                            type="radio" 
                                            name="tipoMovimiento"
                                            checked={tipoMovimiento === tipo} 
                                            onChange={() => setTipoMovimiento(tipo)} 
                                            className="w-4 h-4 text-[#133848] focus:ring-[#133848] border-gray-300 cursor-pointer" 
                                            disabled={tipoMovimientoBloqueado} 
                                        />
                                        <span className={`text-xs font-bold transition-colors uppercase ${tipoMovimiento === tipo ? 'text-[#133848]' : 'text-gray-500 group-hover:text-gray-700'}`}>
                                            {tipo === 'TRASLADO' ? 'Asign. a usuario' : tipo === 'REINGRESO' ? 'Reingreso' : tipo.replace('_', ' ')}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        )}
                        
                        {tipoMovimientoBloqueado && !correlativoRegistrado && !esModoDesecho && (
                            <div className="flex items-center gap-1 text-[10px] text-orange-500 bg-orange-50 px-2 py-1 rounded border border-orange-100 animate-in fade-in">
                                <Lock size={10} /><span>Bloqueado</span>
                            </div>
                        )}
                    </div>
                </div>

                {modalAbierto && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
                        <div className="bg-white p-8 rounded-2xl shadow-2xl relative w-full max-w-2xl animate-in zoom-in-95 duration-200">
                            <button onClick={() => setModalAbierto(false)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500"><X /></button>
                            <h2 className="text-2xl font-bold mb-8 text-center text-slate-800">Tipo de Activo a Procesar</h2>
                            
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <button onClick={() => iniciarRegistro('Computadora')} disabled={esModoDesecho} className={`group p-6 border-2 rounded-xl transition-all flex flex-col items-center gap-4 ${esModoDesecho ? 'opacity-40 cursor-not-allowed border-gray-100 bg-gray-50' : 'border-slate-100 hover:border-blue-500 hover:bg-blue-50'}`}>
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform ${esModoDesecho ? 'bg-gray-200 text-gray-400' : 'bg-blue-100 text-blue-600 group-hover:scale-110'}`}>
                                        {esModoDesecho ? <Lock size={32}/> : <Monitor size={32} strokeWidth={1.5} />}
                                    </div>
                                    <span className="font-bold text-slate-700">Computadora</span>
                                </button>

                                <button onClick={() => iniciarRegistro('Periférico')} disabled={esModoDesecho} className={`group p-6 border-2 rounded-xl transition-all flex flex-col items-center gap-4 ${esModoDesecho ? 'opacity-40 cursor-not-allowed border-gray-100 bg-gray-50' : 'border-slate-100 hover:border-indigo-500 hover:bg-indigo-50'}`}>
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform ${esModoDesecho ? 'bg-gray-200 text-gray-400' : 'bg-indigo-100 text-indigo-600 group-hover:scale-110'}`}>
                                        {esModoDesecho ? <Lock size={32}/> : <Mouse size={32} strokeWidth={1.5} />}
                                    </div>
                                    <span className="font-bold text-slate-700">Periférico</span>
                                </button>

                                <button onClick={() => iniciarRegistro('Desecho')} disabled={esModoActivoFijo} className={`group p-6 border-2 rounded-xl transition-all flex flex-col items-center gap-4 ${esModoActivoFijo ? 'opacity-40 cursor-not-allowed border-gray-100 bg-gray-50' : 'border-slate-100 hover:border-[#133848] hover:bg-red-50'}`}>
                                    <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform ${esModoActivoFijo ? 'bg-gray-200 text-gray-400' : 'bg-red-100 text-[#133848] group-hover:scale-110'}`}>
                                        {esModoActivoFijo ? <Lock size={32}/> : <Trash2 size={32} strokeWidth={1.5} />}
                                    </div>
                                    <span className="font-bold text-slate-700">Desechos</span>
                                </button>
                            </div>
                            
                            {(esModoDesecho || esModoActivoFijo) && (
                                <p className="text-center text-xs text-orange-500 mt-6 bg-orange-50 p-2 rounded">
                                    ⚠️ No se pueden mezclar Activos Fijos con Desechos en el mismo movimiento.
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {form.clasificacion && (
                    <div id="formulario-activo">
                        <FormularioMovimiento 
                            form={form} setForm={setForm} guardarItem={guardarItemEnLista} cancelarEdicion={() => setForm({ clasificacion: undefined })} 
                            handleBusqueda={handleBusquedaInventario} mensajeBusqueda={mensajeBusqueda}
                            sinInventario={sinInventario} toggleSinInventario={(c) => { setSinInventario(c); setForm(p => ({...p, inventario: c ? 'S/I' : ''})); }}
                            sinSerie={sinSerie} toggleSinSerie={(c) => { setSinSerie(c); setForm(p => ({...p, serie: c ? 'S/S' : ''})); }}
                            conteoActual={listaActivos.length} usuarioActual={USUARIO_SESION} catalogos={catalogos}
                            tipoMovimiento={tipoMovimiento}
                            bloqueado={!!correlativoRegistrado} 
                            solicitarCambioTipo={(nuevoTipo) => setTipoMovimiento(nuevoTipo)}
                        />
                    </div>
                )}

                {listaActivos.length > 0 && (
                    <div className="mb-6 bg-white p-6 rounded-xl shadow-md border border-gray-100 print:hidden space-y-4">
                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="text-xs font-bold text-gray-500 mb-1">Observaciones Generales</label>
                                <textarea 
                                    value={globalObservaciones} 
                                    onChange={(e) => setGlobalObservaciones(e.target.value)} 
                                    className="w-full px-3 py-2 border rounded text-sm h-16 resize-none disabled:bg-gray-100 disabled:text-gray-600"
                                    disabled={!!correlativoRegistrado} 
                                />
                            </div>
                            <div className="w-1/3">
                                <label className="text-xs font-bold text-gray-500 mb-1">Plantilla Rápida</label>
                                <select 
                                    onChange={handlePlantillaGlobal} 
                                    className="w-full px-3 py-2 border rounded text-sm disabled:bg-gray-100"
                                    disabled={!!correlativoRegistrado}
                                >
                                    <option value="">Seleccionar...</option>
                                    {PLANTILLAS_OBSERVACIONES.map((p, i) => <option key={i} value={p}>{p}</option>)}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 border-t pt-4">
                            {/* ✅ CAMBIO EN LA INTERFAZ: Input Manual si es Reingreso */}
                            <div className="p-2 rounded border border-gray-200 bg-white">
                                <label className="block text-xs font-bold text-gray-500 mb-1 flex items-center gap-1">
                                    <Users size={14}/> {esReingreso ? "Persona que Entrega" : "Técnico Entrega"}
                                </label>
                                
                                {esReingreso ? (
                                    <input 
                                        type="text" 
                                        value={personaEntregaManual} 
                                        onChange={(e) => setPersonaEntregaManual(e.target.value)} 
                                        placeholder="Nombre del usuario..."
                                        className="w-full px-2 py-1.5 border border-blue-300 rounded text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                        disabled={!!correlativoRegistrado}
                                    />
                                ) : (
                                    <select 
                                        value={tecnicoEntregaId} 
                                        onChange={(e) => setTecnicoEntregaId(e.target.value)}
                                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-slate-500 outline-none disabled:bg-gray-100"
                                        disabled={!!correlativoRegistrado}
                                    >
                                        <option value="">-- Seleccionar --</option>
                                        {catalogos.tecnicos.map(t => (
                                            <option key={t.id} value={t.id}>{t.nombre}</option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div className="p-2 rounded border border-gray-200 bg-white">
                                <label className="block text-xs font-bold text-gray-500 mb-1 flex items-center gap-1">
                                    <UserCheck size={14}/> {esReingreso ? "Recibe (IT)" : "Recibe:"}
                                </label>
                                {esReingreso ? (
                                    /* En Reingreso, tú (IT) recibes, así que sale tu usuario por defecto visualmente, pero dejamos el campo autorizado por si firma otro */
                                    <input 
                                        type="text" 
                                        value={USUARIO_SESION} 
                                        readOnly
                                        className="w-full px-2 py-1.5 border border-gray-200 bg-gray-100 rounded text-sm text-gray-500 cursor-not-allowed"
                                    />
                                ) : (
                                    <input 
                                        type="text" 
                                        value={nombreAutoriza} 
                                        onChange={(e) => setNombreAutoriza(e.target.value)} 
                                        placeholder="Nombre de quien autoriza"
                                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-slate-500 outline-none disabled:bg-gray-100"
                                        disabled={!!correlativoRegistrado}
                                    />
                                )}
                            </div>

                            {esModoDesecho && (
                                <div className="p-2 rounded border border-red-100 bg-red-50">
                                    <label className="block text-xs font-bold text-red-600 mb-1 flex items-center gap-1">
                                        <UserPlus size={14}/> Gerente de Área
                                    </label>
                                    <input 
                                        type="text" 
                                        value={nombreGerente} 
                                        onChange={(e) => setNombreGerente(e.target.value)} 
                                        placeholder="Firma PDF..."
                                        className="w-full px-2 py-1.5 border border-red-200 rounded text-sm focus:ring-2 focus:ring-red-500 outline-none disabled:bg-white"
                                        disabled={!!correlativoRegistrado}
                                    />
                                </div>
                            )}

                            <div className="p-2 rounded">
                                <label className="block text-xs font-bold text-gray-500 mb-1">Título Dpto Entrega</label>
                                <input 
                                    type="text" 
                                    value={tituloFirmaIzq} 
                                    onChange={(e) => setTituloFirmaIzq(e.target.value)} 
                                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-slate-500 outline-none disabled:bg-gray-100"
                                    disabled={!!correlativoRegistrado}
                                />
                            </div>
                            <div className="p-2 rounded">
                                <label className="block text-xs font-bold text-gray-500 mb-1">Título Dpto Recibe</label>
                                <input 
                                    type="text" 
                                    value={tituloFirmaDer} 
                                    onChange={(e) => setTituloFirmaDer(e.target.value)} 
                                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-slate-500 outline-none disabled:bg-gray-100" 
                                    disabled={!!correlativoRegistrado}
                                />
                            </div>

                        </div>
                    </div>
                )}
                
                {listaActivos.length === 0 && !form.clasificacion && (
                    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100 text-center print:hidden animate-in fade-in duration-500">
                        <div className="bg-gray-50 p-6 rounded-full mb-4">
                            <Box size={64} className="text-gray-300" strokeWidth={1.5} />
                        </div>
                        <h2 className="text-xl font-bold text-gray-700 mb-2">El Movimiento está Vacío</h2>
                        <p className="text-gray-500 max-w-md">Haz clic en el botón <span className="font-bold text-slate-700">"Agregar Ítem"</span> para comenzar a registrar los activos de este movimiento.</p>
                    </div>
                )}

                <div className="print:hidden overflow-x-auto max-w-full custom-scrollbar py-4">
                    <TablaImpresion 
                        listaActivos={listaActivos} 
                        tipoMovimiento={tipoMovimiento} 
                        cargarParaEditar={cargarParaEditar} 
                        eliminarDeLista={eliminarDeLista} 
                        idEditando={form.id} 
                        observacionesGlobales={globalObservaciones}
                        
                        tituloFirmaIzq={firmasCalculadas.izq}
                        tituloFirmaDer={firmasCalculadas.der}

                        tecnicoResponsableNombre={USUARIO_SESION} 
                        tecnicoEntregaNombre={nombreTecnicoEntrega} 
                        // En reingreso, quien firma "Autorizado" a la izquierda es el usuario manual
                        nombreAutorizaRecibe={esReingreso ? personaEntregaManual : nombreAutoriza} 
                        correlativoProp={correlativoRegistrado}
                        esDesecho={esModoDesecho || (form.clasificacion === 'Desecho')} 
                        nombreGerente={nombreGerente} 
                    />
                </div>
            </main>

            {/* SECCIÓN DE IMPRESIÓN OCULTA */}
            <div className="hidden print:block">
                <TablaImpresion 
                    listaActivos={listaActivos} 
                    tipoMovimiento={tipoMovimiento} 
                    cargarParaEditar={()=>{}} 
                    eliminarDeLista={()=>{}} 
                    idEditando={undefined}
                    observacionesGlobales={globalObservaciones} 
                    
                    tituloFirmaIzq={firmasCalculadas.izq}
                    tituloFirmaDer={firmasCalculadas.der}

                    tecnicoResponsableNombre={USUARIO_SESION} 
                    tecnicoEntregaNombre={nombreTecnicoEntrega}
                    nombreAutorizaRecibe={esReingreso ? personaEntregaManual : nombreAutoriza}
                    correlativoProp={correlativoRegistrado}
                    readOnly={true} 
                    esDesecho={esModoDesecho || (form.clasificacion === 'Desecho')}
                    nombreGerente={nombreGerente} 
                />
            </div>
        </div>
    );
}
