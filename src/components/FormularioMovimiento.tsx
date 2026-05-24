import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Plus, X, Save, AlertTriangle, Loader2, CheckCircle, Package, Ban, Sparkles, Cpu, ArrowRightLeft, UserCheck, Monitor, Laptop, Server } from 'lucide-react';
import toast from 'react-hot-toast';
import { type ActivoFijo } from '../data/constantes';
import { getModelos, buscarActivoUnico, type Marca, type Modelo, type TipoActivo, type Tecnico } from '../services/api';

interface Props {
    form: Partial<ActivoFijo>;
    setForm: React.Dispatch<React.SetStateAction<Partial<ActivoFijo>>>;
    guardarItem: () => void;
    cancelarEdicion: () => void;
    handleBusqueda: (val: string) => void;
    mensajeBusqueda: any; 
    sinInventario: boolean;
    toggleSinInventario: (checked: boolean) => void;
    sinSerie: boolean;
    toggleSinSerie: (checked: boolean) => void;
    conteoActual: number;
    usuarioActual: string;
    catalogos: {
        tecnicos: Tecnico[];
        marcas: Marca[];
        tipos: TipoActivo[];
    };
    tipoMovimiento?: string;
    solicitarCambioTipo?: (nuevoTipo: string) => void; 
    bloqueado?: boolean;
}

const LIMITE_ITEMS = 25;

const LISTA_PERIFERICOS = [
    "Pantalla", "Teclado", "Mouse", "Disco", "Batería",
    "Kit de teclado y mouse inalambrico", "Cargador", "Diadema",
    "Docking station", "Adaptador", "Mochila", "Cable de seguridad", "RAM"
];

export default function FormularioMovimiento({ 
    form, setForm, guardarItem, cancelarEdicion, handleBusqueda,
    sinInventario, toggleSinInventario, sinSerie, toggleSinSerie,
    conteoActual, usuarioActual, catalogos, tipoMovimiento,
    solicitarCambioTipo,
    bloqueado = false
}: Props) {

    const [listaModelos, setListaModelos] = useState<Modelo[]>([]);
    const [agregandoModeloManual, setAgregandoModeloManual] = useState(false);
    const [nuevoModelo, setNuevoModelo] = useState('');
    const [forzarModeloTexto, setForzarModeloTexto] = useState(false);

    const [estadoBusqueda, setEstadoBusqueda] = useState<'idle' | 'buscando' | 'encontrado' | 'no_encontrado'>('idle');
    const [bloqueoLogico, setBloqueoLogico] = useState(false);
    const [mensajeErrorLogico, setMensajeErrorLogico] = useState('');
    const [verificandoGuardado, setVerificandoGuardado] = useState(false);
    
    const ultimoCriterioBuscado = useRef('');
    const ignoraProximoCambio = useRef(false); 
    const prevDeps = useRef({ inventario: '', serie: '', tipo: '' });

    const limiteAlcanzado = conteoActual >= LIMITE_ITEMS && !form.id;
    const esDesecho = (form.clasificacion as string) === 'Desecho';
    const esCajaDesecho = form.tipo === 'Caja de Desechos' || form.tipo === 'Periféricos Varios';
    const esDisco = form.tipo === 'Discos' || form.tipo === 'Disco';
    const esPeriferico = form.clasificacion === 'Periférico';
    // 🔥 NUEVA BANDERA: Detectar si es computadora para mostrar botones específicos
    const esComputadora = form.clasificacion === 'Computadora';

    const esIngresoNuevo = tipoMovimiento === 'INGRESO_AF'; 
    const esReingreso = tipoMovimiento === 'REINGRESO';     
    const esSalida = tipoMovimiento === 'TRASLADO' || tipoMovimiento === 'PRESTAMO';
    const esDescargo = tipoMovimiento === 'DESCARGO';
    
    const esModoEstricto = !esIngresoNuevo; 
    const inputsDeshabilitados = bloqueado || limiteAlcanzado;

    const esNuevoPositivo = esIngresoNuevo && estadoBusqueda === 'no_encontrado' && !bloqueoLogico;
    const esErrorBloqueante = bloqueoLogico;
    const esRAM = form.tipo === 'RAM';

    // ========================================================================
    // ✅ HANDLERS
    // ========================================================================
    const handleCheckSinInventario = (checked: boolean) => {
        toggleSinInventario(checked);
        if (checked) {
            setForm(p => ({ ...p, inventario: '', id: undefined, marca: '', modelo: '' }));
            setListaModelos([]);
            if (sinSerie) toggleSinSerie(false);
        }
        setEstadoBusqueda('idle');
        setBloqueoLogico(false); 
    };

    const handleCheckSinSerie = (checked: boolean) => {
        toggleSinSerie(checked);
        if (checked) {
            setForm(p => ({ ...p, serie: '', id: undefined, marca: '', modelo: '' }));
            setListaModelos([]);
            if (sinInventario) toggleSinInventario(false);
        }
        setEstadoBusqueda('idle');
        setBloqueoLogico(false); 
    };

    // Auto-select para Computadoras (Default Desktop si está vacío)
    useEffect(() => {
        if (esComputadora && !form.tipo && !form.id) {
            setForm(p => ({ ...p, tipo: 'Desktop' }));
        }
    }, [esComputadora, form.tipo]);

    // Auto-ajuste de estados
    useEffect(() => {
        const estadoActual = form.estado as string;
        if (esDescargo) {
            const validosDescargo = ['Malo', 'Para destruir', 'Para la venta'];
            if (!validosDescargo.includes(estadoActual)) setForm(prev => ({ ...prev, estado: 'Malo' as any }));
        } else if (esReingreso) {
            const validosReingreso = ['Reciclado', 'Malo'];
            if (!validosReingreso.includes(estadoActual)) setForm(prev => ({ ...prev, estado: 'Reciclado' as any }));
        } else if (esIngresoNuevo) {
             const validosIngreso = ['Nuevo', 'Reciclado'];
             if (!validosIngreso.includes(estadoActual)) setForm(prev => ({ ...prev, estado: 'Nuevo' as any }));
        }

        if (esCajaDesecho) {
            setForm(prev => ({ ...prev, inventario: '', serie: '', marca: 'GENÉRICO', modelo: 'VARIOS' }));
            toggleSinInventario(true);
            toggleSinSerie(true);
            setEstadoBusqueda('idle');
            setBloqueoLogico(false);
        } else if (esDisco) {
            setForm(prev => ({ ...prev, inventario: '', modelo: '---' }));
            toggleSinInventario(true);
        }
    }, [esDescargo, esReingreso, esIngresoNuevo, esCajaDesecho, esDisco, setForm, form.estado, toggleSinInventario, toggleSinSerie]);

    useEffect(() => {
        if (!form.marca) { setListaModelos([]); return; }
        if (form.marca === 'GENERICO') {
            setListaModelos([{ id: 'GENERICO', nombre: 'GENÉRICO' } as any]);
            if (!form.modelo) setForm(prev => ({ ...prev, modelo: 'GENERICO' }));
        } else if (catalogos.marcas.length > 0) {
            getModelos(form.marca).then(setListaModelos).catch(err => console.error(err));
        }
    }, [form.marca, catalogos.marcas]);

    const opcionesMarcas = React.useMemo(() => {
        let lista = [...catalogos.marcas];
        if (form.clasificacion === 'Periférico') {
            if (!lista.some(m => String(m.id) === 'GENERICO' || m.nombre === 'GENÉRICO')) {
                lista.unshift({ id: 'GENERICO', nombre: 'GENÉRICO' } as any);
            }
        }
        return lista;
    }, [catalogos.marcas, form.clasificacion]);

    const getValor = (obj: any, keys: string[]) => { for (const key of keys) { if (obj[key] !== undefined && obj[key] !== null) return obj[key]; } return ''; };
    
    // ========================================================================
    // ✅ PROCESAR DATOS
    // ========================================================================
    const procesarDatosEncontrados = useCallback((activo: any, origen: 'inventario' | 'serie', criterioUsado: string) => {
        setBloqueoLogico(false);
        setMensajeErrorLogico('');
        setForzarModeloTexto(false); 

        if (!activo) { 
            setEstadoBusqueda('no_encontrado'); 
            if (esModoEstricto) {
                setBloqueoLogico(true);
                setMensajeErrorLogico("El activo no existe en el inventario.");
            }
            return false; 
        }

        const rawInv = getValor(activo, ['codigo_inv', 'codigoInv', 'inventario', 'codigo', 'id_activo']);
        const rawSerie = getValor(activo, ['serie', 'numero_serie']);
        const invBD = String(rawInv || '').trim().toUpperCase();
        const serieBD = String(rawSerie || '').trim().toUpperCase();
        const criterioLimpio = criterioUsado.trim().toUpperCase();

        if (origen === 'inventario' && !invBD.includes(criterioLimpio)) { setEstadoBusqueda('no_encontrado'); return false; }
        if (origen === 'serie' && !serieBD.includes(criterioLimpio)) { setEstadoBusqueda('no_encontrado'); return false; }

        const rawMov = getValor(activo, ['ultimo_movimiento', 'ultimoMovimiento', 'situacion_actual']);
        const rawEstado = getValor(activo, ['estado', 'estado_fisico']);
        const rawSituacion = getValor(activo, ['situacion']);
        let rawTipo = getValor(activo, ['tipo_activo', 'tipo', 'tipoEquipo']); 
        const rawClasificacion = getValor(activo, ['clasificacion', 'categoria']); 
        const rawMarcaId = getValor(activo, ['marca_id', 'marcaId']);
        const rawModeloId = getValor(activo, ['modelo_id', 'modeloId']);
        const rawMarca = getValor(activo, ['marca', 'marca_nombre']);
        const rawModeloNombre = getValor(activo, ['modelo', 'modelo_nombre', 'descripcion', 'nombre_modelo']); 

        const ultimoMov = String(rawMov || '').toUpperCase();
        const estadoBD = String(rawEstado || '').toUpperCase();
        let tipoBD = String(rawTipo || '').trim(); 
        
        // --- TRADUCTOR INTELIGENTE ---
        let tipoDetectado = tipoBD; 
        const tipoBDUpper = tipoBD.toUpperCase();

        if (tipoBDUpper.includes('LAPTOP') || tipoBDUpper.includes('PORTATIL')) tipoDetectado = 'Laptop';
        else if (tipoBDUpper.includes('AIO') || tipoBDUpper.includes('ALL IN ONE')) tipoDetectado = 'All in One';
        else if (tipoBDUpper.includes('DESKTOP') || tipoBDUpper.includes('COMPUTADORA') || tipoBDUpper.includes('PC')) tipoDetectado = 'Desktop';
        
        else if (tipoBDUpper.includes('PANTALLA') || tipoBDUpper.includes('MONITOR')) tipoDetectado = 'Pantalla';
        else if (tipoBDUpper.includes('TECLADO')) tipoDetectado = 'Teclado';
        else if (tipoBDUpper.includes('MOUSE') || tipoBDUpper.includes('RATON')) tipoDetectado = 'Mouse';
        else if (tipoBDUpper.includes('DISCO') || tipoBDUpper.includes('HDD') || tipoBDUpper.includes('SSD')) tipoDetectado = 'Disco';
        else if (tipoBDUpper.includes('BATERIA') || tipoBDUpper.includes('PILA')) tipoDetectado = 'Batería';
        else if (tipoBDUpper.includes('RAM') || tipoBDUpper.includes('MEMORIA')) tipoDetectado = 'RAM';
        else if (tipoBDUpper.includes('CARGADOR') || tipoBDUpper.includes('FUENTE')) tipoDetectado = 'Cargador';
        else if (tipoBDUpper.includes('DOCKING')) tipoDetectado = 'Docking station';
        else if (tipoBDUpper.includes('MOCHILA')) tipoDetectado = 'Mochila';
        else if (tipoBDUpper.includes('CABLE')) tipoDetectado = 'Cable de seguridad';
        else if (tipoBDUpper.includes('ADAPTADOR')) tipoDetectado = 'Adaptador';
        else if (tipoBDUpper.includes('DIADEMA') || tipoBDUpper.includes('HEADSET')) tipoDetectado = 'Diadema';
        else if (tipoBDUpper.includes('KIT')) tipoDetectado = 'Kit de teclado y mouse inalambrico';

        const existeEnCatalogo = catalogos.tipos.find(t => t.nombre.toUpperCase() === tipoDetectado.toUpperCase());
        const existeEnPerifericos = LISTA_PERIFERICOS.find(p => p.toUpperCase() === tipoDetectado.toUpperCase());

        // Si es computadora, forzamos el tipo detectado (Laptop/Desktop) aunque no esté en el catálogo de tipos genérico
        const esComp = ['Laptop', 'Desktop', 'All in One'].includes(tipoDetectado);
        const tipoParaForm = esComp ? tipoDetectado : (existeEnCatalogo ? existeEnCatalogo.nombre : (existeEnPerifericos || tipoBD)); 

        let esTipoEspecial = false;
        if (['PANTALLA', 'MONITOR', 'DISCO', 'HDD', 'SSD'].some(k => tipoParaForm.toUpperCase().includes(k))) esTipoEspecial = true;
        if (esTipoEspecial) setForzarModeloTexto(true);

        // --- VALIDACIÓN TIPO ---
        if (!esDesecho) {
            const formClasif = (form.clasificacion || '').toUpperCase();
            const clasifBD = String(rawClasificacion || '').toUpperCase();
            
            let esComputadoraReal = clasifBD === 'COMPUTADORA';
            let esPerifericoReal = clasifBD.includes('PERIF');
            
            if (!esComputadoraReal && !esPerifericoReal) {
                if (['LAPTOP', 'DESKTOP', 'COMPUTADORA', 'CPU', 'ALL IN ONE', 'AIO', 'NOTEBOOK'].some(k => tipoParaForm.toUpperCase().includes(k))) esComputadoraReal = true;
                else esPerifericoReal = true;
            }

            let hayMismatch = false;
            if (formClasif === 'COMPUTADORA' && esPerifericoReal) hayMismatch = true;
            if (formClasif === 'PERIFÉRICO' && esComputadoraReal) hayMismatch = true;
            
            if (hayMismatch) {
                const real = esComputadoraReal ? 'COMPUTADORA' : 'PERIFÉRICO';
                toast.error(`⛔ CLASIFICACIÓN INCORRECTA\n\nEl activo escaneado es una ${real} (${tipoParaForm}).`, { duration: 6000, icon: '🛑' });
                setBloqueoLogico(true);
                setMensajeErrorLogico(`El activo es ${real}, cambia la pestaña.`);
                setForm(prev => ({ ...prev, marca: '', modelo: '' })); 
                return false; 
            }
        }

        // --- SEMÁFORO ---
        const todoTexto = `${ultimoMov} ${String(rawSituacion).toUpperCase()} ${estadoBD}`;
        const tienePalabra = (texto: string, palabras: string[]) => new RegExp(`\\b(${palabras.join('|')})\\b`, 'i').test(texto);
        
        const estaDeBaja = tienePalabra(todoTexto, ['BAJA', 'DESCARGO', 'DESTRUIDO', 'ROBADO', 'PERDIDO', 'VENDIDO']);
        const estaAsignado = !estaDeBaja && tienePalabra(todoTexto, ['ASIGNADO', 'EN USO', 'USO', 'PRESTAMO', 'TRASLADO', 'ASIGNADA']);
        const estaEnBodega = !estaDeBaja && !estaAsignado; 

        if (esIngresoNuevo) {
            if (estaEnBodega || estaAsignado) { 
                setBloqueoLogico(true); 
                setMensajeErrorLogico("Activo YA EXISTE en sistema.");
                toast("Este activo ya existe.\n¿Deseas cambiar a Reingreso o Traslado?", { icon: '🧐', duration: 6000 });
            }
        } else if (esReingreso) {
            if (estaDeBaja) {
                setBloqueoLogico(true); setMensajeErrorLogico("Equipo dado de BAJA.");
                toast.error("Este equipo ya fue dado de baja.", { duration: 5000 });
            } else if (estaEnBodega) {
                setBloqueoLogico(true); setMensajeErrorLogico("Equipo YA está en BODEGA.");
                toast.error("El equipo ya figura en bodega (No requiere reingreso).", { duration: 6000 });
            }
        } else if (esSalida) { 
            if (estaDeBaja) { 
                setBloqueoLogico(true); setMensajeErrorLogico("Equipo dado de BAJA.");
                toast.error("Equipo dado de BAJA.", { duration: 5000 });
            } else if (estaAsignado) { 
                setBloqueoLogico(true); setMensajeErrorLogico("Equipo ocupado (Requiere Reingreso).");
                toast.error("El equipo está EN USO. Haz un Reingreso primero.", { duration: 6000, icon: '🛑' }); 
            }
        } else if (esDescargo) {
             if (estaDeBaja) { 
                 setBloqueoLogico(true); setMensajeErrorLogico("Ya está dado de BAJA.");
                 toast.error("Ya está dado de BAJA.", { duration: 5000 }); 
            } else if (estaAsignado) { 
                 setBloqueoLogico(true); setMensajeErrorLogico("Equipo ocupado (Requiere Reingreso).");
                 toast.error("El equipo está EN USO. Haz un Reingreso primero.", { duration: 6000, icon: '🛑' }); 
            }
        }

        let estadoFinal = form.estado;
        if (esDescargo) {
             const validos = ['Malo', 'Para destruir', 'Para la venta'];
             if (!validos.includes(estadoFinal as string)) estadoFinal = (estadoBD.includes('VENTA')) ? 'Para la venta' as any : 'Malo';
        } else if (esReingreso) {
            if (estadoFinal !== 'Reciclado' && estadoFinal !== 'Malo') estadoFinal = 'Reciclado'; 
        } else if (esIngresoNuevo) {
            if (estadoFinal !== 'Nuevo' && estadoFinal !== 'Reciclado') estadoFinal = 'Nuevo';
        }

        const marcaObj = catalogos.marcas.find(m => String(m.id) === String(rawMarcaId) || m.nombre.toUpperCase() === String(rawMarca).toUpperCase());
        const marcaFinal = marcaObj ? String(marcaObj.id) : String(form.marca || '');
        
        let modeloParaForm = (rawModeloId || rawModeloNombre);
        if (esTipoEspecial && rawModeloNombre) modeloParaForm = String(rawModeloNombre);

        const cargarFormulario = (modeloValor: string) => {
            const vieneSinInv = !rawInv || rawInv === '' || rawInv === 'S/I' || String(rawInv).startsWith('NO-INV');
            const vieneSinSerie = !rawSerie || rawSerie === '' || rawSerie === 'S/S' || String(rawSerie).startsWith('NO-SERIE');

            if (vieneSinInv) toggleSinInventario(true); else toggleSinInventario(false);
            if (vieneSinSerie) toggleSinSerie(true); else toggleSinSerie(false);

            ignoraProximoCambio.current = true;

            setForm(prev => ({ 
                ...prev, 
                id: activo.id, 
                marca: marcaFinal,
                modelo: modeloValor, 
                tipo: tipoParaForm, 
                estado: estadoFinal as any,
                inventario: vieneSinInv ? '' : rawInv, 
                serie: vieneSinSerie ? '' : rawSerie, 
                cantidad: 1 
            }));
        };

        if (esTipoEspecial) cargarFormulario(String(rawModeloNombre || ''));
        else if (marcaFinal) {
            getModelos(marcaFinal).then(modelos => {
                setListaModelos(modelos);
                const modeloObj = modelos.find((m: any) => String(m.id) === String(rawModeloId) || m.nombre.toUpperCase() === String(activo.modelo).toUpperCase());
                cargarFormulario(modeloObj ? String(modeloObj.id) : '');
            });
        } else {
            cargarFormulario('');
        }
        
        setEstadoBusqueda('encontrado');
        return true;
    }, [catalogos, form.clasificacion, esDesecho, esDescargo, esIngresoNuevo, esReingreso, esSalida, form.marca, esDisco, setForm, esModoEstricto, form.estado, form.inventario, form.serie, toggleSinInventario, toggleSinSerie]);

    const ejecutarBusqueda = async (criterio: string, origen: 'inventario' | 'serie') => {
        if (bloqueado) return; 
        setBloqueoLogico(false); 
        setMensajeErrorLogico('');
        
        if (!criterio || criterio.length < 3) return;
        setEstadoBusqueda('buscando');
        ultimoCriterioBuscado.current = criterio;
        
        try {
            const activo = await buscarActivoUnico(criterio);
            if (criterio === ultimoCriterioBuscado.current) {
                if (activo) {
                    const exito = procesarDatosEncontrados(activo, origen, criterio);
                    if (exito && !bloqueoLogico) toast.success("Datos cargados", { icon: '✅', id: 'search-ok' });
                } else {
                    setEstadoBusqueda('no_encontrado');
                    if (esModoEstricto) {
                        setBloqueoLogico(true); 
                        setMensajeErrorLogico("No encontrado. ¿Es nuevo?");
                    }
                }
            }
        } catch (error) { console.error(error); setEstadoBusqueda('idle'); }
    };

    // ✅ DETECTOR DE CAMBIO DE PESTAÑA (INMEDIATO)
    useEffect(() => {
        const inv = (form.inventario || '').trim();
        const ser = (form.serie || '').trim();
        let criterio = '';
        let origen: 'inventario' | 'serie' = 'inventario';

        if (!sinInventario && inv.length >= 3) { criterio = inv; origen = 'inventario'; }
        else if (!sinSerie && ser.length >= 3) { criterio = ser; origen = 'serie'; }

        if (criterio) {
            ultimoCriterioBuscado.current = ''; 
            ejecutarBusqueda(criterio, origen); 
        }
    }, [tipoMovimiento]);

    // ✅ DETECTOR DE ESCRITURA (DEBOUNCE 600ms)
    useEffect(() => {
        if (ignoraProximoCambio.current) { ignoraProximoCambio.current = false; return; }
        if (form.id || bloqueado || esCajaDesecho) return;

        const inv = (form.inventario || '').trim();
        const ser = (form.serie || '').trim();
        let criterio = '';
        let origen: 'inventario' | 'serie' = 'inventario';

        if (!sinInventario && inv.length >= 3) { criterio = inv; origen = 'inventario'; }
        else if (!sinSerie && ser.length >= 3) { criterio = ser; origen = 'serie'; }

        if (!criterio) { 
            if (estadoBusqueda !== 'idle') setEstadoBusqueda('idle'); 
            setBloqueoLogico(false); setMensajeErrorLogico(''); return; 
        }

        if (criterio === ultimoCriterioBuscado.current) return;

        const timeoutId = setTimeout(() => ejecutarBusqueda(criterio, origen), 600); 
        return () => clearTimeout(timeoutId);
    }, [form.inventario, form.serie, sinInventario, sinSerie, esCajaDesecho, bloqueado]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setBloqueoLogico(false); setMensajeErrorLogico('');
        setForm(prev => {
            const needsUpper = ['inventario', 'serie', 'observaciones'].includes(name);
            const finalValue = needsUpper ? value.toUpperCase() : value;
            const newState = { ...prev, [name]: finalValue }; 
            if (name === 'marca') newState.modelo = ''; 
            if (['serie', 'inventario'].includes(name)) newState.id = undefined; 
            return newState;
        });
        if (name === 'serie' || name === 'inventario') setEstadoBusqueda('idle');
    };

    const agregarModeloPersonalizado = () => {
        if(nuevoModelo.trim() !== "") {
            setForm(prev => ({...prev, modelo: nuevoModelo.toUpperCase()}));
            setAgregandoModeloManual(false); setNuevoModelo(""); toast.success("Modelo añadido");
        }
    };

    const handleGuardarClick = async () => {
        if (bloqueoLogico) return toast.error(`⛔ ERROR: ${mensajeErrorLogico}`);

        if (!esCajaDesecho) {
            const tieneInv = !sinInventario && form.inventario && form.inventario.length > 1;
            const tieneSerie = !sinSerie && form.serie && form.serie.length > 1;
            if (!tieneInv && !tieneSerie) return toast.error("⚠️ REQUERIDO:\nDebes ingresar al menos el CÓDIGO DE INVENTARIO o la SERIE.");
        }
        
        const requiereValidacion = esModoEstricto && !esCajaDesecho && estadoBusqueda !== 'encontrado';
        if (requiereValidacion) {
            setVerificandoGuardado(true);
            const toastId = toast.loading("Verificando existencia...");
            try {
                let criterio = '';
                if (!sinInventario && form.inventario) criterio = form.inventario;
                else if (!sinSerie && form.serie) criterio = form.serie;

                if (criterio) {
                    const activo = await buscarActivoUnico(criterio);
                    toast.dismiss(toastId);
                    if (activo) {
                        procesarDatosEncontrados(activo, 'inventario', criterio);
                        if (bloqueoLogico) { setVerificandoGuardado(false); return; }
                        toast.success("Datos verificados", { icon: '✅' });
                    } else {
                        setVerificandoGuardado(false); setBloqueoLogico(true); setMensajeErrorLogico("No existe.");
                        return toast.error("❌ El activo NO existe en el sistema.");
                    }
                }
            } catch (e) { toast.dismiss(toastId); setVerificandoGuardado(false); return toast.error("Error al verificar."); }
            setVerificandoGuardado(false);
        }

        if (!esDesecho || (esDesecho && !esCajaDesecho)) { if (!form.marca) return toast.error("Selecciona Marca"); }
        if (!form.tipo) return toast.error("Selecciona Tipo de Equipo");
        if (!form.cantidad || form.cantidad < 1) setForm(p => ({...p, cantidad: 1})); 

        guardarItem(); 
        setEstadoBusqueda('idle'); setListaModelos([]); setBloqueoLogico(false); setForzarModeloTexto(false);
    };

    const modelosFiltrados = listaModelos.filter(modelo => {
        const m = modelo as any; 
        const tipoSeleccionadoObj = catalogos.tipos.find(t => t.nombre === form.tipo);
        if (!tipoSeleccionadoObj) return true;
        if (m.tipo_id) return String(m.tipo_id) === String(tipoSeleccionadoObj.id);
        return true;
    });

    const cambiarAccion = (tipo: string) => { if(solicitarCambioTipo) solicitarCambioTipo(tipo); }

    // ========================================================================
    // ✅ RENDERIZADO: BOTONES ESPECÍFICOS PARA COMPUTADORAS
    // ========================================================================
    return (
        <section className={`bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden mb-10 print:hidden transition-all ${bloqueado ? 'opacity-60 pointer-events-none grayscale' : ''}`}>
            {bloqueado && (
                <div className="bg-blue-50 text-blue-800 text-center py-2 text-sm font-bold border-b border-blue-100 flex justify-center items-center gap-2">
                    <CheckCircle size={16} /> Movimiento Guardado. Inicia un nuevo registro.
                </div>
            )}

            <div className={`px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-slate-50`}>
                <h3 className="font-bold text-lg text-slate-700 flex items-center gap-2">
                    {esDesecho ? <Package className="text-red-500"/> : (esReingreso ? <UserCheck className="text-emerald-600"/> : <Plus className="text-blue-600"/>)}
                    {`Registro de ${form.clasificacion} (${esReingreso ? 'Reingreso' : (esIngresoNuevo ? 'Nuevo' : 'Salida')})`} 
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${limiteAlcanzado ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{conteoActual} / {LIMITE_ITEMS}</span>
                </h3>
                {(form.id || form.serie || form.inventario) && <button onClick={cancelarEdicion} className="text-sm text-gray-500 hover:text-red-500 hover:underline flex items-center gap-1"><X size={14}/> Limpiar</button>}
            </div>
            
            {!esCajaDesecho && !bloqueado && (
                <div className={`px-6 py-2 text-xs font-bold border-b flex items-center justify-between gap-2 transition-colors duration-300
                    ${estadoBusqueda === 'idle' ? 'bg-gray-50 text-gray-400 border-gray-100' : ''}
                    ${estadoBusqueda === 'buscando' ? 'bg-blue-50 text-blue-600 border-blue-100' : ''}
                    ${estadoBusqueda === 'encontrado' && !bloqueoLogico ? 'bg-green-50 text-green-700 border-green-200' : ''}
                    ${esNuevoPositivo ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}
                    ${esErrorBloqueante ? 'bg-red-50 text-red-600 border-red-200' : ''}
                `}>
                    <div className="flex items-center gap-2">
                        {estadoBusqueda === 'idle' && <><Search size={14}/> Escanea o escribe código...</>}
                        {estadoBusqueda === 'buscando' && <><Loader2 size={14} className="animate-spin"/> Buscando...</>}
                        {estadoBusqueda === 'encontrado' && !bloqueoLogico && <><CheckCircle size={14}/> Activo Identificado Correctamente.</>}
                        {esNuevoPositivo && <><Sparkles size={14}/>Activo Nuevo (Listo para ingresar)</>}
                        {esErrorBloqueante && <><Ban size={14}/> {mensajeErrorLogico || 'Error de Validación'}</>}
                    </div>

                    {bloqueoLogico && esIngresoNuevo && estadoBusqueda === 'encontrado' && solicitarCambioTipo && (
                        <div className="flex gap-2">
                            <button onClick={()=>cambiarAccion('REINGRESO')} className="bg-white border border-red-200 text-red-600 px-2 py-0.5 rounded hover:bg-red-50 flex items-center gap-1"><ArrowRightLeft size={10}/> Cambiar a Reingreso</button>
                            <button onClick={()=>cambiarAccion('TRASLADO')} className="bg-white border border-blue-200 text-blue-600 px-2 py-0.5 rounded hover:bg-blue-50 flex items-center gap-1"><UserCheck size={10}/> Asignar</button>
                        </div>
                    )}
                    {bloqueoLogico && esModoEstricto && estadoBusqueda === 'no_encontrado' && solicitarCambioTipo && (
                        <button onClick={()=>cambiarAccion('INGRESO_AF')} className="bg-white border border-emerald-200 text-emerald-600 px-2 py-0.5 rounded hover:bg-emerald-50 flex items-center gap-1"><Plus size={10}/> Crear como Nuevo</button>
                    )}
                </div>
            )}
            
            {limiteAlcanzado && <div className="bg-red-50 px-6 py-3 border-b border-red-100 flex items-center gap-3 text-red-700"><AlertTriangle size={20} /><p className="font-bold text-sm">Límite de hoja alcanzado.</p></div>}
            
            <div className={`p-8 ${inputsDeshabilitados ? 'opacity-50 pointer-events-none' : ''}`}>
                <div className={`grid grid-cols-1 md:grid-cols-2 gap-6`}>
                    <div className="space-y-4">
                        {!esCajaDesecho && (
                            <>
                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="text-xs font-bold uppercase text-gray-500 flex items-center gap-2">Código Inventario</label>
                                        <label className={`flex items-center gap-1 cursor-pointer select-none ${esDisco ? 'opacity-50 pointer-events-none' : ''}`}>
                                            <input type="checkbox" checked={sinInventario || esDisco} onChange={(e) => handleCheckSinInventario(e.target.checked)} className="w-3 h-3 text-red-600 rounded" disabled={inputsDeshabilitados || esModoEstricto || esDisco} />
                                            <span className="text-[10px] font-bold text-gray-400">Sin Inv.</span>
                                        </label>
                                    </div>
                                    <div className="relative">
                                        <input 
                                            type="text" name="inventario" 
                                            value={sinInventario ? 'S/I' : (form.inventario || '')} 
                                            onChange={(e) => {
                                                setForm(p => ({ ...p, id: undefined }));
                                                setEstadoBusqueda('idle');
                                                handleBusqueda(e.target.value);
                                            }} 
                                            className={`w-full pl-10 pr-4 py-2.5 border rounded-lg outline-none font-mono font-bold uppercase transition-all 
                                            ${estadoBusqueda === 'encontrado' ? 'border-green-500 bg-green-50/30' : 'border-gray-300'} 
                                            ${esNuevoPositivo ? 'border-emerald-500 bg-emerald-50' : ''}
                                            ${sinInventario ? 'bg-gray-100 text-gray-400 italic' : ''} 
                                            ${esErrorBloqueante ? 'border-red-500 bg-red-50' : ''}`} 
                                            placeholder="Ej. RM-SV02" disabled={sinInventario || inputsDeshabilitados || esDisco} 
                                        />
                                        {!esDisco && (
                                            <button onClick={() => ejecutarBusqueda(form.inventario || '', 'inventario')} className="absolute right-3 top-3 text-gray-400 hover:text-blue-500 cursor-pointer" title="Forzar Búsqueda" disabled={inputsDeshabilitados}>
                                                <Search size={18} />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="text-xs font-bold uppercase text-gray-500">Número de Serie</label>
                                        <label className="flex items-center gap-1 cursor-pointer select-none"><input type="checkbox" checked={sinSerie} onChange={(e) => handleCheckSinSerie(e.target.checked)} className="w-3 h-3 text-red-600 rounded" disabled={inputsDeshabilitados || esModoEstricto} /><span className="text-[10px] font-bold text-gray-400">Sin Serie</span></label>
                                    </div>
                                    <input 
                                        type="text" name="serie" 
                                        value={sinSerie ? 'S/S' : (form.serie || '')} 
                                        onChange={handleChange} 
                                        className={`w-full px-4 py-2.5 border rounded-lg outline-none uppercase 
                                        ${estadoBusqueda === 'encontrado' ? 'border-green-500 bg-green-50/30' : 'border-gray-300'} 
                                        ${esNuevoPositivo ? 'border-emerald-500 bg-emerald-50' : ''}
                                        ${sinSerie ? 'bg-gray-100 text-gray-400 italic' : ''}
                                        ${esErrorBloqueante ? 'border-red-500 bg-red-50' : ''}`}
                                        placeholder="S/N" disabled={sinSerie || inputsDeshabilitados} 
                                    />
                                </div>
                            </>
                        )}

                        <div className="flex gap-4">
                            <div className="flex-1">
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Cantidad</label>
                                <input type="number" name="cantidad" value={form.cantidad || 1} onChange={handleChange} min={1} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none" disabled={inputsDeshabilitados} />
                            </div>
                            
                            {(!esDesecho || esDescargo) && (
                                <div className="flex-1">
                                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Estado Físico</label>
                                    {esDescargo ? (
                                        <select name="estado" value={form.estado} onChange={handleChange} disabled={inputsDeshabilitados} className="w-full px-4 py-2.5 border border-red-300 bg-red-50 text-red-800 font-bold rounded-lg outline-none">
                                            <option value="Malo">⚠️ Malo / Dañado</option>
                                            <option value="Para destruir">🔥 Para destruir</option>
                                            <option value="Para la venta">💲 Para la venta</option>
                                        </select>
                                    ) : (
                                        <select name="estado" value={form.estado} onChange={handleChange} disabled={inputsDeshabilitados} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none bg-white">
                                            {esReingreso ? (
                                                <>
                                                    <option value="Reciclado">♻️ Reciclado (Bueno)</option>
                                                    <option value="Malo">⚠️ Malo (Para revisión)</option>
                                                </>
                                            ) : (
                                                <>
                                                    <option value="Nuevo">✨ Nuevo</option>
                                                    <option value="Reciclado">♻️ Reciclado (Bueno)</option>
                                                </>
                                            )}
                                        </select>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Tipo de Equipo</label>
                            {esDesecho ? (
                                <select name="tipo" value={form.tipo || ''} onChange={handleChange} disabled={inputsDeshabilitados} className="w-full px-4 py-2.5 border border-red-300 bg-red-50 rounded-lg outline-none font-bold text-red-700">
                                    <option value="">-- Seleccionar --</option>
                                    <option value="Caja de Desechos">📦 Caja de Desechos</option>
                                    <option value="Periféricos Varios">Periféricos Varios</option>
                                    <option disabled>──────</option>
                                    <option value="Monitor Dañado">Monitor Dañado</option>
                                    <option value="CPU Dañado">CPU Dañado</option>
                                    <option value="Otro">Otro</option>
                                </select>
                            ) : (
                                // 🔥 AQUI ESTÁ EL CAMBIO CLAVE PARA COMPUTADORAS
                                // Si es Clasificación Computadora, mostramos BOTONES para forzar el tipo exacto
                                esComputadora ? (
                                    <div className="grid grid-cols-3 gap-2">
                                        <button 
                                            onClick={() => setForm(p => ({...p, tipo: 'Desktop'}))}
                                            className={`flex flex-col items-center justify-center p-2 border rounded-lg transition-all ${form.tipo === 'Desktop' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                                            disabled={inputsDeshabilitados}
                                        >
                                            <Monitor size={20} />
                                            <span className="text-[10px] font-bold mt-1">Desktop</span>
                                        </button>
                                        <button 
                                            onClick={() => setForm(p => ({...p, tipo: 'Laptop'}))}
                                            className={`flex flex-col items-center justify-center p-2 border rounded-lg transition-all ${form.tipo === 'Laptop' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                                            disabled={inputsDeshabilitados}
                                        >
                                            <Laptop size={20} />
                                            <span className="text-[10px] font-bold mt-1">Laptop</span>
                                        </button>
                                        <button 
                                            onClick={() => setForm(p => ({...p, tipo: 'All in One'}))}
                                            className={`flex flex-col items-center justify-center p-2 border rounded-lg transition-all ${form.tipo === 'All in One' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                                            disabled={inputsDeshabilitados}
                                        >
                                            <Monitor size={20} />
                                            <span className="text-[10px] font-bold mt-1">AIO</span>
                                        </button>
                                    </div>
                                ) : (
                                    <select name="tipo" value={form.tipo || ''} onChange={handleChange} disabled={inputsDeshabilitados} className={`w-full px-4 py-2.5 border rounded-lg outline-none ${estadoBusqueda === 'encontrado' ? 'bg-gray-100 border-gray-200 text-gray-600' : 'border-gray-300'}`}>
                                        <option value="">-- Seleccionar --</option>
                                        {esPeriferico ? (
                                            LISTA_PERIFERICOS.map(t => <option key={t} value={t}>{t}</option>)
                                        ) : (
                                            catalogos.tipos.filter(t => t.clasificacion === form.clasificacion).map(t => <option key={t.id} value={t.nombre}>{t.nombre}</option>)
                                        )}
                                    </select>
                                )
                            )}
                        </div>

                        {!esCajaDesecho && (
                            <>
                                <div>
                                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Marca</label>
                                    <select name="marca" value={form.marca || ''} onChange={handleChange} disabled={inputsDeshabilitados} className={`w-full px-4 py-2.5 border rounded-lg outline-none ${estadoBusqueda === 'encontrado' ? 'bg-gray-100 border-gray-200 text-gray-600' : 'border-gray-300'}`}>
                                        <option value="">-- Seleccionar --</option>
                                        {opcionesMarcas.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}
                                    </select>
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Modelo</label>
                                    {esDesecho ? (
                                        <input name="modelo" placeholder="Opcional" value={form.modelo || ''} onChange={handleChange} className="w-full px-4 py-2.5 border border-gray-300 rounded-lg outline-none disabled:bg-gray-100 disabled:text-gray-400" disabled={esDisco || inputsDeshabilitados} />
                                    ) : (
                                        (agregandoModeloManual || forzarModeloTexto) ? (
                                            <div className="flex gap-2">
                                                <input type="text" value={forzarModeloTexto ? (form.modelo || '') : nuevoModelo} onChange={(e) => forzarModeloTexto ? setForm(p => ({...p, modelo: e.target.value})) : setNuevoModelo(e.target.value)} className="w-full px-4 py-2.5 border border-blue-400 rounded-lg outline-none" placeholder="Descripción del modelo..." autoFocus disabled={inputsDeshabilitados} />
                                                {!forzarModeloTexto && <button onClick={agregarModeloPersonalizado} className="bg-blue-600 text-white px-3 rounded-lg hover:bg-blue-700" disabled={inputsDeshabilitados}>OK</button>}
                                                {!forzarModeloTexto && <button onClick={() => setAgregandoModeloManual(false)} className="text-red-500 px-2 hover:bg-red-50 rounded" disabled={inputsDeshabilitados}><X size={18}/></button>}
                                            </div>
                                        ) : (
                                            <div className="flex gap-2">
                                                <select name="modelo" value={form.modelo || ''} onChange={handleChange} disabled={!form.marca || inputsDeshabilitados} className={`w-full px-4 py-2.5 border rounded-lg outline-none disabled:bg-gray-100 ${estadoBusqueda === 'encontrado' ? 'bg-gray-100 border-gray-200 text-gray-600' : 'border-gray-300'}`}>
                                                    <option value="">-- Seleccionar --</option>
                                                    {modelosFiltrados.length > 0 ? modelosFiltrados.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>) : <option disabled>Sin modelos para este tipo</option>}
                                                </select>
                                                <button onClick={() => setAgregandoModeloManual(true)} disabled={inputsDeshabilitados} className="px-3 bg-gray-100 border border-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-200" title="Manual"><Plus size={16}/></button>
                                            </div>
                                        )
                                    )}
                                </div>

                                {esRAM && (
                                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 animate-in fade-in">
                                            <label className="block text-xs font-bold uppercase text-blue-700 mb-1 flex items-center gap-1">
                                                <Cpu size={14}/> Capacidad Memoria
                                            </label>
                                            <input 
                                                type="text"
                                                placeholder="Ej. 8GB DDR4"
                                                value={(form as any).observaciones || ''} 
                                                onChange={(e) => setForm(p => ({...p, observaciones: e.target.value.toUpperCase()} as any))}
                                                className="w-full px-3 py-2 border border-blue-200 rounded text-sm"
                                            />
                                    </div>
                                )}
                            </>
                        )}
                        
                        {esCajaDesecho && (
                            <div className="bg-gray-50 border border-dashed border-gray-300 p-4 rounded-xl text-center text-sm text-gray-500 flex flex-col items-center justify-center h-40">
                                <Package size={32} className="mb-2 text-gray-400" />
                                <p>No se requieren detalles individuales (Serie/Inv) para este tipo de desecho.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-8 pt-6 border-t border-gray-100 flex justify-between items-center">
                    <div className="text-xs text-gray-500 italic flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                        <span>👤 Registrado por:</span><span className="font-bold text-slate-700 uppercase">{usuarioActual}</span>
                    </div>
                    
                    <button onClick={handleGuardarClick} disabled={inputsDeshabilitados || verificandoGuardado || bloqueoLogico} className={`flex items-center gap-2 text-white px-8 py-3 rounded-lg font-bold shadow-lg transition-all active:scale-95 ${inputsDeshabilitados || bloqueoLogico ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#133848] hover:bg-[#1a4b60]'}`}>
                        {verificandoGuardado ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} {limiteAlcanzado ? 'Límite Alcanzado' : 'Agregar a Lista'}
                    </button>
                </div>
            </div>
        </section>
    );
}
