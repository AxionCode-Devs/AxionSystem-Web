import React, { useMemo } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { type ActivoFijo } from '../data/constantes';
import { LogoIcon } from './Logo';

interface Props {
    listaActivos: any[];
    tipoMovimiento: string;
    cargarParaEditar: (activo: ActivoFijo) => void;
    eliminarDeLista: (id: string) => void;
    idEditando?: string;
    observacionesGlobales: string;
    tituloFirmaIzq: string;
    tituloFirmaDer: string;
    readOnly?: boolean;
    
    // Props dinámicas
    nombreAutorizaRecibe?: string;        
    tecnicoEntregaNombre?: string;        
    tecnicoResponsableNombre?: string;    
    correlativoProp?: number | null;      
    tecnicoEntrega?: string;              
    fechaRegistro?: string;               
    esDesecho?: boolean;                  
    nombreGerente?: string;               
}

const TOTAL_FILAS_TABLA = 25;

export default function TablaImpresion({ 
    listaActivos, tipoMovimiento, cargarParaEditar, eliminarDeLista, idEditando, 
    observacionesGlobales, tituloFirmaIzq, tituloFirmaDer,
    readOnly = false,
    
    // Valores por defecto
    nombreAutorizaRecibe = "",
    tecnicoEntregaNombre = "---",
    tecnicoResponsableNombre = "---",
    correlativoProp = null,
    tecnicoEntrega,
    fechaRegistro,
    esDesecho = false,
    nombreGerente = "" 
}: Props) {
    
    const esModoDesecho = useMemo(() => {
        if (esDesecho) return true;
        if (listaActivos && listaActivos.length > 0) {
            return listaActivos.some(item => 
                item.clasificacion && item.clasificacion.toString().toUpperCase() === 'DESECHO'
            );
        }
        return false;
    }, [esDesecho, listaActivos]);

    const nombreEntregaFinal = tecnicoEntregaNombre !== "---" ? tecnicoEntregaNombre : (tecnicoEntrega || "---");

    // ✅ DETECCIÓN DE REINGRESO
    const esReingreso = tipoMovimiento === 'REINGRESO';

    // 1. CONFIGURACIÓN CABECERA (NOMBRES)
    // Si es Reingreso: Izquierda = Usuario (Entrega) | Derecha = IT (Recibe)
    // Si es Normal: Izquierda = IT (Lleva/Entrega) | Derecha = Usuario (Recibe/Entrega)
    
    const labelIzq = esReingreso ? "Persona Entrega:" : "Creado por:";
    const nombreIzq = esReingreso ? nombreEntregaFinal : tecnicoResponsableNombre;

    const labelDer = esReingreso ? "Recibe:" : "Técnico Entrega:";
    const nombreDer = esReingreso ? tecnicoResponsableNombre : nombreEntregaFinal;

    // 2. CONFIGURACIÓN FIRMAS (ABAJO)
    // Nota: Los títulos de departamentos (tituloFirmaIzq/Der) ya vienen "swapeados" desde Movimientos.tsx si es reingreso.
    // Aquí solo debemos asegurarnos de poner el NOMBRE correcto sobre la línea de firma.
    
    // Izquierda: Si es reingreso, firma el Usuario. Si no, firma el Técnico de Soporte.
    const firmaNombreIzq = esReingreso ? (nombreAutorizaRecibe || "______________________") : (tecnicoResponsableNombre || "______________________");
    
    // Derecha: Si es reingreso, firma el Técnico de Soporte. Si no, firma el Usuario.
    const firmaNombreDer = esReingreso ? (tecnicoResponsableNombre || "______________________") : (nombreAutorizaRecibe || "______________________");


    const fechaParaMostrar = useMemo(() => {
        const fechaBase = fechaRegistro ? new Date(fechaRegistro) : new Date();
        const opcionesFecha: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        const fechaRaw = fechaBase.toLocaleDateString('es-ES', opcionesFecha);
        return fechaRaw.charAt(0).toUpperCase() + fechaRaw.slice(1);
    }, [fechaRegistro]);

    const displayCorrelativo = correlativoProp ? correlativoProp : "--- (Borrador)";
    const displayGerente = nombreGerente || "______________________";

    const itemsVisibles = listaActivos.slice(0, TOTAL_FILAS_TABLA);
    const cantidadFilasVacias = TOTAL_FILAS_TABLA - itemsVisibles.length;
    const arrayVacios = Array.from({ length: cantidadFilasVacias > 0 ? cantidadFilasVacias : 0 });

    if (!listaActivos || listaActivos.length === 0) return null;

    return (
        <div id="area-impresion-oficial">
            
            <div className="bg-white border border-gray-300 mx-auto relative text-black leading-none shadow-lg
                w-[1100px] 
                print:w-full print:h-full 
                print:border-none print:shadow-none print:static
                flex flex-col justify-between p-8 print:p-0"> 
                
                {/* --- HEADER --- */}
                <div className="w-full flex-shrink-0">
                    <div className="flex justify-between items-end border-b border-transparent pb-1">
                        <div className="w-24 h-auto flex items-start justify-center pr-2">
                            <LogoIcon size={52} /> 
                        </div>
                        <div className="text-center flex-1 px-2 mb-1">
                            <h2 className="font-bold text-[12px] uppercase tracking-wide">AXIONCODE ENTERPRISE SUITE - SOLUTIONS S.A. DE C.V.</h2>
                            <h3 className="font-bold text-[12px] uppercase mt-0.5">DEPARTAMENTO DE GESTIÓN Y ACTIVO FIJO</h3>
                            <h1 className="font-bold text-[16px] uppercase mt-2">FORMULARIO DE MOVIMIENTO DE ACTIVO FIJO</h1>
                        </div>
                        <div className="text-right text-[10px] min-w-[150px] space-y-0.5">
                            <div className="flex justify-end items-center gap-2">
                                <span className="">Correlativo:</span>
                                <span className="font-bold text-sm text-blue-900 print:text-black">{displayCorrelativo}</span>
                            </div>
                            <div className="flex justify-end gap-2"><span className="font-bold">San Salvador</span></div>
                            <div className="flex justify-end gap-2"><span>{fechaParaMostrar}</span></div>
                            <div className="pt-1 text-[8px]">Lugar y Fecha de Elaboración</div>
                        </div>
                    </div>

                    <div className="my-2 flex items-center text-[10px] font-bold uppercase">
                        <span className="mr-6">ACCION A REALIZAR:</span>
                        <div className="flex gap-8">
                            {/* ✅ AGREGADO 'REINGRESO' A LA LISTA VISUAL */}
                            {['DESCARGO', 'Asign. a usuario', 'INGRESO_AF', 'PRESTAMO', 'REINGRESO'].map(tipo => {
                                // Mapeo visual vs lógico
                                const tipoReal = tipo === 'Asign. a usuario' ? 'TRASLADO' : tipo;
                                const seleccionado = tipoMovimiento === tipoReal || (esModoDesecho && tipoReal === 'DESCARGO');
                                
                                return (
                                    <div key={tipo} className="flex items-center gap-2">
                                        <span className="text-black font-normal">{tipo === 'INGRESO_AF' ? 'INGRESO AF' : tipo.replace('_', ' ')}</span>
                                        <div className={`w-3 h-3 border border-black rounded-full flex items-center justify-center p-[1px]`}>
                                            {seleccionado && <div className="w-full h-full bg-black rounded-full"></div>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    
                    <div className="flex justify-between items-center border-t border-black pt-0.5 mb-0.5">
                        <div className="text-[9px] uppercase font-bold">DEL SIGUIENTE DETALLE DE BIENES:</div>
                        {esModoDesecho && <div className="text-[9px] uppercase font-bold text-red-600 bg-red-50 px-2 print:text-black print:bg-transparent print:border print:border-black">[ CONTROL DE DESECHOS Y BAJAS ]</div>}
                    </div>
                </div>

                {/* --- CUERPO: TABLA --- */}
                <div className="w-full relative flex-1 border-2 border-black border-b-0">
                    <table className="w-full text-left border-collapse table-fixed">
                        <thead>
                            <tr className="text-[9px] uppercase font-bold text-center h-[18px] bg-gray-300 print:bg-gray-300">
                                <th className="border-b border-r border-black w-[5%] p-0.5">CANT.</th>
                                <th className="border-b border-r border-black w-[14%] p-0.5">Código Inv.</th>
                                <th className="border-b border-r border-black w-[11%] p-0.5">Clasif.</th>
                                <th className="border-b border-r border-black w-[21%] p-0.5">Descripción</th>
                                <th className="border-b border-r border-black w-[10%] p-0.5">Marca</th>
                                <th className="border-b border-r border-black w-[12%] p-0.5">Modelo</th>
                                <th className="border-b border-r border-black w-[16%] p-0.5">Serie</th>
                                <th className="border-b border-black w-[8%] p-0.5">Estado</th>
                                {!readOnly && <th className="w-[4%] border-b border-gray-300 no-print bg-white">Acc.</th>}
                            </tr>
                        </thead>
                        <tbody className="text-[10px]">
                            {itemsVisibles.map((activo, idx) => {
                                const codigo = activo.inventario || activo.codigo_inv || '';
                                const esCaja = activo.tipo === 'Caja de Desechos' || activo.tipo === 'Periféricos Varios';
                                const marcaMostrar = esCaja ? '---' : (activo.marca || '---');
                                const modeloMostrar = esCaja ? '---' : (activo.modelo || '---');

                                return (
                                    <tr key={idx} className="text-center align-middle h-[17px]">
                                        <td className="border-b border-r border-black px-1 truncate font-bold">{activo.cantidad || 1}</td>
                                        <td className="border-b border-r border-black px-1 font-bold truncate">{codigo}</td>
                                        <td className="border-b border-r border-black px-1 uppercase truncate tracking-tight">{activo.clasificacion || ''}</td>
                                        <td className="border-b border-r border-black px-1 text-left truncate">{activo.tipo || ''}</td>
                                        <td className="border-b border-r border-black px-1 truncate">{marcaMostrar}</td>
                                        <td className="border-b border-r border-black px-1 truncate">{modeloMostrar}</td>
                                        <td className="border-b border-r border-black px-1 font-mono truncate">{activo.serie || ''}</td>
                                        <td className="border-b border-black px-1 truncate">{activo.estado || ''}</td>
                                        
                                        {!readOnly && (
                                            <td className="border-b border-gray-200 no-print px-1">
                                                <div className="flex justify-center gap-1">
                                                    <button onClick={() => cargarParaEditar(activo)} className="text-blue-600"><Pencil size={10}/></button>
                                                    <button onClick={() => eliminarDeLista(activo.id)} className="text-red-600"><Trash2 size={10}/></button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}

                            {arrayVacios.map((_, idx) => (
                                <tr key={`vacio-${idx}`} className="text-center align-middle h-[17px]">
                                    <td className="border-r border-transparent">&nbsp;</td>
                                    <td className="border-r border-transparent">&nbsp;</td>
                                    <td className="border-r border-transparent">&nbsp;</td>
                                    <td className="border-r border-transparent">&nbsp;</td>
                                    <td className="border-r border-transparent">&nbsp;</td>
                                    <td className="border-r border-transparent">&nbsp;</td>
                                    <td className="border-r border-transparent">&nbsp;</td>
                                    <td className="">&nbsp;</td>
                                    {!readOnly && <td className="no-print">&nbsp;</td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* --- FOOTER --- */}
                <div className="w-full border-2 border-black text-[10px] mt-0 flex-shrink-0">
                    
                    <div className="border-b-2 border-black flex h-8 items-center px-2">
                        <span className="font-bold uppercase mr-2 text-[9px]">OBSERVACIONES:</span>
                        <span className="font-medium flex-1 truncate uppercase text-[9px]">{observacionesGlobales}</span>
                    </div>
                    
                    {/* ✅ PARTE SUPERIOR DE FIRMAS (Nombres de Responsables) */}
                    <div className="grid grid-cols-2 border-b-2 border-black h-8">
                        <div className="border-r-2 border-black px-2 flex items-center gap-2">
                            <span className="font-bold">{labelIzq}</span>
                            <span className="uppercase truncate font-semibold">{nombreIzq}</span>
                        </div>
                        <div className="px-2 flex items-center gap-2">
                            <span className="font-bold">{labelDer}</span>
                            <span className="uppercase truncate">{nombreDer}</span>
                        </div>
                    </div>

                    {/* ✅ PARTE INFERIOR DE FIRMAS (Departamentos y Líneas de Firma) */}
                    <div className={`grid ${esModoDesecho ? 'grid-cols-3' : 'grid-cols-2'} h-24`}>
                        
                        {/* IZQUIERDA (Quien entrega) */}
                        <div className="border-r-2 border-black flex flex-col relative">
                            <div className="border-b-2 border-black p-1 px-2 font-bold uppercase text-[9px] flex gap-2">
                                <span>AREA QUE ENTREGA:</span>
                                <span className="truncate font-normal">{tituloFirmaIzq}</span>
                            </div>
                            <div className="flex-1"></div>
                            <div className="border-t-2 border-black mx-6 mb-2 text-center pt-1">
                                <div className="font-bold text-[8px]">AUTORIZADO (nombre y firma)</div>
                                <div className="uppercase text-[9px] font-bold">{firmaNombreIzq}</div>
                            </div>
                        </div>

                        {/* DERECHA (Quien recibe) */}
                        <div className={`flex flex-col relative ${esModoDesecho ? 'border-r-2 border-black' : ''}`}>
                            <div className="border-b-2 border-black p-1 px-2 font-bold uppercase text-[9px] flex gap-2">
                                <span>AREA QUE RECIBE:</span>
                                <span className="truncate font-normal">{tituloFirmaDer}</span>
                            </div>
                            <div className="flex-1"></div>
                            <div className="border-t-2 border-black mx-6 mb-2 text-center pt-1">
                                <div className="font-bold text-[8px]">AUTORIZADO (nombre y firma)</div>
                                <div className="uppercase text-[9px] font-bold">{firmaNombreDer}</div>
                            </div>
                        </div>

                        {esModoDesecho && (
                            <div className="flex flex-col relative">
                                <div className="border-b-2 border-black p-1 px-2 font-bold uppercase text-[9px] flex gap-2">
                                    <span>GERENTE DE ÁREA:</span>
                                </div>
                                <div className="flex-1"></div>
                                <div className="border-t-2 border-black mx-6 mb-2 text-center pt-1">
                                    <div className="font-bold text-[8px]">FIRMA Y SELLO</div>
                                    <div className="uppercase text-[9px] font-bold mt-1">{displayGerente}</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="text-[8px] mt-1 font-bold uppercase w-full text-center">
                    NOTA: TODA AUTORIZACION DE DESCARGO DEBERA SER EN BASE AL MANUAL DE EROGACIONES
                </div>
            </div>
            
            <style>{`
                @media print { 
                    @page { size: letter landscape; margin: 0mm; }
                    body * { visibility: hidden; }
                    #area-impresion-oficial, #area-impresion-oficial * { visibility: visible !important; }
                    #area-impresion-oficial {
                        position: fixed !important; top: 0 !important; left: 0 !important;
                        width: 100vw !important; height: 100vh !important; margin: 0 !important;
                        padding: 5mm !important; background-color: white !important;
                        z-index: 999999 !important; overflow: visible !important;
                    }
                    .no-print { display: none !important; } 
                    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } 
                }
            `}</style>
        </div>
    );
}
