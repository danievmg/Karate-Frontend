import React from 'react';
import { PERIODOS } from '@/lib/analise';

export function Seletor({ rotulo, valor, opcoes, onChange }) {
  return (
    <label className="flex flex-col gap-1 flex-1 min-w-[150px]">
      <span className="text-white font-black uppercase text-[10px] tracking-widest">{rotulo}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)} className="bg-white border-2 border-black font-bold text-xs p-2 w-full">
        {opcoes.map(([v, nome]) => <option key={v} value={v}>{nome}</option>)}
      </select>
    </label>
  );
}

// Uma linha de filtros que vale para todos os gráficos da tela
export default function FiltroAnalise({ filtro, onChange, children }) {
  return (
    <div className="flex flex-wrap gap-3 bg-black p-3 md:p-4 shadow-[4px_4px_0px_0px_rgba(211,47,47,1)]">
      {children}
      <Seletor rotulo="Período" valor={filtro.dias} opcoes={PERIODOS} onChange={(v) => onChange({ ...filtro, dias: Number(v) })} />
      <Seletor rotulo="Situação" valor={filtro.tipo} onChange={(tipo) => onChange({ ...filtro, tipo })}
        opcoes={[['todos', 'Treino e competição'], ['treino', 'Só treino'], ['competicao', 'Só competição']]} />
    </div>
  );
}
