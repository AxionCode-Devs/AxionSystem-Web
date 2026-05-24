// ==========================================================================
// SERVICIO DE AUTENTICACIÓN MOCK LOCAL
// Maneja el login y validación de sesiones 100% en el lado del cliente
// ==========================================================================

const API_URL = '/api';

export interface User {
    id: string | number;
    username: string;
    nombre: string; 
    tecnico_id?: string | number;
    rol?: string;
    permisos?: string[]; 
    departamento?: string;
}

export interface LoginResponse {
    success: boolean;
    user: User;
    token?: string;
    message?: string;
}

// Usuarios predefinidos de prueba con sus respectivos roles y permisos
const MOCK_USERS: Record<string, { user: User; pass: string }> = {
  admin: {
    pass: 'admin123',
    user: {
      id: 1,
      username: 'admin',
      nombre: 'Técnico 1 (Administrador)',
      tecnico_id: 1,
      rol: 'admin',
      permisos: ['ver_activos', 'ver_movimientos', 'ver_historial', 'ver_admin', 'ver_inventario'],
      departamento: 'Soporte e Infraestructura IT'
    }
  },
  tecnico: {
    pass: 'tecnico123',
    user: {
      id: 2,
      username: 'tecnico',
      nombre: 'Técnico 2',
      tecnico_id: 2,
      rol: 'tecnico',
      permisos: ['ver_activos', 'ver_movimientos', 'ver_historial', 'ver_inventario'],
      departamento: 'Soporte de Planta'
    }
  },
  recepcion: {
    pass: 'recepcion123',
    user: {
      id: 3,
      username: 'recepcion',
      nombre: 'Técnico 3 (Recepción)',
      tecnico_id: 3,
      rol: 'recepcion',
      permisos: ['ver_activos', 'ver_movimientos'],
      departamento: 'Recepción Central'
    }
  }
};

const delay = (ms: number = 400) => new Promise(resolve => setTimeout(resolve, ms));

export const loginService = async (username: string, password: string): Promise<LoginResponse> => {
    await delay();
    const userKey = username.trim().toLowerCase();
    
    // Si no coincide con ninguno, podemos crear una experiencia amigable de "Modo Invitado"
    if (!MOCK_USERS[userKey]) {
        throw new Error('Usuario no registrado. Utiliza: admin / tecnico / recepcion');
    }

    const matched = MOCK_USERS[userKey];
    
    // Dejar ingresar con cualquier contraseña para simplificar el testeo en el portafolio, 
    // pero si ingresa la correcta o cualquier cosa, le damos la bienvenida
    const isPassCorrect = password === matched.pass || password.length >= 3;
    
    if (!isPassCorrect) {
        throw new Error('Contraseña incorrecta (min. 3 caracteres para demo)');
    }

    // Generar un token mock codificado en base64
    const fakeToken = btoa(JSON.stringify({
        username: matched.user.username,
        exp: Date.now() + 24 * 60 * 60 * 1000 // 1 día de expiración
    }));

    return {
        success: true,
        user: matched.user,
        token: fakeToken
    };
};

export const verifyTokenService = async (token: string): Promise<LoginResponse> => {
    await delay(100);
    try {
        const decoded = JSON.parse(atob(token));
        if (decoded.exp < Date.now()) {
            throw new Error('Sesión expirada');
        }
        
        const matched = MOCK_USERS[decoded.username];
        if (!matched) {
            throw new Error('Usuario inválido');
        }

        return {
            success: true,
            user: matched.user
        };
    } catch (error) {
        throw new Error('Sesión expirada o token inválido');
    }
};
