import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, ArrowRight, Loader2, AlertCircle, Eye, EyeOff, AlertTriangle, X } from 'lucide-react';
import { LogoIcon } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Login = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, user } = useAuth();

  // Estados del formulario
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Estados de control visual
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false); 
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [isShaking, setIsShaking] = useState(false); // Opción 1: Estado para vibración
  const [greeting, setGreeting] = useState('');      // Opción 2: Estado para saludo
  
  // Estados de errores
  const [errors, setErrors] = useState({ username: false, password: false });
  const [globalError, setGlobalError] = useState('');

  // 1. Configuración Inicial (Título + Saludo)
  useEffect(() => {
    document.title = 'Iniciar Sesión | AxionSystem';
    
    // Opción 2: Lógica del Saludo Dinámico
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Buenos días');
    else if (hour < 18) setGreeting('Buenas tardes');
    else setGreeting('Buenas noches');
 
    return () => { document.title = 'AxionSystem'; };
  }, []);

  // 2. Redirección INTELIGENTE
  useEffect(() => {
    if (isAuthenticated && user) {
        const userRole = user.rol || 'recepcion';
        if (userRole === 'recepcion') {
            navigate('/dashboard/activos', { replace: true });
        } else {
            navigate('/dashboard', { replace: true });
        }
    }
  }, [isAuthenticated, user, navigate]);

  // 3. Detector de Tecla Mayúscula
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.getModifierState && e.getModifierState('CapsLock')) {
        setCapsLockOn(true);
    } else {
        setCapsLockOn(false);
    }
  };

  // Trigger para el efecto de vibración
  const triggerShake = () => {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
  };

  // 4. Manejador de Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError('');
    
    // Validación Local
    const newErrors = {
        username: !username.trim(),
        password: !password.trim()
    };

    setErrors(newErrors);

    if (newErrors.username || newErrors.password) {
        triggerShake(); // Opción 1: Vibrar si faltan campos
        toast.error("Por favor completa los campos vacíos", { id: 'validation-error' });
        
        if (newErrors.username) document.getElementById('username-input')?.focus();
        else if (newErrors.password) document.getElementById('password-input')?.focus();
        return;
    }

    // Proceso de Login
    setIsLoading(true);

    try {
      await login(username, password);
      sessionStorage.setItem('axionsystem_show_welcome_modal', 'true');
      toast.success(`Conexión exitosa. Bienvenido.`);
    } catch (err: any) {
      console.error(err);
      const msg = err.response?.data?.message || err.message || 'Error de credenciales';
      setGlobalError(msg);
      triggerShake(); // Opción 1: Vibrar si hay error del servidor
      toast.error(msg, { id: 'server-error' });
      setIsLoading(false);
    }
  };

  // Opción 3: Función para limpiar usuario
  const clearUsername = () => {
      setUsername('');
      document.getElementById('username-input')?.focus();
  };

  const handleInput = (field: 'username' | 'password', value: string) => {
      if (field === 'username') setUsername(value);
      if (field === 'password') setPassword(value);
      
      if (errors[field]) {
          setErrors(prev => ({ ...prev, [field]: false }));
      }
      if (globalError) setGlobalError('');
  };

  // Determinar dinámicamente qué botón está seleccionado
  const selectedRole = (username === 'tecnico' && password === 'tecnico123') 
    ? 'tecnico' 
    : (username === 'admin' && password === 'admin123') 
      ? 'admin' 
      : null;

  return (
    <>
    {/* Estilos para la animación Shake (Opción 1) */}
    <style>{`
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
            20%, 40%, 60%, 80% { transform: translateX(4px); }
        }
        .animate-shake {
            animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both;
        }
    `}</style>

    <div className="flex min-h-screen w-full bg-slate-50 font-sans antialiased overflow-hidden text-slate-900 selection:bg-teal-100 selection:text-teal-900">
      
      {/* --- PANEL IZQUIERDO --- */}
      <div className="hidden lg:flex lg:w-5/12 relative flex-col items-center justify-center p-12 text-white overflow-hidden z-10 shadow-[4px_0_24px_rgba(0,0,0,0.05)] bg-gradient-to-br from-[#133848] to-[#0c2530]">
        
        <div className="absolute inset-0 opacity-[0.15]" style={{ backgroundImage: 'radial-gradient(#ffffff 1.5px, transparent 1.5px)', backgroundSize: '24px 24px' }}></div>
        
        {/* Opción 5: Animación escalonada (Logo primero) */}
        <div className="relative z-20 flex flex-col items-center text-center">
          <div className="w-52 h-52 rounded-3xl flex items-center justify-center mb-10 relative bg-gradient-to-br from-[#e0f2f1] to-[#e3f2fd] shadow-2xl animate-in zoom-in duration-700">
             <div className="absolute -inset-1 rounded-3xl border border-white/20"></div>
             <LogoIcon size={144} className="relative z-10" />
          </div>
          
          {/* Opción 5: Animación escalonada (Etiqueta después) */}
          <div className="bg-black/20 backdrop-blur-sm px-6 py-2 rounded-full border border-white/10 mb-8 animate-in slide-in-from-bottom-4 fade-in duration-700 delay-150 fill-mode-both">
            <h3 className="text-xs font-bold tracking-[0.25em] uppercase text-white/95 shadow-sm">AxionSystem</h3>
          </div>
 
          {/* Opción 5: Animación escalonada (Título al final) */}
          <h1 className="text-5xl font-black tracking-tight leading-tight drop-shadow-md animate-in slide-in-from-bottom-4 fade-in duration-700 delay-300 fill-mode-both">
            Portal de <br/> Activos Fijos
          </h1>
        </div>
      </div>

      {/* --- DERECHA: FORMULARIO --- */}
      <div className="w-full lg:w-7/12 flex items-center justify-center p-6 bg-slate-50 relative">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-white rounded-bl-full opacity-60 pointer-events-none"></div>

        {/* Opción 1: Clase condicional 'animate-shake' */}
        <div className={`w-full max-w-md bg-white p-8 sm:p-12 rounded-[2.5rem] shadow-xl border border-gray-100 relative z-10 animate-in slide-in-from-bottom-8 duration-500 ${isShaking ? 'animate-shake' : ''}`}>
          
          <div className="lg:hidden mb-8 text-center">
             <div className="inline-flex items-center justify-center p-2.5 bg-gradient-to-br from-[#e0f2f1] to-[#e3f2fd] rounded-2xl shadow-inner mb-2">
                 <LogoIcon size={48} />
             </div>
             <h2 className="text-xl font-bold tracking-tight text-[#133848]">AxionSystem</h2>
          </div>

          <div className="mb-8">
            {/* Saludo Dinámico */}
            <span className="text-sm font-bold text-[#133848] uppercase tracking-wider mb-1 block animate-in fade-in duration-700">{greeting}</span>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">Iniciar Sesión</h2>
            <p className="text-gray-500 mt-2 text-sm font-medium">Ingrese sus credenciales de red para acceder.</p>
            
            {/* Botones de Acceso Rápido */}
            <div className="mt-4">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">⚡ Acceso rápido (demo):</p>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => { setUsername('admin'); setPassword('admin123'); setErrors({ username: false, password: false }); setGlobalError(''); }}
                        className={`group flex items-center gap-2.5 px-4 py-2.5 rounded-xl transition-all duration-300 shadow-sm active:scale-95 cursor-pointer ${
                            selectedRole === 'admin'
                                ? 'bg-[#133848] text-white shadow-md ring-2 ring-[#133848]/20 scale-[1.02]'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 hover:border-slate-300'
                        }`}
                    >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-black text-xs transition-colors duration-300 ${
                            selectedRole === 'admin' ? 'bg-white/20 text-white' : 'bg-slate-300/60 text-slate-600'
                        }`}>AD</div>
                        <div className="text-left">
                            <div className={`text-xs font-black leading-tight transition-colors duration-300 ${
                                selectedRole === 'admin' ? 'text-white' : 'text-slate-700'
                            }`}>Administrador</div>
                            <div className={`text-[10px] leading-tight transition-colors duration-300 ${
                                selectedRole === 'admin' ? 'text-white/60' : 'text-slate-400'
                            }`}>Acceso total</div>
                        </div>
                    </button>
                    <button
                        type="button"
                        onClick={() => { setUsername('tecnico'); setPassword('tecnico123'); setErrors({ username: false, password: false }); setGlobalError(''); }}
                        className={`group flex items-center gap-2.5 px-4 py-2.5 rounded-xl transition-all duration-300 shadow-sm active:scale-95 cursor-pointer ${
                            selectedRole === 'tecnico'
                                ? 'bg-[#133848] text-white shadow-md ring-2 ring-[#133848]/20 scale-[1.02]'
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 hover:border-slate-300'
                        }`}
                    >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-black text-xs transition-colors duration-300 ${
                            selectedRole === 'tecnico' ? 'bg-white/20 text-white' : 'bg-slate-300/60 text-slate-600'
                        }`}>TC</div>
                        <div className="text-left">
                            <div className={`text-xs font-black leading-tight transition-colors duration-300 ${
                                selectedRole === 'tecnico' ? 'text-white' : 'text-slate-700'
                            }`}>Técnico</div>
                            <div className={`text-[10px] leading-tight transition-colors duration-300 ${
                                selectedRole === 'tecnico' ? 'text-white/60' : 'text-slate-400'
                            }`}>Soporte</div>
                        </div>
                    </button>
                </div>
            </div>
          </div>

          {/* Mensaje de Error Global */}
          {globalError && (
              <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex items-start gap-3 animate-in shake">
                  <AlertCircle className="text-red-500 mt-0.5" size={18} />
                  <p className="text-sm text-red-700 font-bold">{globalError}</p>
              </div>
          )}

          {/* Advertencia de Mayúsculas */}
          {capsLockOn && (
              <div className="mb-4 bg-yellow-50 text-yellow-800 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-2 animate-in fade-in">
                  <AlertTriangle size={14}/> ⚠️ Bloq Mayús está activado
              </div>
          )}

          <form className="space-y-6" onSubmit={handleLogin} noValidate>
            
            {/* Input Usuario (Opción 5: Animación delay-100) */}
            <div className="space-y-2 animate-in slide-in-from-bottom-2 fade-in duration-500 delay-100 fill-mode-backwards">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-2" htmlFor="username-input">Usuario</label>
              <div className="relative group">
                <div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors ${errors.username ? 'text-red-500' : 'text-gray-400 group-focus-within:text-[#133848]'}`}>
                  <User size={18} strokeWidth={2.5} />
                </div>
                
                <input
                  id="username-input"
                  type="text" 
                  value={username}
                  onChange={(e) => handleInput('username', e.target.value)}
                  onKeyDown={handleKeyDown}
                  className={`block w-full pl-11 pr-10 py-4 bg-gray-50 border rounded-2xl text-gray-900 placeholder-gray-400 
                    transition-all duration-300 ease-out text-sm font-semibold
                    focus:outline-none focus:bg-white 
                    ${errors.username 
                        ? 'border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 bg-red-50' 
                        : 'border-gray-200 focus:border-[#133848] focus:ring-4 focus:ring-[#133848]/10'
                    }`}
                  placeholder="Usuario"
                  autoFocus
                  disabled={isLoading}
                  autoComplete="username"
                />

                {/* Opción 3: Botón Limpiar (Solo si hay texto) */}
                {username && !isLoading && (
                    <button 
                        type="button"
                        onClick={clearUsername}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-300 hover:text-gray-500 transition-colors focus:outline-none animate-in fade-in duration-200"
                        tabIndex={-1}
                        title="Borrar usuario"
                    >
                        <X size={16} strokeWidth={3} />
                    </button>
                )}
              </div>
              {errors.username && <p className="text-xs text-red-500 font-bold ml-1 animate-pulse">⚠️ El usuario es obligatorio</p>}
            </div>

            {/* Input Contraseña (Opción 5: Animación delay-200) */}
            <div className="space-y-2 animate-in slide-in-from-bottom-2 fade-in duration-500 delay-200 fill-mode-backwards">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-2" htmlFor="password-input">Contraseña</label>
              <div className="relative group">
                <div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors ${errors.password ? 'text-red-500' : 'text-gray-400 group-focus-within:text-[#133848]'}`}>
                  <Lock size={18} strokeWidth={2.5} />
                </div>
                <input
                  id="password-input"
                  type={showPassword ? "text" : "password"} 
                  value={password}
                  onChange={(e) => handleInput('password', e.target.value)}
                  onKeyDown={handleKeyDown}
                  className={`block w-full pl-11 pr-12 py-4 bg-gray-50 border rounded-2xl text-gray-900 placeholder-gray-400 
                    transition-all duration-300 ease-out text-sm font-semibold
                    focus:outline-none focus:bg-white 
                    ${errors.password 
                        ? 'border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 bg-red-50' 
                        : 'border-gray-200 focus:border-[#133848] focus:ring-4 focus:ring-[#133848]/10'
                    }`}
                  placeholder="••••••••"
                  disabled={isLoading}
                  autoComplete="current-password"
                />
                <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
                    tabIndex={-1} 
                >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-red-500 font-bold ml-1 animate-pulse">⚠️ La contraseña es obligatoria</p>}
            </div>

            {/* Botón (Opción 5: Animación delay-300) */}
            <div className="animate-in slide-in-from-bottom-2 fade-in duration-500 delay-300 fill-mode-backwards">
                <button
                type="submit"
                disabled={isLoading}
                className={`w-full flex items-center justify-center py-4 px-4 rounded-2xl text-white font-bold text-sm 
                    transition-all duration-300 transform
                    ${isLoading 
                        ? 'bg-slate-300 text-slate-500 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-[#133848] to-[#0c2530] shadow-lg shadow-[#133848]/10 hover:shadow-[#133848]/20 hover:scale-[1.02] active:scale-[0.98]'
                    }`}
                >
                {isLoading ? (
                    <>
                    <Loader2 className="animate-spin h-5 w-5 mr-2" />
                    Validando...
                    </>
                ) : (
                    <>
                    Ingresar
                    <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                )}
                </button>
            </div>
          </form>

          {/* Indicador de Simulación */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-500 font-semibold select-none animate-in fade-in duration-500 delay-500 fill-mode-backwards">
              <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
              </span>
              <span>Entorno de simulación del sistema.</span>
              <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('axionsystem_show_demo_modal'))}
                  className="text-[#133848] dark:text-teal-400 hover:underline font-black cursor-pointer"
              >
                  Ver detalles
              </button>
          </div>

        </div>
      </div>
    </div>
    </>
  );
};

export default Login;
