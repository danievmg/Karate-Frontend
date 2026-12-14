import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown } from 'lucide-react';
import { num, porcento, resumir } from '@/lib/analise';

const COLUNAS = [
  ['media_kata', 'Kata', (r) => num(r.media_kata, 2), (r) => `${r.katas} aval.`],
  ['taxa_vitoria', 'Vitórias', (r) => porcento(r.taxa_vitoria), (r) => `${r.lutas} lutas`],
  ['saldo', 'Saldo/luta', (r) => num(r.saldo), (r) => `${num(r.media_pontos)} x ${num(r.media_sofridos)}`],
  ['frequencia', 'Frequência', (r) => porcento(r.frequencia), (r) => `${r.chamadas} treinos`],
];

// Compara o grupo no filtro atual. Mostra o tamanho da amostra junto, porque 100% em 1 luta diz pouco.
export default function RankingAtletas({ atletas, dados }) {
  const [ordem, setOrdem] = useState('media_kata');
  const linhas = useMemo(() => {
    const de = (l, id) => l.filter((x) => x.atleta_id === id);
    return atletas
      .map((a) => ({ atleta: a, r: resumir({ kata: de(dados.kata, a.id), kumite: de(dados.kumite, a.id), presencas: de(dados.presencas, a.id) }) }))
      .sort((x, y) => (y.r[ordem] ?? -Infinity) - (x.r[ordem] ?? -Infinity) || x.atleta.nome.localeCompare(y.atleta.nome));
  }, [atletas, dados, ordem]);

  return (
    <section className="bg-white border-[3px] border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
      <div className="bg-black text-white p-3 font-black uppercase text-xs tracking-widest">Atletas lado a lado</div>
      <div className="overflow-x-auto max-h-[440px]">
        <table className="w-full text-left">
          <thead className="sticky top-0 bg-[#F3F0E6]">
            <tr className="border-b-2 border-black text-xs uppercase font-black">
              <th className="p-3">Atleta</th>
              {COLUNAS.map(([id, nome]) => (
                <th key={id} className="p-3" aria-sort={ordem === id ? 'descending' : 'none'}>
                  <button onClick={() => setOrdem(id)} className="inline-flex items-center gap-1 uppercase hover:underline">
                    {nome}{ordem === id && <ArrowDown className="w-3 h-3" />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map(({ atleta, r }) => (
              <tr key={atleta.id} className="border-b border-slate-300 last:border-0">
                <td className="p-3 min-w-[140px]">
                  <Link to={`/AtletaDetalhes?id=${atleta.id}`} className="font-black uppercase text-sm hover:text-[#D32F2F] hover:underline">{atleta.nome}</Link>
                  <div className="text-[10px] font-bold text-slate-600 uppercase">{atleta.faixa ? `Faixa ${atleta.faixa}` : 'Sem faixa'}</div>
                </td>
                {COLUNAS.map(([id, , valor, amostra]) => (
                  <td key={id} className="p-3 whitespace-nowrap tabular-nums">
                    <div className={`text-sm ${ordem === id ? 'font-black' : 'font-bold'}`}>{valor(r)}</div>
                    <div className="text-[10px] text-slate-600">{amostra(r)}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
