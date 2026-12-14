import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, Swords, Target, Zap } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatarData, lerData } from '@/lib/datas';
import { gerarLeituras, num, perfil, porcento, recortar, resumir, serieDiaria, variacao } from '@/lib/analise';
import StatsCard from '@/components/dashboard/StatsCard';
import ResultadosPieChart from '@/components/dashboard/ResultadosPieChart';
import PerformanceChart from '@/components/dashboard/PerformanceChart';
import KumiteStatsChart from '@/components/dashboard/KumiteStatsChart';
import RadarPerfilChart from '@/components/dashboard/RadarPerfilChart';
import DistribuicaoGolpesChart from '@/components/dashboard/DistribuicaoGolpesChart';
import FiltroAnalise, { Seletor } from '@/components/analise/FiltroAnalise';
import Leituras from '@/components/analise/Leituras';
import RankingAtletas from '@/components/analise/RankingAtletas';
import ExportarDados from '@/components/analise/ExportarDados';

const botao = 'border-[3px] border-black px-6 py-3 font-black uppercase text-xs text-center shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all';

export default function Dashboard() {
  const { pontuaAlgum, dojos } = useAuth();
  const [atletaId, setAtletaId] = useState('todos');
  const [filtro, setFiltro] = useState({ dias: 90, tipo: 'todos' });

  const { data: atletas = [], isSuccess } = useQuery({ queryKey: ['atletas'], queryFn: () => base44.atleta.findMany() });
  const { data: todosKata = [] } = useQuery({ queryKey: ['pontosKata'], queryFn: () => base44.pontuacaoKata.findMany() });
  const { data: todosKumite = [] } = useQuery({ queryKey: ['pontosKumite'], queryFn: () => base44.pontuacaoKumite.findMany() });
  const { data: todasPresencas = [] } = useQuery({ queryKey: ['presencas'], queryFn: () => base44.presenca.findMany() });
  const { data: eventos = [] } = useQuery({ queryKey: ['eventos'], queryFn: () => base44.evento.findMany() });

  const todos = atletaId === 'todos';
  const d = useMemo(() => {
    const doAtleta = (l) => (atletaId === 'todos' ? l : l.filter((x) => String(x.atleta_id) === atletaId));
    const kata = recortar(todosKata, filtro);
    const kumite = recortar(todosKumite, filtro);
    const presencas = recortar(todasPresencas, { dias: filtro.dias });
    const resumo = (qual) => resumir({ kata: doAtleta(kata[qual]), kumite: doAtleta(kumite[qual]), presencas: doAtleta(presencas[qual]) });
    return {
      grupo: { kata: kata.atual, kumite: kumite.atual, presencas: presencas.atual },
      kata: doAtleta(kata.atual),
      kumite: doAtleta(kumite.atual),
      atual: resumo('atual'),
      anterior: kata.anterior ? resumo('anterior') : null,
    };
  }, [atletaId, filtro, todosKata, todosKumite, todasPresencas]);

  const lutasRecentes = [...d.kumite].sort((a, b) => lerData(a.data) - lerData(b.data)).slice(-15)
    .map((p) => ({ data: formatarData(p.data, 'dd/MM'), ippon: p.ippon, waza_ari: p.waza_ari, yuko: p.yuko }));

  return (
    <div className="min-h-screen bg-[#F3F0E6] p-4 md:p-6 lg:p-8 font-sans text-black overflow-x-hidden">
      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 border-b-4 border-black pb-6">
          <div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-black uppercase tracking-tighter italic leading-none">Dojo Performance Hub</h1>
            <p className="font-bold text-slate-600 uppercase text-[10px] md:text-xs mt-2">Análise Técnica IFTM - ODS 9: Indústria e Inovação</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            {atletas.length > 1 && <Link to="/Comparar" className={`${botao} bg-white`}>Comparar atletas</Link>}
            {pontuaAlgum && <Link to="/Pontuacoes" className={`${botao} bg-[#D32F2F] text-white`}>Registrar ação</Link>}
          </div>
        </div>

        {isSuccess && atletas.length === 0 && !dojos.length && (
          <div className="bg-white border-[3px] border-black p-5 shadow-[5px_5px_0px_0px_rgba(211,47,47,1)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="font-bold text-sm">Comece por aqui: se você é mestre, cadastre seu dojo. Se é aluno, peça para entrar em um.</p>
            <Link to="/Dojos" className={`${botao} bg-black text-white shrink-0`}>Ir para Dojos</Link>
          </div>
        )}

        <FiltroAnalise filtro={filtro} onChange={setFiltro}>
          <Seletor rotulo="Atleta" valor={atletaId} onChange={setAtletaId}
            opcoes={[['todos', 'Todos os atletas'], ...atletas.map((a) => [String(a.id), a.nome])]} />
        </FiltroAnalise>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <StatsCard title="Taxa de vitória" value={porcento(d.atual.taxa_vitoria)} subtitle={`${d.atual.vitorias} de ${d.atual.lutas} lutas`} icon={Zap}
            delta={variacao(d.atual, d.anterior, 'taxa_vitoria', 'lutas')} formatoDelta={(v) => `${num(v, 0)} p.p.`} />
          <StatsCard title="Média de kata" value={num(d.atual.media_kata, 2)} subtitle={`${d.atual.katas} avaliações`} icon={Target}
            delta={variacao(d.atual, d.anterior, 'media_kata', 'katas')} formatoDelta={(v) => num(v, 2)} />
          <StatsCard title="Saldo por luta" value={num(d.atual.saldo)} subtitle={`Faz ${num(d.atual.media_pontos)} | sofre ${num(d.atual.media_sofridos)}`} icon={Swords}
            delta={variacao(d.atual, d.anterior, 'saldo', 'lutas')} formatoDelta={(v) => num(v)} />
          <StatsCard title="Frequência" value={porcento(d.atual.frequencia)} subtitle={d.atual.chamadas ? `${d.atual.chamadas} registros de chamada` : 'Sem chamadas'} icon={Activity}
            delta={variacao(d.atual, d.anterior, 'frequencia', 'chamadas')} formatoDelta={(v) => `${num(v, 0)} p.p.`} />
        </div>

        <Leituras itens={gerarLeituras(d)} titulo={todos ? 'O que os números dizem do grupo' : 'O que os números dizem do atleta'} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
          <PerformanceChart title={todos ? 'Evolução do kata (média do grupo por dia)' : 'Evolução do kata (média por dia)'}
            data={serieDiaria(d.kata, { tecnica: (k) => k.nota_tecnica, atletica: (k) => k.nota_atletica })}
            dataKey1="tecnica" dataKey2="atletica" label1="Técnica" label2="Atlética" />
          <PerformanceChart title="Pontos feitos e sofridos (média por dia de luta)" dominio={[0, 'auto']}
            data={serieDiaria(d.kumite, { feitos: (l) => l.ippon * 3 + l.waza_ari * 2 + l.yuko, sofridos: (l) => l.pontos_sofridos })}
            dataKey1="feitos" dataKey2="sofridos" label1="Feitos" label2="Sofridos" />
        </div>

        {todos && atletas.length > 1 && <RankingAtletas atletas={atletas} dados={d.grupo} />}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
          <KumiteStatsChart data={lutasRecentes} title="Golpes por luta (últimas 15)" />
          <DistribuicaoGolpesChart ippon={d.atual.ippon} wazaAri={d.atual.wazaAri} yuko={d.atual.yuko} title="Golpes que pontuaram" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          <RadarPerfilChart data={perfil(d.atual)} title="Perfil técnico (0 a 100)" />
          <ResultadosPieChart vitorias={d.atual.vitorias} derrotas={d.atual.derrotas} empates={d.atual.empates} title="Resultados" />
          <div className="bg-white border-[3px] border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col md:col-span-2 lg:col-span-1">
            <div className="bg-black text-white p-2 font-black uppercase text-center text-xs tracking-widest">Eventos</div>
            <div className="p-4 space-y-4">
              {eventos.slice(0, 5).map((ev) => (
                <div key={ev.id} className="border-l-4 border-[#D32F2F] pl-3 py-1">
                  <div className="font-black uppercase text-[11px] leading-tight truncate">{ev.nome}</div>
                  <div className="text-[10px] font-bold text-slate-600">{formatarData(ev.data) || 'Sem data'}</div>
                </div>
              ))}
              {!eventos.length && <p className="text-center py-10 text-slate-500 font-bold uppercase text-[10px]">Nenhum evento</p>}
            </div>
          </div>
        </div>

        {pontuaAlgum && <ExportarDados atletas={atletas} kata={d.kata} kumite={d.kumite} />}
      </div>
    </div>
  );
}
