// ==========================================
// CONSTANTES Y TIPOS (FUSIONADO: Lógica Compañero + Estructura Nuestra)
// =================================================================================

// NOTA: Los datos de TECNICOS, MARCAS, MODELOS y TIPOS ahora vienen del Backend /api/*

export interface ActivoFijo {
    id: string; // UUID (Frontend temporal)
    // ✅ ACTUALIZADO (Lógica Compañero): Agregamos 'Desecho'
    clasificacion: 'Computadora' | 'Periférico' | 'Desecho';
    tipo: string; // Nombre del tipo (ej: 'Laptop')
    // ✅ ACTUALIZADO (Lógica Compañero): Agregamos todos los estados posibles + Para Destruir (Backend)
    estado?: 'Nuevo' | 'Bueno' | 'Malo' | 'Reciclado' | 'Dañado' | 'Para Desecho' | 'Para Destruir'; 
    marca?: string; // Nombre de la marca (ej: 'Dell')
    modelo?: string; // Nombre del modelo (ej: 'Latitude 5420')
    serie: string;
    inventario: string; // Código de inventario (ej: 'RM-SV02')
    tecnico: string; // Nombre del técnico asignado (ej: 'Juan Perez')
    cantidad?: number; // ✅ Propiedad del compañero para control de stock/bajas
}

export const PLANTILLAS_OBSERVACIONES = [
    "SE RECIBE LAPTOP CON DISCO DE 500 GIGAS + 16 DE RAM + FUENTE DE PODER.",
    "ASIGNACION DE LAPTOP NUEVA CON  16 EN RAM + 500 GIGAS EN DISCO + MALETIN + FUENTE DE PODER USUARIO SE COMPROMENTE A CUIDAR Y RESGUARDAR EQUIPO ENTREGADO CON ACCESORIOS (CARGADOR HASTA SU RETORNO  EN LAS MISMA CONDICONES.",
    "CAMBIO POR MEJORA SE RECIBE CON 8 GB DE RAM+500 GB DE HDD.",
    "CAMBIO POR MEJORA SE RECIBE CON 8 GB DE RAM+1T DE HDD.",
    "CAMBIO DE EQUIPO POR MEJORA SE ENTRAGA CON 16 GB DE RAM+500GB DE DISCO +FUENTE DE PODER",
    "CAMBIO DE EQUIPO POR MEJORA SE ENTRAGA CON 16 GB DE RAM+1T DE DISCO +FUENTE DE PODER",
    "Salida de equipo para desecho / destrucción." 
];
