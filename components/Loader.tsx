import React from 'react';

export const Loader: React.FC = () => {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050505] transition-opacity duration-500">
      <div className="w-12 h-12 border border-white/10 border-t-[#d4af37] rounded-full animate-spin mb-6"></div>
      <div className="text-[#d4af37] text-xs tracking-[0.3em] font-serif opacity-80 uppercase font-['Cinzel']">
        System Initializing
      </div>
    </div>
  );
};