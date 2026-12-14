import React from 'react';
import { AlertTriangle, CheckCircle, Info } from 'lucide-react';

const TIPOS = {
  forte: { Icone: CheckCircle, nome: 'Ponto forte', cor: 'border-emerald-600', icone: 'text-emerald-700' },
  atencao: { Icone: AlertTriangle, nome: 'Atenção', cor: 'border-amber-500', icone: 'text-amber-700' },
  info: { Icone: Info, nome: 'Informação', cor: 'border-slate-400', icone: 'text-slate-600' },
};

export default function Leituras({ itens, titulo }) {
  return (
    <section className="bg-white border-[3px] border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] p-5">
      <h2 className="font-black uppercase text-sm mb-4">{titulo}</h2>
      <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {itens.map(({ tipo, texto }) => {
          const t = TIPOS[tipo];
          return (
            <li key={texto} className={`flex gap-3 border-l-4 ${t.cor} bg-[#F3F0E6] p-3`}>
              <t.Icone className={`w-5 h-5 shrink-0 ${t.icone}`} />
              <p className="text-sm font-medium"><span className="block font-black uppercase text-[10px]">{t.nome}</span>{texto}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
