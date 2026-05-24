import { LogoIcon } from './Logo';

export interface DatosFicha {
    id?: string;
    correlativo: string;
    nombre: string;
    edificio: string;
    telefono: string;
    usuarioRed: string;
    password?: string;
    ip: string;
    host: string;
    falla: string;
    comentario: string;
    apps: string;
    windows: string;
    fuente: string; 
    fecha: string;
    tecnico_id?: string | null; 
}

interface Props {
    datos: DatosFicha;
}

export default function FichaTecnicaImpresion({ datos }: Props) {
    if (!datos) return null;

    // ESTILOS DE TEXTO:
    // overflow-hidden: CORTA el texto si se pasa, para no romper el diseño.
    // h-full: Obliga al texto a ocupar su caja asignada.
    const textEstilo = "w-full h-full p-2 text-xs uppercase leading-snug break-all whitespace-pre-wrap overflow-hidden font-medium";

    return (
        // CONTENEDOR DE PANTALLA
        <div id="print-area" className="w-full min-h-screen bg-gray-50 flex justify-center items-start py-8 print:p-0 print:m-0 print:bg-white print:w-full print:h-full print:block">
            
            {/* HOJA FÍSICA (TAMAÑO CARTA EXACTO: 215.9mm x 279.4mm) 
                Usamos h-[279mm] FIJO para que siempre ocupe la hoja entera.
            */}
            <div className="w-[215mm] h-[279mm] bg-white p-[8mm] shadow-2xl print:shadow-none print:w-full print:h-[279mm] print:p-[8mm] print:m-0 box-border flex flex-col relative overflow-hidden">
                
                {/* MARCO NEGRO PRINCIPAL (Ocupa el 100% de la hoja interna) */}
                <div className="border-4 border-black w-full h-full flex flex-col">
                    
                    {/* =================================
                        1. HEADER (Altura Fija: 24 = 6rem)
                       ================================= */}
                    <div className="flex border-b-4 border-black h-24 shrink-0">
                        <div className="w-1/4 border-r-2 border-black p-2 flex items-center justify-center">
                             <LogoIcon size={56} />
                        </div>
                        <div className="flex-1 flex flex-col items-center justify-center border-r-2 border-black p-2 text-center">
                            <h1 className="text-3xl font-black uppercase tracking-widest leading-none">Ficha Técnica</h1>
                            <h2 className="text-[10px] font-bold uppercase mt-1 text-gray-600">Soporte Técnico & Mantenimiento</h2>
                        </div>
                        <div className="w-1/4 flex flex-col items-center justify-center bg-gray-50 print:bg-gray-100">
                            <span className="text-xs font-bold uppercase">N° Ficha</span>
                            <span className="text-4xl font-black font-mono tracking-tighter">{datos.correlativo || "---"}</span>
                        </div>
                    </div>

                    {/* =================================
                        2. DATOS USUARIO (Altura Fija Total aprox: ~25%)
                       ================================= */}
                    <div className="bg-gray-200 print:bg-gray-200 border-b-2 border-black p-1 px-4 shrink-0 h-6 flex items-center">
                        <span className="font-black uppercase text-xs">1. Datos del Usuario</span>
                    </div>

                    {/* Fila Nombre */}
                    <div className="flex border-b-2 border-black h-12 shrink-0">
                        <div className="w-36 border-r-2 border-black bg-gray-50 print:bg-gray-50 flex items-center px-3 font-bold text-xs uppercase">
                            Nombre Completo:
                        </div>
                        <div className="flex-1 flex items-center px-3 overflow-hidden">
                            <span className="text-lg font-bold uppercase truncate">{datos.nombre}</span>
                        </div>
                    </div>

                    {/* Fila Edificio y Fecha */}
                    <div className="flex border-b-2 border-black h-10 shrink-0">
                        <div className="w-36 border-r-2 border-black bg-gray-50 print:bg-gray-50 flex items-center px-3 font-bold text-xs uppercase">
                            Edificio / Agencia:
                        </div>
                        <div className="flex-1 border-r-2 border-black flex items-center px-3 text-xs uppercase truncate font-medium">
                            {datos.edificio}
                        </div>
                        <div className="w-20 border-r-2 border-black bg-gray-50 print:bg-gray-50 flex items-center px-1 font-bold text-[10px] uppercase justify-center">
                            Fecha:
                        </div>
                        <div className="w-28 flex items-center justify-center px-1 text-xs font-mono">
                            {datos.fecha}
                        </div>
                    </div>

                    {/* Fila Teléfono y Usuario */}
                    <div className="flex border-b-2 border-black h-10 shrink-0">
                        <div className="w-36 border-r-2 border-black bg-gray-50 print:bg-gray-50 flex items-center px-3 font-bold text-xs uppercase">
                            Teléfono / Ext:
                        </div>
                        <div className="w-1/3 border-r-2 border-black flex items-center px-3 text-xs uppercase font-medium">
                            {datos.telefono}
                        </div>
                        <div className="w-28 border-r-2 border-black bg-gray-50 print:bg-gray-50 flex items-center px-2 font-bold text-xs uppercase justify-center">
                            Usuario Red:
                        </div>
                        <div className="flex-1 flex items-center px-3 text-xs font-bold uppercase">
                            {datos.usuarioRed}
                        </div>
                    </div>

                    {/* Fila Contraseña */}
                    <div className="flex border-b-2 border-black h-10 shrink-0">
                        <div className="w-36 border-r-2 border-black bg-gray-50 print:bg-gray-50 flex items-center px-3 font-bold text-xs uppercase">
                            Contraseña:
                        </div>
                        <div className="flex-1 flex items-center px-3 text-sm font-mono text-gray-700">
                            {datos.password || ''}
                        </div>
                    </div>

                    {/* =================================
                        3. INFORMACIÓN EQUIPO (Altura Fija Total aprox: ~20%)
                       ================================= */}
                    <div className="bg-gray-200 print:bg-gray-200 border-b-2 border-black p-1 px-4 shrink-0 h-6 flex items-center">
                        <span className="font-black uppercase text-xs">2. Información del Equipo</span>
                    </div>

                    <div className="flex border-b-2 border-black h-16 shrink-0">
                        <div className="flex-1 border-r-2 border-black flex flex-col">
                            <div className="bg-gray-50 print:bg-gray-50 px-2 py-0.5 text-[10px] font-bold uppercase border-b border-black h-5">Dirección IP</div>
                            <div className="flex-1 flex items-center justify-center font-mono text-lg font-bold tracking-wider overflow-hidden">
                                {datos.ip}
                            </div>
                        </div>
                        <div className="flex-1 flex flex-col">
                            <div className="bg-gray-50 print:bg-gray-50 px-2 py-0.5 text-[10px] font-bold uppercase border-b border-black h-5">Host Computadora</div>
                            <div className="flex-1 flex items-center justify-center font-mono text-lg font-bold uppercase tracking-wider overflow-hidden">
                                {datos.host}
                            </div>
                        </div>
                    </div>

                    <div className="flex border-b-2 border-black h-10 shrink-0">
                        <div className="w-24 border-r-2 border-black bg-gray-50 print:bg-gray-50 flex items-center px-2 font-bold text-xs uppercase justify-center">
                            Windows:
                        </div>
                        <div className="flex-1 border-r-2 border-black flex items-center px-3 text-xs uppercase font-medium truncate">
                            {datos.windows}
                        </div>
                        <div className="w-14 border-r border-black px-1 font-bold text-[10px] bg-gray-100 print:bg-gray-100 flex items-center justify-center text-center leading-none">
                            Fuente:
                        </div>
                        <div className="w-24 flex items-center justify-center gap-2 px-1">
                            <div className="flex items-center gap-1">
                                <div className="w-3.5 h-3.5 border border-black bg-white flex items-center justify-center p-[1px]">
                                    {datos.fuente === 'SI' && <div className="w-full h-full bg-black print:bg-black" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }} />}
                                </div>
                                <span className="text-[10px] font-bold">SI</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <div className="w-3.5 h-3.5 border border-black bg-white flex items-center justify-center p-[1px]">
                                    {datos.fuente === 'NO' && <div className="w-full h-full bg-black print:bg-black" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }} />}
                                </div>
                                <span className="text-[10px] font-bold">NO</span>
                            </div>
                        </div>
                    </div>

                    {/* =================================
                        4. DIAGNÓSTICO (OCUPA TODO EL RESTO)
                        Usamos h-full en el padre y porcentajes (%) en los hijos
                       ================================= */}
                    <div className="bg-gray-200 print:bg-gray-200 border-b-2 border-black p-1 px-4 shrink-0 h-6 flex items-center">
                        <span className="font-black uppercase text-xs">3. Diagnóstico y Reporte</span>
                    </div>

                    {/* CONTENEDOR FLEXIBLE QUE OCUPA EL RESTO DE LA HOJA */}
                    <div className="flex-1 flex flex-col w-full h-full">
                        
                        {/* AQUÍ ESTÁ LA MAGIA: 
                           Usamos h-[40%] y h-[20%] para dividir el espacio restante EXACTAMENTE 
                           sin importar el contenido.
                        */}

                        {/* 1. FALLA (40% del espacio restante) */}
                        <div className="flex border-b-2 border-black h-[40%] w-full">
                            <div className="w-36 border-r-2 border-black bg-gray-50 print:bg-gray-50 p-2 font-bold text-xs uppercase shrink-0">
                                Problema / Falla:
                            </div>
                            <div className="flex-1 relative overflow-hidden">
                                <div className={textEstilo}>
                                    {datos.falla}
                                </div>
                            </div>
                        </div>

                        {/* 2. COMENTARIOS (40% del espacio restante) */}
                        <div className="flex border-b-2 border-black h-[40%] w-full">
                            <div className="w-36 border-r-2 border-black bg-gray-50 print:bg-gray-50 p-2 font-bold text-xs uppercase shrink-0">
                                Comentarios:
                            </div>
                            <div className="flex-1 relative overflow-hidden">
                                <div className={textEstilo}>
                                    {datos.comentario}
                                </div>
                            </div>
                        </div>

                        {/* 3. APPS (20% del espacio restante - SIEMPRE VISIBLE) */}
                        <div className="flex h-[20%] w-full">
                            <div className="w-36 border-r-2 border-black bg-gray-50 print:bg-gray-50 p-2 font-bold text-xs uppercase flex items-center shrink-0">
                                <span className="relative z-10 text-black print:text-black">Software / Apps:</span>
                            </div>
                            <div className="flex-1 relative overflow-hidden">
                                <div className={textEstilo}>
                                    {datos.apps}
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}
