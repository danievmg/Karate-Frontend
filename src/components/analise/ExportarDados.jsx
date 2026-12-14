import React, { useState } from 'react';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
import { linhasExportacao, montarCsv } from '@/lib/analise';
import { hoje } from '@/lib/datas';

export default function ExportarDados({ atletas, kata, kumite }) {
  const [anonimo, setAnonimo] = useState(true);

  const baixar = (lista, modalidade) => {
    const url = URL.createObjectURL(new Blob([montarCsv(linhasExportacao(lista, atletas, modalidade, anonimo))], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${modalidade}_${hoje()}${anonimo ? '_anonimo' : ''}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`${lista.length} registros exportados.`);
  };

  return (
    <section className="bg-white border-[3px] border-black p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h2 className="font-black uppercase text-sm">Exportar para planilha</h2>
        <p className="text-xs font-medium text-slate-600">Baixa os registros do filtro atual, para usar no Excel ou na pesquisa.</p>
        <label className="flex items-center gap-2 mt-2 text-xs font-bold">
          <input type="checkbox" checked={anonimo} onChange={(e) => setAnonimo(e.target.checked)} className="w-4 h-4 accent-black" />
          Trocar nomes por códigos (recomendado para pesquisa)
        </label>
      </div>
      <div className="flex gap-3">
        {[['kata', 'Kata', kata], ['kumite', 'Kumite', kumite]].map(([id, nome, lista]) => (
          <button key={id} disabled={!lista.length} onClick={() => baixar(lista, id)}
            className="border-[3px] border-black px-4 py-2 font-black uppercase text-xs bg-white hover:bg-slate-100 inline-flex items-center gap-2 disabled:opacity-40">
            <Download className="w-4 h-4" /> {nome}
          </button>
        ))}
      </div>
    </section>
  );
}
