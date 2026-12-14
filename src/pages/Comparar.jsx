import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { num, porcento, recortar, resumir } from '@/lib/analise';
import FiltroAnalise, { Seletor } from '@/components/analise/FiltroAnalise';

// [campo, nome, formato, campo da amostra, valor cheio da barra, menor é melhor]
const LINHAS = [
  ['media_kata', 'Média de kata', (v) => num(v, 2), 'katas', 10],
  ['media_tecnica', 'Nota técnica', (v) => num(v, 2), 'katas', 10],
  ['media_atletica', 'Nota atlética', (v) => num(v, 2), 'katas', 10],
  ['taxa_vitoria', 'Taxa de vitória', porcento, 'lutas', 100],
  ['media_pontos', 'Pontos feitos por luta', (v) => num(v), 'lutas', null],
  ['media_sofridos', 'Pontos sofridos por luta', (v) => num(v), 'lutas', null, true],
  ['alto_valor', 'Pontos de waza-ari e ippon', porcento, 'lutas', 100],
  ['frequencia', 'Frequência nos treinos', porcento, 'chamadas', 100],
];
const CORES = ['#D32F2F', '#3b82f6', '#f59e0b']; // fixas por posição; validadas para daltonismo
const UNIDADE = { katas: 'aval.', lutas: 'lutas', chamadas: 'treinos' };

export default function Comparar() {
  const [filtro, setFiltro] = useState({ dias: 365, tipo: 'todos' });
  const [escolha, setEscolha] = useState([null, null, null]);
  const { data: atletas = [] } = useQuery({ queryKey: ['atletas'], queryFn: () => base44.atleta.findMany() });
  const { data: kata = [] } = useQuery({ queryKey: ['pontosKata'], queryFn: () => base44.pontuacaoKata.findMany() });
  const { data: kumite = [] } = useQuery({ queryKey: ['pontosKumite'], queryFn: () => base44.pontuacaoKumite.findMany() });
  const { data: presencas = [] } = useQuery({ queryKey: ['presencas'], queryFn: () => base44.presenca.findMany() });

  // Sem escolha, começa com os dois primeiros
  const ids = escolha.map((id, i) => id ?? (i < 2 ? String(atletas[i]?.id ?? '') : ''));
  const chave = ids.join();
  const colunas = useMemo(() => {
    const de = (l, id) => l.filter((x) => x.atleta_id === id);
    const [k, l, p] = [recortar(kata, filtro).atual, recortar(kumite, filtro).atual, recortar(presencas, { dias: filtro.dias }).atual];
    return chave.split(',').map((id, i) => {
      const atleta = atletas.find((a) => String(a.id) === id);
      return atleta && { atleta, cor: CORES[i], r: resumir({ kata: de(k, atleta.id), kumite: de(l, atleta.id), presencas: de(p, atleta.id) }) };
    }).filter(Boolean);
  }, [chave, atletas, kata, kumite, presencas, filtro]);

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="border-b-[4px] border-black pb-5">
        <h1 className="text-3xl font-black uppercase italic tracking-tighter">Comparar atletas</h1>
        <p className="font-bold text-slate-600 text-xs mt-1">O melhor valor de cada linha aparece marcado. Confira a amostra: com poucos registros, a diferença pode ser acaso.</p>
      </div>
      <FiltroAnalise filtro={filtro} onChange={setFiltro}>
        {ids.map((id, i) => (
          <Seletor key={i} rotulo={`Atleta ${i + 1}`} valor={id} onChange={(v) => setEscolha(ids.map((x, j) => (j === i ? v : x)))}
            opcoes={[['', '(nenhum)'], ...atletas.filter((a) => String(a.id) === id || !ids.includes(String(a.id))).map((a) => [String(a.id), a.nome])]} />
        ))}
      </FiltroAnalise>

      {colunas.length < 2 ? <p className="font-bold">Escolha pelo menos dois atletas.</p> : (
        <>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {colunas.map((c) => (
              <li key={c.atleta.id} className="flex items-center gap-2 font-black uppercase text-sm">
                <span className="w-4 h-4 border-2 border-black" style={{ background: c.cor }} />{c.atleta.nome}
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {LINHAS.map(([campo, nome, formato, amostra, cheio, menorMelhor]) => {
              const valores = colunas.map((c) => c.r[campo]).filter((v) => v != null);
              const melhor = valores.length > 1 && new Set(valores).size > 1 ? Math[menorMelhor ? 'min' : 'max'](...valores) : null;
              const total = cheio || Math.max(...valores, 1);
              return (
                <section key={campo} className="bg-white border-[3px] border-black p-4">
                  <h2 className="font-black uppercase text-xs mb-3">{nome}{menorMelhor && <span className="font-medium normal-case"> (menor é melhor)</span>}</h2>
                  <div className="space-y-3">
                    {colunas.map(({ atleta, cor, r }) => (
                      <div key={atleta.id} title={`${atleta.nome}: ${formato(r[campo])} (${r[amostra]} ${UNIDADE[amostra]})`}>
                        <div className="flex justify-between gap-3 text-xs">
                          <span className="font-bold truncate">{atleta.nome}</span>
                          <span className="shrink-0 tabular-nums">
                            {r[campo] === melhor && melhor != null && <span className="mr-2 border border-black bg-[#F3F0E6] px-1 text-[10px] font-black uppercase">Melhor</span>}
                            <b>{formato(r[campo])}</b> <span className="text-slate-600">({r[amostra]} {UNIDADE[amostra]})</span>
                          </span>
                        </div>
                        <div className="h-2 mt-1 bg-[#F3F0E6]"><div className="h-full rounded-r" style={{ width: `${((r[campo] || 0) / total) * 100}%`, background: cor }} /></div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
