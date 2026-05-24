import React from 'react';

// Definimos la interfaz para las props
interface HeaderProps {
    title: string;
    subtitle?: string;
    icon: React.ElementType; 
    children?: React.ReactNode;
}

// ✅ 1. CLÁSICO SÓLIDO (El diseño rojo que elegiste, ahora AxionSystem Teal)
export const HeaderClasico = ({ title, subtitle, icon: Icon, children }: HeaderProps) => (
    <div className="bg-[#133848] text-white px-8 py-6 shadow-md mb-6 border-b border-slate-900 rounded-t-xl">
        <div className="max-w-[1920px] mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
                <h1 className="text-2xl font-bold flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm border border-white/30">
                        <Icon className="text-white" size={24} />
                    </div>
                    {title}
                </h1>
                {subtitle && <p className="text-slate-200 text-sm mt-1 ml-[52px]">{subtitle}</p>}
            </div>
            {children && (
                <div className="flex gap-2 bg-black/10 p-1.5 rounded-xl border border-white/10">
                    {children}
                </div>
            )}
        </div>
    </div>
);
