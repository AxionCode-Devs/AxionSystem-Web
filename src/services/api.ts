// ==========================================================================
// CAPA DE SERVICIOS - BASE DE DATOS MOCK LOCAL PERSISTENTE (LOCALSTORAGE)
// ==========================================================================

export const API_URL = '/api';

// ==========================================================================
// 1. INTERFACES
// ==========================================================================

export interface Tecnico { 
    id: string | number; 
    nombre: string; 
    usuario: string; 
    activo: boolean; 
    rol?: string;
    rol_id?: number; 
}

export interface Role { 
    id: number;
    nombre: string;
    permisos: string[];
    descripcion?: string;
}

export interface Marca { id: string | number; nombre: string; }

export interface Modelo { 
    id: string | number; 
    nombre: string; 
    marca: string; 
    tipo_id?: number; 
}

export interface TipoActivo { id: string | number; nombre: string; clasificacion: 'Computadora' | 'Periférico'; }

export interface TecnicoPayload {
    nombre: string;
    usuario: string;
    password?: string; 
    rol?: string; 
    rolId?: string | number; 
}

export interface MovimientoPayload {
    tipo_movimiento: string;
    tecnico_entrega_id: string | number;
    tecnico_recibe_id: string | number | null;
    observaciones: string;
    items: any[];
    autorizado?: string;
}

export interface FiltrosHistorial {
    fechaInicio?: string;
    fechaFin?: string;
    tipo?: string;
    correlativo?: string;
    tecnicoId?: string;
    limit?: number; 
}

export interface FichaTecnica {
    id: number | string;
    correlativo: string;
    fecha_reporte: string;    
    nombre_solicitante: string; 
    edificio: string;        
    falla: string;            
    tecnico_nombre?: string;  
    estado: 'PENDIENTE' | 'FINALIZADO';
    telefono?: string;
    usuario_red?: string;
    ip?: string;
    host?: string;
    windows?: string;
    fuente?: string;
    comentario?: string;
    apps?: string;
}

// ==========================================================================
// 2. SEED DATA - DATOS INICIALES REALISTAS Y DE MARCA NEUTRAL
// ==========================================================================

const SEED_ROLES: Role[] = [
  { id: 1, nombre: 'admin', permisos: ['ver_activos', 'ver_movimientos', 'ver_historial', 'ver_admin', 'ver_inventario'], descripcion: 'Administrador Completo del Sistema' },
  { id: 2, nombre: 'tecnico', permisos: ['ver_activos', 'ver_movimientos', 'ver_historial', 'ver_inventario'], descripcion: 'Personal de Soporte Técnico' },
  { id: 3, nombre: 'recepcion', permisos: ['ver_activos', 'ver_movimientos'], descripcion: 'Recepcionista y Control de Entrada' }
];

const SEED_TECNICOS: Tecnico[] = [
  { id: 1, nombre: 'Técnico 1', usuario: 'tecnico1', activo: true, rol: 'admin', rol_id: 1 },
  { id: 2, nombre: 'Técnico 2', usuario: 'tecnico2', activo: true, rol: 'tecnico', rol_id: 2 },
  { id: 3, nombre: 'Técnico 3', usuario: 'tecnico3', activo: true, rol: 'recepcion', rol_id: 3 }
];

const SEED_MARCAS: Marca[] = [
  { id: 1, nombre: 'Dell' },
  { id: 2, nombre: 'HP' },
  { id: 3, nombre: 'Lenovo' },
  { id: 4, nombre: 'Cisco' },
  { id: 5, nombre: 'Epson' }
];

const SEED_TIPOS: TipoActivo[] = [
  { id: 1, nombre: 'Laptop', clasificacion: 'Computadora' },
  { id: 2, nombre: 'Desktop', clasificacion: 'Computadora' },
  { id: 3, nombre: 'Monitor', clasificacion: 'Periférico' },
  { id: 4, nombre: 'Impresora', clasificacion: 'Periférico' },
  { id: 5, nombre: 'Switch', clasificacion: 'Periférico' }
];

const SEED_MODELOS: Modelo[] = [
  { id: 1, nombre: 'OptiPlex 7090', marca: 'Dell', tipo_id: 2 },
  { id: 2, nombre: 'EliteBook 840 G8', marca: 'HP', tipo_id: 1 },
  { id: 3, nombre: 'ThinkPad T14', marca: 'Lenovo', tipo_id: 1 },
  { id: 4, nombre: 'Catalyst 2960', marca: 'Cisco', tipo_id: 5 },
  { id: 5, nombre: 'L3250', marca: 'Epson', tipo_id: 4 }
];

const SEED_ACTIVOS = [
  {
    id: 'ACT-001',
    codigo_barras: '123456789012',
    numero_serie: 'SNDEL7090X1',
    modelo_id: 1,
    modelo_nombre: 'OptiPlex 7090',
    marca_nombre: 'Dell',
    tipo_nombre: 'Desktop',
    tipo_activo: 'Desktop',
    estado: 'EXCELENTE',
    ubicacion: 'Soporte Técnico - Taller',
    observaciones: 'Equipo de diagnóstico principal',
    usuario_asignado: 'Técnico 1',
    fecha_ingreso: '2026-01-10'
  },
  {
    id: 'ACT-002',
    codigo_barras: '123456789023',
    numero_serie: 'SNHP840G8Y2',
    modelo_id: 2,
    modelo_nombre: 'EliteBook 840 G8',
    marca_nombre: 'HP',
    tipo_nombre: 'Laptop',
    tipo_activo: 'Laptop',
    estado: 'BUENO',
    ubicacion: 'Soporte Técnico - Móvil',
    observaciones: 'Asignado para soporte de campo',
    usuario_asignado: 'Técnico 2',
    fecha_ingreso: '2026-02-15'
  },
  {
    id: 'ACT-003',
    codigo_barras: '123456789034',
    numero_serie: 'SNLNVT14Z3',
    modelo_id: 3,
    modelo_nombre: 'ThinkPad T14',
    marca_nombre: 'Lenovo',
    tipo_nombre: 'Laptop',
    tipo_activo: 'Laptop',
    estado: 'EXCELENTE',
    ubicacion: 'Recepción Central',
    observaciones: 'Puesto de registro inicial',
    usuario_asignado: 'Técnico 3',
    fecha_ingreso: '2026-03-01'
  }
];

const SEED_FICHAS: FichaTecnica[] = [
  {
    id: 1,
    correlativo: 'FT-2026-0001',
    fecha_reporte: '2026-05-20',
    nombre_solicitante: 'Persona 1',
    edificio: 'Edificio Central - Piso 2',
    falla: 'Pantalla parpadea y equipo se calienta intermitentemente',
    tecnico_nombre: 'Técnico 2',
    estado: 'PENDIENTE',
    telefono: '7890-1234',
    usuario_red: 'persona1',
    ip: '192.168.10.45',
    host: 'PC-PERSONA1',
    windows: 'Windows 11 Pro',
    fuente: 'Usuarios',
    comentario: 'Se agendó revisión física del disipador térmico y limpieza interna.',
    apps: 'Office, Antivirus'
  },
  {
    id: 2,
    correlativo: 'FT-2026-0002',
    fecha_reporte: '2026-05-21',
    nombre_solicitante: 'Persona 2',
    edificio: 'Edificio Norte - Piso 1',
    falla: 'Impresora Epson L3250 no conecta por red wifi',
    tecnico_nombre: 'Técnico 1',
    estado: 'FINALIZADO',
    telefono: '7540-4321',
    usuario_red: 'persona2',
    ip: '192.168.12.88',
    host: 'PC-PERSONA2',
    windows: 'Windows 10 Pro',
    fuente: 'Usuarios',
    comentario: 'Se reconfiguró la red inalámbrica en la impresora. Funcionando correctamente.',
    apps: 'Drivers Epson'
  }
];

const SEED_MOVIMIENTOS = [
  {
    id: 1,
    tipo_movimiento: 'ENTREGA',
    fecha: '2026-05-10T16:00:00.000Z',
    tecnico_entrega: 'Técnico 1',
    tecnico_recibe: 'Técnico 2',
    observaciones: 'Asignación de laptop de diagnóstico portátil',
    items: [
      {
        activo_id: 'ACT-002',
        numero_serie: 'SNHP840G8Y2',
        modelo: 'EliteBook 840 G8',
        marca: 'HP',
        tipo: 'Laptop'
      }
    ]
  }
];

const SEED_ACTAS = [
  {
    id: 1,
    nombre: 'Acta de Recepción de Laptops 2026',
    fecha: '2026-04-12',
    activa: true,
    documento: 'recepcion_laptops.pdf',
    items: ['ACT-002', 'ACT-003']
  }
];

// ==========================================================================
// Helper para interactuar con LocalStorage de forma resiliente e instantánea
// ==========================================================================
const getLocalCollection = <T>(key: string, seed: T[]): T[] => {
  const data = localStorage.getItem(`axionsystem_${key}`);
  if (!data) {
    localStorage.setItem(`axionsystem_${key}`, JSON.stringify(seed));
    return seed;
  }
  try {
    return JSON.parse(data);
  } catch (e) {
    localStorage.setItem(`axionsystem_${key}`, JSON.stringify(seed));
    return seed;
  }
};

const saveLocalCollection = <T>(key: string, data: T[]) => {
  localStorage.setItem(`axionsystem_${key}`, JSON.stringify(data));
};

// ==========================================================================
// 3. OPERACIONES MOCK
// ==========================================================================

const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

// --- CATÁLOGOS ---
export const getTecnicos = async (queryParams?: string): Promise<Tecnico[]> => {
  await delay();
  let list = getLocalCollection('tecnicos', SEED_TECNICOS);
  if (queryParams) {
    // Simular filtros
    const params = new URLSearchParams(queryParams);
    const activo = params.get('activo');
    if (activo !== null) {
      const boolVal = activo === 'true';
      list = list.filter(t => t.activo === boolVal);
    }
  }
  return list;
};

export const getMarcas = async (): Promise<Marca[]> => {
  await delay();
  return getLocalCollection('marcas', SEED_MARCAS);
};

export const getTipos = async (): Promise<TipoActivo[]> => {
  await delay();
  return getLocalCollection('tipos', SEED_TIPOS);
};

export const getModelos = async (marcaId?: string | number): Promise<Modelo[]> => {
  await delay();
  let list = getLocalCollection('modelos', SEED_MODELOS);
  if (marcaId !== undefined && marcaId !== null && String(marcaId).trim() !== '') {
    const marcas = getLocalCollection('marcas', SEED_MARCAS);
    const idStr = String(marcaId).trim();
    
    // Buscar por ID primero, luego por nombre (para mayor compatibilidad)
    const targetMarca = marcas.find(m => m.id.toString() === idStr) 
                     || marcas.find(m => m.nombre.toLowerCase() === idStr.toLowerCase());
    
    if (targetMarca) {
      // Filtrar modelos cuya marca coincide por nombre O por ID de marca
      list = list.filter(m => 
        m.marca.toLowerCase() === targetMarca.nombre.toLowerCase() ||
        (m as any).marca_id?.toString() === targetMarca.id.toString()
      );
    } else {
      // Si no se encontró la marca por ID ni nombre, devolver lista vacía
      list = [];
    }
  }
  return list;
};

// --- ROLES ---
export const getRoles = async (): Promise<Role[]> => {
  await delay();
  return getLocalCollection('roles', SEED_ROLES);
};

export const createRole = async (payload: { nombre: string, permisos: string[], descripcion?: string }): Promise<Role> => {
  await delay();
  const list = getLocalCollection('roles', SEED_ROLES);
  const newRole: Role = {
    id: list.length > 0 ? Math.max(...list.map(r => r.id)) + 1 : 1,
    nombre: payload.nombre,
    permisos: payload.permisos,
    descripcion: payload.descripcion
  };
  list.push(newRole);
  saveLocalCollection('roles', list);
  return newRole;
};

export const updateRole = async (id: number, payload: { nombre: string, permisos: string[], descripcion?: string }): Promise<Role> => {
  await delay();
  const list = getLocalCollection('roles', SEED_ROLES);
  const idx = list.findIndex(r => r.id === id);
  if (idx === -1) throw new Error('Role no encontrado');
  list[idx] = { ...list[idx], ...payload };
  saveLocalCollection('roles', list);
  return list[idx];
};

export const deleteRole = async (id: number): Promise<void> => {
  await delay();
  let list = getLocalCollection('roles', SEED_ROLES);
  list = list.filter(r => r.id !== id);
  saveLocalCollection('roles', list);
};

// --- TÉCNICOS Y MARCAS ---
export const createTecnico = async (payload: TecnicoPayload): Promise<Tecnico> => { 
  await delay();
  const list = getLocalCollection('tecnicos', SEED_TECNICOS);
  const newT: Tecnico = {
    id: list.length > 0 ? Math.max(...list.map(t => Number(t.id))) + 1 : 1,
    nombre: payload.nombre,
    usuario: payload.usuario,
    activo: true,
    rol: payload.rol || 'tecnico',
    rol_id: Number(payload.rolId) || 2
  };
  list.push(newT);
  saveLocalCollection('tecnicos', list);
  return newT;
};

export const updateTecnico = async (id: string | number, payload: TecnicoPayload): Promise<Tecnico> => { 
  await delay();
  const list = getLocalCollection('tecnicos', SEED_TECNICOS);
  const idx = list.findIndex(t => t.id.toString() === id.toString());
  if (idx === -1) throw new Error('Técnico no encontrado');
  list[idx] = {
    ...list[idx],
    nombre: payload.nombre,
    usuario: payload.usuario,
    rol: payload.rol || list[idx].rol,
    rol_id: Number(payload.rolId) || list[idx].rol_id
  };
  saveLocalCollection('tecnicos', list);
  return list[idx];
};

export const deleteTecnico = async (id: string | number): Promise<void> => { 
  await delay();
  const list = getLocalCollection('tecnicos', SEED_TECNICOS);
  const idx = list.findIndex(t => t.id.toString() === id.toString());
  if (idx !== -1) {
    list[idx].activo = false; // Soft delete
    saveLocalCollection('tecnicos', list);
  }
};

export const activateTecnico = async (id: string | number): Promise<Tecnico> => {
  await delay();
  const list = getLocalCollection('tecnicos', SEED_TECNICOS);
  const idx = list.findIndex(t => t.id.toString() === id.toString());
  if (idx === -1) throw new Error('Técnico no encontrado');
  list[idx].activo = true;
  saveLocalCollection('tecnicos', list);
  return list[idx];
};

export const createMarca = async (nombre: string): Promise<Marca> => { 
  await delay();
  const list = getLocalCollection('marcas', SEED_MARCAS);
  const newM: Marca = {
    id: list.length > 0 ? Math.max(...list.map(m => Number(m.id))) + 1 : 1,
    nombre
  };
  list.push(newM);
  saveLocalCollection('marcas', list);
  return newM;
};

export const deleteMarca = async (id: string | number): Promise<void> => { 
  await delay();
  let list = getLocalCollection('marcas', SEED_MARCAS);
  list = list.filter(m => m.id.toString() !== id.toString());
  saveLocalCollection('marcas', list);
};

export const createModelo = async (data: {nombre: string, marcaId: string | number, tipoId: string | number}): Promise<Modelo> => {
  await delay();
  const list = getLocalCollection('modelos', SEED_MODELOS);
  const marcas = getLocalCollection('marcas', SEED_MARCAS);
  const targetMarca = marcas.find(m => m.id.toString() === data.marcaId.toString());
  
  const newMod: Modelo = {
    id: list.length > 0 ? Math.max(...list.map(m => Number(m.id))) + 1 : 1,
    nombre: data.nombre,
    marca: targetMarca ? targetMarca.nombre : 'Genérica',
    tipo_id: Number(data.tipoId)
  };
  list.push(newMod);
  saveLocalCollection('modelos', list);
  return newMod;
};

export const deleteModelo = async (id: string | number): Promise<void> => {
  await delay();
  let list = getLocalCollection('modelos', SEED_MODELOS);
  list = list.filter(m => m.id.toString() !== id.toString());
  saveLocalCollection('modelos', list);
};

// --- ACTIVOS Y GESTIÓN ---
export const getActivos = async (params?: any): Promise<any[]> => {
  await delay();
  let list = getLocalCollection('activos', SEED_ACTIVOS);
  
  // Normalizar campos: asegurar que tanto los campos nuevos como los viejos estén disponibles
  list = list.map((a: any) => ({
    ...a,
    // Normalizar tipo
    tipo_activo: a.tipo_activo || a.tipo_nombre || 'Equipo',
    tipo_nombre: a.tipo_nombre || a.tipo_activo || 'Equipo',
    // Normalizar codigo de inventario (VistaConsulta usa codigo_inv, los activos del seed usan codigo_barras)
    codigo_inv: a.codigo_inv || a.codigo_barras || '',
    codigo_barras: a.codigo_barras || a.codigo_inv || '',
    // Normalizar serie (VistaConsulta usa serie, los activos del seed usan numero_serie)
    serie: a.serie || a.numero_serie || '',
    numero_serie: a.numero_serie || a.serie || '',
    // Normalizar marca y modelo
    marca: a.marca || a.marca_nombre || '',
    modelo: a.modelo || a.modelo_nombre || '',
  }));
  
  if (params) {
    if (params.q) {
      const term = params.q.toLowerCase();
      list = list.filter(a => 
        a.id.toLowerCase().includes(term) ||
        a.numero_serie.toLowerCase().includes(term) ||
        a.codigo_barras.toLowerCase().includes(term) ||
        a.usuario_asignado?.toLowerCase().includes(term) ||
        a.ubicacion?.toLowerCase().includes(term)
      );
    }
    if (params.tipo_id) {
      // Filtrar por tipo
      const tipos = getLocalCollection('tipos', SEED_TIPOS);
      const targetTipo = tipos.find(t => t.id.toString() === params.tipo_id.toString());
      if (targetTipo) {
        list = list.filter((a: any) => a.tipo_nombre?.toLowerCase() === targetTipo.nombre.toLowerCase() || a.tipo_activo?.toLowerCase() === targetTipo.nombre.toLowerCase());
      }
    }
  }
  return list;
};

export const guardarActivo = async (activo: any): Promise<any> => { 
  await delay();
  const list = getLocalCollection('activos', SEED_ACTIVOS);
  
  // Buscar nombres correspondientes
  const modelos = getLocalCollection('modelos', SEED_MODELOS);
  const marcas = getLocalCollection('marcas', SEED_MARCAS);
  const tipos = getLocalCollection('tipos', SEED_TIPOS);
  
  const mod = modelos.find(m => m.id.toString() === activo.modelo_id?.toString());
  const tipo = mod ? tipos.find(t => t.id === mod.tipo_id) : null;
  
  const finalActivo = {
    id: activo.id || `ACT-${String(list.length + 1).padStart(3, '0')}`,
    codigo_barras: activo.codigo_barras || '',
    numero_serie: activo.numero_serie || '',
    modelo_id: Number(activo.modelo_id),
    modelo_nombre: mod ? mod.nombre : 'Modelo Genérico',
    marca_nombre: mod ? mod.marca : 'Marca Genérica',
    tipo_nombre: tipo ? tipo.nombre : 'Tipo Genérico',
    tipo_activo: tipo ? tipo.nombre : 'Tipo Genérico',
    estado: activo.estado || 'EXCELENTE',
    ubicacion: activo.ubicacion || 'Soporte Técnico',
    observaciones: activo.observaciones || '',
    usuario_asignado: activo.usuario_asignado || 'Sin Asignar',
    fecha_ingreso: activo.fecha_ingreso || new Date().toISOString().split('T')[0]
  };
  
  (list as any[]).push(finalActivo);
  saveLocalCollection('activos', list);
  return finalActivo;
};

export const updateActivo = async (id: string, data: any): Promise<any> => {
  await delay();
  const list = getLocalCollection('activos', SEED_ACTIVOS);
  const idx = list.findIndex(a => a.id.toString() === id.toString());
  if (idx === -1) throw new Error('Activo no encontrado');
  
  const modelos = getLocalCollection('modelos', SEED_MODELOS);
  const tipos = getLocalCollection('tipos', SEED_TIPOS);
  const mod = modelos.find(m => m.id.toString() === data.modelo_id?.toString());
  const tipo = mod ? tipos.find(t => t.id === mod.tipo_id) : null;

  list[idx] = {
    ...list[idx],
    ...data,
    modelo_nombre: mod ? mod.nombre : list[idx].modelo_nombre,
    marca_nombre: mod ? mod.marca : list[idx].marca_nombre,
    tipo_nombre: tipo ? tipo.nombre : list[idx].tipo_nombre,
  };
  saveLocalCollection('activos', list);
  return list[idx];
};

// --- MOVIMIENTOS ---
export const crearMovimiento = async (payload: MovimientoPayload) => {
  await delay();
  const list = getLocalCollection('movimientos', SEED_MOVIMIENTOS);
  const activos = getLocalCollection('activos', SEED_ACTIVOS);
  const tecnicos = getLocalCollection('tecnicos', SEED_TECNICOS);
  
  const entrega = tecnicos.find(t => t.id.toString() === payload.tecnico_entrega_id?.toString());
  const recibe = payload.tecnico_recibe_id ? tecnicos.find(t => t.id.toString() === payload.tecnico_recibe_id?.toString()) : null;
  
  const itemsMapeados = payload.items.map(item => {
    // Actualizar ubicación/usuario en la tabla de activos para que la demo fluya
    const actIdx = activos.findIndex(a => a.id === item.activo_id || a.numero_serie === item.numero_serie);
    const originalActivo = actIdx !== -1 ? activos[actIdx] : null;
    if (actIdx !== -1) {
      if (payload.tipo_movimiento === 'ENTREGA') {
        activos[actIdx].usuario_asignado = recibe ? recibe.nombre : 'Usuario Externo';
        activos[actIdx].ubicacion = recibe ? `Asignado - ${recibe.nombre}` : 'Asignado';
      } else if (payload.tipo_movimiento === 'DEVOLUCION') {
        activos[actIdx].usuario_asignado = 'Soporte Técnico';
        activos[actIdx].ubicacion = 'Taller (Soporte Técnico)';
        activos[actIdx].estado = item.estado_retorno || activos[actIdx].estado;
      }
    }
    return {
      activo_id: item.activo_id || (originalActivo ? originalActivo.id : ''),
      numero_serie: item.numero_serie || (originalActivo ? originalActivo.numero_serie : ''),
      serie: item.numero_serie || (originalActivo ? originalActivo.numero_serie : ''),
      codigo_inv: item.codigo_barras || (originalActivo ? originalActivo.codigo_barras : ''),
      inventario: item.codigo_barras || (originalActivo ? originalActivo.codigo_barras : ''),
      modelo: item.modelo_nombre || item.modelo || (originalActivo ? originalActivo.modelo_nombre : 'Modelo'),
      marca: item.marca_nombre || item.marca || (originalActivo ? originalActivo.marca_nombre : 'Marca'),
      tipo: item.tipo_nombre || item.tipo || (originalActivo ? originalActivo.tipo_nombre : 'Tipo'),
      clasificacion: item.tipo_nombre || item.tipo || (originalActivo ? originalActivo.tipo_nombre : 'Tipo'),
      estado: item.estado || (originalActivo ? originalActivo.estado : 'EXCELENTE')
    };
  });
  
  saveLocalCollection('activos', activos); // Salvar estados de activos modificados!
  
  const nextId = list.length > 0 ? Math.max(...list.map((m: any) => Number(m.id))) + 1 : 1;
  const nextCorr = list.length > 0 ? Math.max(...list.map((m: any) => Number(m.correlativo || m.id))) + 1 : 1;
  
  const newMov = {
    id: nextId,
    correlativo: nextCorr,
    tipo_movimiento: payload.tipo_movimiento,
    fecha: new Date().toISOString(),
    tecnico_entrega: entrega ? entrega.nombre : 'Admin',
    tecnico_recibe: recibe ? recibe.nombre : payload.autorizado || 'Usuario Final',
    observaciones: payload.observaciones,
    items: itemsMapeados,
    items_json: itemsMapeados
  };
  
  list.push(newMov);
  saveLocalCollection('movimientos', list);
  return newMov;
};

export const getHistorialMovimientos = async (filtros: FiltrosHistorial) => {
  await delay();
  let list = getLocalCollection('movimientos', SEED_MOVIMIENTOS);
  
  // Normalizar items_json, items y correlativo para compatibilidad
  list = list.map((m: any) => {
    const rawItems = m.items || (m as any).items_json || [];
    const normalizedItems = rawItems.map((item: any) => ({
      activo_id: item.activo_id,
      numero_serie: item.numero_serie || item.serie,
      serie: item.serie || item.numero_serie,
      codigo_inv: item.codigo_inv || item.inventario || item.activo_id,
      inventario: item.inventario || item.codigo_inv || item.activo_id,
      modelo: item.modelo || item.modelo_nombre || 'Modelo',
      marca: item.marca || item.marca_nombre || 'Marca',
      tipo: item.tipo || item.tipo_nombre || 'Tipo',
      clasificacion: item.clasificacion || item.tipo || item.tipo_nombre || 'Tipo',
      estado: item.estado || 'BUENO'
    }));
    return {
      ...m,
      correlativo: m.correlativo || m.id,
      items_json: normalizedItems,
      items: normalizedItems
    };
  });

  if (filtros.fechaInicio) {
    list = list.filter((m: any) => new Date(m.fecha) >= new Date(filtros.fechaInicio!));
  }
  if (filtros.fechaFin) {
    list = list.filter((m: any) => new Date(m.fecha) <= new Date(filtros.fechaFin! + 'T23:59:59'));
  }
  if (filtros.tipo) {
    list = list.filter((m: any) => m.tipo_movimiento === filtros.tipo);
  }
  if (filtros.correlativo) {
    list = list.filter((m: any) => m.correlativo.toString() === filtros.correlativo);
  }
  if (filtros.tecnicoId) {
    const tecnicos = getLocalCollection('tecnicos', SEED_TECNICOS);
    const target = tecnicos.find(t => t.id.toString() === filtros.tecnicoId?.toString());
    if (target) {
      list = list.filter((m: any) => m.tecnico_entrega === target.nombre || m.tecnico_recibe === target.nombre);
    }
  }
  return list;
};

export const getAniosDisponibles = async (): Promise<number[]> => {
  return [2024, 2025, 2026];
};

export const getEstadisticasMovimientos = async (): Promise<{year: number, total: number}[]> => {
  const list = getLocalCollection('movimientos', SEED_MOVIMIENTOS);
  const years = [2024, 2025, 2026];
  return years.map(y => {
    const count = list.filter(m => new Date(m.fecha).getFullYear() === y).length;
    return { year: y, total: count || 2 }; // Añadir base para gráficos
  });
};

// --- GESTIÓN DE FICHAS TÉCNICAS (SOPORTE) ---
export const getFichasTecnicas = async (): Promise<FichaTecnica[]> => {
  await delay();
  return getLocalCollection('fichas', SEED_FICHAS);
};

export const getUltimoCorrelativo = async (): Promise<{ correlativo: string }> => {
  const list = getLocalCollection('fichas', SEED_FICHAS);
  const lastIndex = list.length;
  const nextNum = lastIndex + 1;
  return { correlativo: `FT-2026-${String(nextNum).padStart(4, '0')}` };
};

export const updateEstadoFicha = async (id: string | number, nuevoEstado: string) => {
  await delay();
  const list = getLocalCollection('fichas', SEED_FICHAS);
  const idx = list.findIndex(f => f.id.toString() === id.toString());
  if (idx !== -1) {
    list[idx].estado = nuevoEstado as any;
    saveLocalCollection('fichas', list);
  }
  return list[idx];
};

export const createFicha = async (payload: any) => {
  await delay();
  const list = getLocalCollection('fichas', SEED_FICHAS);
  const nextCorrelativo = await getUltimoCorrelativo();
  
  const tecnicos = getLocalCollection('tecnicos', SEED_TECNICOS);
  const tecnico = payload.tecnico_id ? tecnicos.find(t => t.id.toString() === payload.tecnico_id.toString()) : null;
  
  const newFicha: FichaTecnica = {
    id: list.length > 0 ? Math.max(...list.map(f => Number(f.id))) + 1 : 1,
    correlativo: nextCorrelativo.correlativo,
    fecha_reporte: new Date().toISOString().split('T')[0],
    nombre_solicitante: payload.nombre_solicitante || 'Usuario General',
    edificio: payload.edificio || 'Edificio Principal',
    falla: payload.falla || 'Falla reporte básico',
    tecnico_nombre: tecnico ? tecnico.nombre : (payload.tecnico_nombre || 'Sin Asignar'),
    estado: 'PENDIENTE',
    telefono: payload.telefono || '',
    usuario_red: payload.usuario_red || '',
    ip: payload.ip || '192.168.1.1',
    host: payload.host || 'DESKTOP-GENERIC',
    windows: payload.windows || 'Windows 11',
    comentario: payload.comentario || '',
    apps: payload.apps || ''
  };
  
  list.push(newFicha);
  saveLocalCollection('fichas', list);
  return newFicha;
};

// --- GESTIÓN DE INVENTARIO ---
export const uploadInventario = async (data: FormData | { items: any[] }): Promise<any> => {
  await delay(500);
  const activos = getLocalCollection('activos', SEED_ACTIVOS);
  let itemsToInsert: any[] = [];
  
  if (data instanceof FormData) {
    // Leer los datos reales enviados desde VistaCarga
    const datosStr = data.get('datos') as string;
    if (datosStr) {
      try {
        const parsed = JSON.parse(datosStr);
        itemsToInsert = parsed.items || [];
      } catch (e) {
        console.error('Error parsing FormData datos:', e);
        itemsToInsert = [];
      }
    }
  } else {
    itemsToInsert = data.items || [];
  }

  const inserted = itemsToInsert.map((item, index) => {
    // Los items de VistaCarga tienen: marca, modelo, tipo, serie, inventario, estado, subTipo
    const tipoNombre = item.tipo || item.tipo_activo || item.tipo_nombre || 'Equipo';
    const marcaNombre = item.marca || item.marca_nombre || 'Genérica';
    const modeloNombre = item.modelo || item.modelo_nombre || 'S/M';
    const codigoInv = item.inventario || item.codigo_barras || item.codigo_inv || `INV-${String(activos.length + index + 1).padStart(4, '0')}`;
    const numSerie = item.serie || item.numero_serie || `SER-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    
    return {
      id: `ACT-${String(activos.length + index + 1).padStart(3, '0')}`,
      // Campos de identificación - presentes en ambos formatos
      codigo_barras: codigoInv,
      codigo_inv: codigoInv,
      numero_serie: numSerie,
      serie: numSerie,
      modelo_id: 1,
      modelo_nombre: modeloNombre,
      modelo: modeloNombre,
      marca_nombre: marcaNombre,
      marca: marcaNombre,
      tipo_nombre: tipoNombre,
      tipo_activo: tipoNombre,
      // Estado y metadatos
      estado: item.estado || 'Nuevo',
      ubicacion: item.ubicacion || 'Bodega General',
      observaciones: item.observaciones || '',
      usuario_asignado: 'Sin Asignar',
      fecha_ingreso: new Date().toISOString().split('T')[0]
    };
  });
  
  const updatedActivos = [...activos, ...inserted];
  saveLocalCollection('activos', updatedActivos);
  return { success: true, count: inserted.length };
};

export const buscarActivosInventario = async (termino: string): Promise<any[]> => {
  await delay(100);
  return getActivos({ q: termino });
};

export const getListaActas = async (): Promise<any[]> => {
  await delay();
  return getLocalCollection('actas', SEED_ACTAS);
};

export const crearActa = async (formData: FormData): Promise<any> => {
  await delay(500);
  const list = getLocalCollection('actas', SEED_ACTAS);
  const nombre = formData.get('nombre') as string || 'Nueva Acta de Lote';
  const newActa = {
    id: list.length > 0 ? Math.max(...list.map(a => a.id)) + 1 : 1,
    nombre,
    fecha: new Date().toISOString().split('T')[0],
    activa: true,
    documento: 'acta_digitalizada.pdf',
    items: ['ACT-001']
  };
  list.push(newActa);
  saveLocalCollection('actas', list);
  return newActa;
};

export const getItemsPorActa = async (id: number): Promise<any[]> => {
  await delay();
  const actas = getLocalCollection('actas', SEED_ACTAS);
  const target = actas.find(a => a.id === id);
  if (!target) return [];
  
  const activos = getLocalCollection('activos', SEED_ACTIVOS);
  return activos.filter(a => target.items.includes(a.id));
};

export const getDownloadUrl = (id: number): string => {
  // Simular la URL de descarga para visuales de PDF
  return `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`;
};

export const procesarDestruccion = async (payload: { ids: string[], actaId: string }): Promise<any> => {
  await delay(800);
  const activos = getLocalCollection('activos', SEED_ACTIVOS);
  
  // Cambiar el estado de los activos a "DESTRUIDO"
  payload.ids.forEach(id => {
    const idx = activos.findIndex(a => a.id === id);
    if (idx !== -1) {
      activos[idx].estado = 'BAJA / DESTRUIDO';
      activos[idx].ubicacion = 'Área de Desecho';
      activos[idx].usuario_asignado = 'Ninguno';
    }
  });
  saveLocalCollection('activos', activos);
  return { success: true };
};

// --- AUTOCOMPLETADO Y VALIDACIÓN MOCK ---
export const buscarActivoUnico = async (termino: string): Promise<any> => {
  if (!termino || termino.trim().length < 3) return null;
  await delay(100);
  const list = getLocalCollection('activos', SEED_ACTIVOS);
  const term = termino.toLowerCase();
  const match = list.find((a: any) => 
    // Buscar por todos los alias de campo posibles
    (a.numero_serie || '').toLowerCase().includes(term) ||
    (a.serie || '').toLowerCase().includes(term) ||
    (a.codigo_barras || '').toLowerCase().includes(term) ||
    (a.codigo_inv || '').toLowerCase().includes(term) ||
    a.id.toLowerCase() === term
  ) as any;
  if (!match) return null;
  
  // Retornar el activo con todos los campos normalizados para que FormularioMovimiento los lea bien
  return {
    ...match,
    codigo_inv: match.codigo_inv || match.codigo_barras || '',
    codigo_barras: match.codigo_barras || match.codigo_inv || '',
    serie: match.serie || match.numero_serie || '',
    numero_serie: match.numero_serie || match.serie || '',
    tipo_activo: match.tipo_activo || match.tipo_nombre || match.tipo || 'Equipo',
    tipo: match.tipo || match.tipo_activo || match.tipo_nombre || 'Equipo',
    marca: match.marca || match.marca_nombre || '',
    marca_nombre: match.marca_nombre || match.marca || '',
    modelo: match.modelo || match.modelo_nombre || '',
    modelo_nombre: match.modelo_nombre || match.modelo || '',
  };
};

export const verificarConflictosCarga = async (items: any[]): Promise<any[]> => {
  await delay();
  const activos = getLocalCollection('activos', SEED_ACTIVOS);
  const conflictos: any[] = [];
  
  items.forEach(item => {
    const serieExiste = activos.some(a => a.numero_serie.toLowerCase() === item.numero_serie?.toLowerCase());
    const barraExiste = item.codigo_barras ? activos.some(a => a.codigo_barras.toLowerCase() === item.codigo_barras?.toLowerCase()) : false;
    
    if (serieExiste || barraExiste) {
      conflictos.push({
        ...item,
        conflict: true,
        reason: serieExiste ? 'Número de serie ya registrado' : 'Código de barras duplicado'
      });
    }
  });
  return conflictos;
};

export const eliminarActa = async (id: number | string): Promise<any> => {
  await delay();
  let list = getLocalCollection('actas', SEED_ACTAS);
  list = list.filter(a => a.id.toString() !== id.toString());
  saveLocalCollection('actas', list);
  return { success: true };
};

export const cambiarEstadoActa = async (id: number, activa: boolean) => {
  await delay();
  const list = getLocalCollection('actas', SEED_ACTAS);
  const idx = list.findIndex(a => a.id === id);
  if (idx !== -1) {
    list[idx].activa = activa;
    saveLocalCollection('actas', list);
  }
  return list[idx];
};

export const renombrarActaAPI = async (id: number, nuevoNombre: string) => {
  await delay();
  const list = getLocalCollection('actas', SEED_ACTAS);
  const idx = list.findIndex(a => a.id === id);
  if (idx !== -1) {
    list[idx].nombre = nuevoNombre;
    saveLocalCollection('actas', list);
  }
  return list[idx];
};
