import React from 'react';

export const inputStyle = 'w-full border-[3px] border-black p-3 font-bold text-sm focus:outline-none focus:bg-[#F3F0E6] bg-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]';
export const labelStyle = 'block uppercase font-black text-xs mb-1 tracking-tight text-black';
export const linkStyle = 'text-xs font-bold text-slate-600 hover:text-[#D32F2F] uppercase underline transition-colors';

export function Campo({ label, dica, ...props }) {
  return (
    <label className="block mb-4">
      <span className={labelStyle}>{label}</span>
      <input required className={inputStyle} {...props} />
      {dica && <span className="block mt-2 text-[10px] font-bold uppercase text-slate-500">{dica}</span>}
    </label>
  );
}

export function BotaoPrincipal({ carregando, children }) {
  return (
    <button
      type="submit"
      disabled={carregando}
      className="w-full bg-[#D32F2F] text-white border-[3px] border-black py-4 mt-2 font-black uppercase text-sm shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all disabled:opacity-50"
    >
      {carregando ? 'Aguarde...' : children}
    </button>
  );
}

export default function AuthCard({ icone: Icone, titulo, subtitulo, children }) {
  return (
    <div className="min-h-screen bg-[#F3F0E6] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border-[4px] border-black shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] p-6 sm:p-8">
        <div className="flex flex-col items-center mb-6 border-b-4 border-black pb-6 text-center">
          <div className="w-16 h-16 bg-black flex items-center justify-center mb-4 shadow-[4px_4px_0px_0px_rgba(211,47,47,1)]">
            <Icone className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-black uppercase italic tracking-tighter">{titulo}</h1>
          <p className="font-bold text-slate-600 uppercase text-[10px] mt-1">{subtitulo}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
