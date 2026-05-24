import React from 'react';

interface LogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  textColor?: string;
}

export const LogoIcon: React.FC<{ className?: string; size?: number }> = ({ className = '', size = 48 }) => {
  return (
    <img
      src="/logo.jpg"
      alt="AxionSystem Logo"
      style={{ width: size, height: size }}
      className={`rounded-lg object-cover ${className}`}
      onError={(e) => {
        // Render fallback SVG if image fails to load
        e.currentTarget.style.display = 'none';
      }}
    />
  );
};

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 40,
  showText = true,
  textColor = 'text-slate-800',
}) => {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="bg-gradient-to-br from-[#e0f2f1] to-[#e3f2fd] p-1.5 rounded-xl shadow-inner flex items-center justify-center">
        <LogoIcon size={size} />
      </div>
      {showText && (
        <div className="flex flex-col">
          <span 
            className="text-xl font-bold tracking-tight leading-none bg-gradient-to-r from-[#133848] to-[#1e526d] bg-clip-text text-transparent flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity select-none"
            onClick={() => window.dispatchEvent(new Event('axionsystem_show_demo_modal'))}
            title="Ver detalles del entorno simulado"
          >
            AxionSystem
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-black bg-teal-50 text-teal-700 border border-teal-200/80 tracking-normal uppercase animate-pulse">
              SIMULADO
            </span>
          </span>
          <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 mt-0.5">
            Asset Management
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;
