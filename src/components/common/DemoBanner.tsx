import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';

export default function DemoBanner() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMounted(true);

    const handleShowEvent = () => {
      setIsOpen(true);
    };

    window.addEventListener('axionsystem_show_demo_modal', handleShowEvent);
    window.addEventListener('axionsystem_restore_demo_banner', handleShowEvent);
    
    return () => {
      window.removeEventListener('axionsystem_show_demo_modal', handleShowEvent);
      window.removeEventListener('axionsystem_restore_demo_banner', handleShowEvent);
    };
  }, []);

  // Check sessionStorage on route change to show welcome modal once
  useEffect(() => {
    if (sessionStorage.getItem('axionsystem_show_welcome_modal') === 'true') {
      setIsOpen(true);
      sessionStorage.removeItem('axionsystem_show_welcome_modal');
    }
  }, [location.pathname]);

  if (!mounted || !isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 print:hidden">
      {/* Click outside to close */}
      <div className="absolute inset-0 cursor-pointer" onClick={() => setIsOpen(false)} />
      
      {/* Modal Card */}
      <div className="relative bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col items-center text-center">
        {/* Close Button */}
        <button
          onClick={() => setIsOpen(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
          aria-label="Cerrar"
        >
          <X size={18} />
        </button>

        {/* Pulsing Icon */}
        <div className="w-16 h-16 rounded-2xl bg-teal-50 dark:bg-teal-950/30 flex items-center justify-center mb-6 shadow-inner relative">
          <span className="animate-ping absolute inline-flex h-10 w-10 rounded-xl bg-teal-400 opacity-20"></span>
          <Sparkles className="text-teal-600 dark:text-teal-400 animate-pulse relative z-10" size={32} />
        </div>

        {/* Content */}
        <h3 className="text-xl font-black text-[#133848] dark:text-teal-400 uppercase tracking-wider mb-3">
          Entorno de Simulación
        </h3>
        
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold mb-6">
          Este es un entorno de demostración del sistema. Todos los datos se almacenan localmente en el navegador.
        </p>

        {/* Action Button */}
        <button
          onClick={() => setIsOpen(false)}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#133848] to-[#0c2530] text-white font-bold text-sm tracking-wider uppercase shadow-md shadow-[#133848]/10 hover:shadow-[#133848]/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}

