import React, { useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/lib/AuthContext';
import { gerarLeituras, idade, num, perfil, porcento, recortar, resumir, serieDiaria, variacao } from '@/lib/analise';
import FiltroAnalise from '@/components/analise/FiltroAnalise';
import Leituras from '@/components/analise/Leituras';
import Metas from '@/components/analise/Metas';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import PerformanceChart from '../components/dashboard/PerformanceChart';
import KumiteStatsChart from '../components/dashboard/KumiteStatsChart';
import ResultadosPieChart from '../components/dashboard/ResultadosPieChart';
import StatsCard from '../components/dashboard/StatsCard';
import RadarPerfilChart from '../components/dashboard/RadarPerfilChart';
import { ArrowLeft, User, Swords, Target, Activity, Zap, FileDown } from 'lucide-react';
import { formatarData } from '@/lib/datas';

const faixaColors = {
  branca: "bg-white text-black",
  amarela: "bg-yellow-400 text-black",
  vermelha: "bg-red-600 text-white",
  laranja: "bg-orange-500 text-white",
  verde: "bg-green-600 text-white",
  roxa: "bg-purple-600 text-white",
  marrom: "bg-amber-900 text-white",
  preta: "bg-black text-white"
};

export default function AtletaDetalhes() {
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const atletaId = urlParams.get('id');

  const { podeGerir } = useAuth();
  const [filtro, setFiltro] = useState({ dias: 0, tipo: 'todos' });
  const { data: atleta, error } = useQuery({
    queryKey: ['atleta', atletaId],
    queryFn: () => base44.atleta.findOne(atletaId),
    enabled: !!atletaId
  });

  // Só as notas deste atleta, da mais antiga para a mais nova (ordem dos gráficos)
  const { data: todosKata = [] } = useQuery({
    queryKey: ['pontosKata', atletaId],
    queryFn: () => base44.pontuacaoKata.findMany({ atleta_id: atletaId }),
    select: (l) => [...l].reverse(),
    enabled: !!atletaId
  });

  const { data: todosKumite = [] } = useQuery({
    queryKey: ['pontosKumite', atletaId],
    queryFn: () => base44.pontuacaoKumite.findMany({ atleta_id: atletaId }),
    select: (l) => [...l].reverse(),
    enabled: !!atletaId
  });

  const { data: todasPresencas = [] } = useQuery({
    queryKey: ['presencas', atletaId],
    queryFn: () => base44.presenca.findMany({ atleta_id: atletaId }),
    enabled: !!atletaId
  });

  const { data: metas = [] } = useQuery({
    queryKey: ['metas', atletaId],
    queryFn: () => base44.meta.findMany({ atleta_id: atletaId }),
    enabled: !!atletaId
  });

  if (error || !atletaId) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="font-black uppercase">{error?.message || 'Nenhum atleta escolhido.'}</p>
        <Link to={createPageUrl('/Atletas')} className="font-bold uppercase text-xs underline text-[#D32F2F]">Voltar para atletas</Link>
      </div>
    );
  }

  if (!atleta) {
    return (
      <div className="min-h-screen bg-[#F3F0E6] flex items-center justify-center">
        <div className="font-black uppercase italic animate-pulse">Carregando Perfil Técnico...</div>
      </div>
    );
  }

  const kata = recortar(todosKata, filtro);
  const kumite = recortar(todosKumite, filtro);
  const presencas = recortar(todasPresencas, { dias: filtro.dias });
  const [pontosKata, pontosKumite] = [kata.atual, kumite.atual];
  const atual = resumir({ kata: pontosKata, kumite: pontosKumite, presencas: presencas.atual });
  const anterior = kata.anterior && resumir({ kata: kata.anterior, kumite: kumite.anterior, presencas: presencas.anterior });
  const leituras = gerarLeituras({ kata: pontosKata, kumite: pontosKumite, atual, anterior });
  const dados = { kata: todosKata, kumite: todosKumite, presencas: todasPresencas };

  const baixarRelatorio = async () => {
    try {
      const { gerarRelatorio } = await import('@/lib/relatorio');
      await gerarRelatorio({ atleta, filtro, resumo: atual, leituras, kata: pontosKata, kumite: pontosKumite, metas, dados });
    } catch {
      toast.error('Não foi possível gerar o PDF. Tente de novo.');
    }
  };

  // Ranking de Katas (Agrupamento por nome)
  const kataPorNome = pontosKata.reduce((acc, item) => {
    const nome = item.nome_kata || 'GERAL';
    if (!acc[nome]) acc[nome] = { nome, total: 0, qtd: 0 };
    acc[nome].total += (parseFloat(item.nota_final) || 0);
    acc[nome].qtd += 1;
    return acc;
  }, {});

  const kataRankData = Object.values(kataPorNome).map(k => ({
    nome: k.nome,
    media: (k.total / k.qtd).toFixed(2)
  })).sort((a, b) => b.media - a.media);

  const kataChartData = serieDiaria(pontosKata, { tecnica: (k) => k.nota_tecnica, atletica: (k) => k.nota_atletica });

  const kumiteChartData = pontosKumite.slice(-10).map(p => ({
    data: formatarData(p.data, 'dd/MM'),
    ippon: p.ippon || 0,
    waza_ari: p.waza_ari || 0,
    yuko: p.yuko || 0
  }));

  const neoButton = "border-[3px] border-black px-4 py-2 font-black uppercase text-xs tracking-widest shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-[1px] active:translate-y-[1px] transition-all bg-white hover:bg-slate-50";

  return (
    <div className="min-h-screen bg-[#F3F0E6] p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Profissional */}
        <div className="flex items-center gap-6 border-b-[4px] border-black pb-6">
          <Link to={createPageUrl('/Atletas')}>
            <button className={neoButton}>
              <ArrowLeft className="w-5 h-5" />
            </button>
          </Link>
          <div>
            <h1 className="text-3xl font-black uppercase italic tracking-tighter">Ficha Técnica do Atleta</h1>
            <p className="font-bold text-slate-600 uppercase text-[10px]">Análise detalhada de performance [ODS 9]</p>
          </div>
          <button onClick={baixarRelatorio} className={`${neoButton} ml-auto flex items-center gap-2`}><FileDown className="w-4 h-4" /><span className="hidden sm:inline">Relatório PDF</span></button>
        </div>

        {/* Card de Identidade */}
        <div className="bg-white border-[3px] border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] p-6">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="w-28 h-28 bg-[#F3F0E6] border-[3px] border-black flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] shrink-0">
              <User className="w-16 h-16 text-black" />
            </div>
            <div className="text-center md:text-left space-y-3">
              <h2 className="text-4xl font-black uppercase tracking-tight">{atleta.nome}</h2>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
                <span className={`text-xs font-black uppercase px-3 py-1 border-[3px] border-black ${faixaColors[atleta.faixa?.toLowerCase()] || 'bg-slate-500'}`}>
                  {atleta.faixa ? `FAIXA ${atleta.faixa}` : 'SEM FAIXA'}
                </span>
                {idade(atleta.data_nascimento) != null && <span className="font-black uppercase text-xs text-slate-600">{idade(atleta.data_nascimento)} anos</span>}
                {atleta.sexo && <span className="font-black uppercase text-xs text-slate-600 italic">GÊNERO: {atleta.sexo}</span>}
                {atleta.peso && <span className="font-black uppercase text-xs text-slate-600">PESO: {atleta.peso} KG</span>}
              </div>
            </div>
          </div>
        </div>

        <FiltroAnalise filtro={filtro} onChange={setFiltro} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard title="Taxa de vitória" value={porcento(atual.taxa_vitoria)} subtitle={`${atual.vitorias} de ${atual.lutas} lutas`} icon={Zap} delta={variacao(atual, anterior, 'taxa_vitoria', 'lutas')} formatoDelta={(v) => `${num(v, 0)} p.p.`} />
          <StatsCard title="Média de kata" value={num(atual.media_kata, 2)} subtitle={`${atual.katas} avaliações`} icon={Target} delta={variacao(atual, anterior, 'media_kata', 'katas')} formatoDelta={(v) => num(v, 2)} />
          <StatsCard title="Saldo por luta" value={num(atual.saldo)} subtitle={`Faz ${num(atual.media_pontos)} | sofre ${num(atual.media_sofridos)}`} icon={Swords} delta={variacao(atual, anterior, 'saldo', 'lutas')} formatoDelta={(v) => num(v)} />
          <StatsCard title="Frequência" value={porcento(atual.frequencia)} subtitle={atual.chamadas ? `${atual.chamadas} treinos com chamada` : 'Sem chamadas'} icon={Activity} delta={variacao(atual, anterior, 'frequencia', 'chamadas')} formatoDelta={(v) => `${num(v, 0)} p.p.`} />
        </div>

        <Leituras itens={leituras} titulo="O que os números dizem" />
        <Metas atletaId={atletaId} dados={dados} podeEditar={podeGerir(atleta.dojo_id)} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <RadarPerfilChart data={perfil(atual)} title="Perfil técnico (0 a 100)" />

            <div className="bg-white border-[3px] border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col">
                <div className="bg-black text-white p-2 font-black uppercase text-center text-xs tracking-widest border-b-[3px] border-black">
                    Ranking por Kata (Média de Notas)
                </div>
                <div className="p-6 bg-[#F3F0E6] space-y-5 flex-1 overflow-y-auto max-h-[350px]">
                    {kataRankData.length > 0 ? kataRankData.map(k => (
                        <div key={k.nome} className="flex flex-col gap-1">
                            <div className="flex justify-between font-black text-[10px] uppercase text-black">
                                <span>{k.nome}</span>
                                <span>{k.media} / 10.0</span>
                            </div>
                            <div className="h-4 border-2 border-black bg-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                                <div 
                                    className="h-full bg-[#D32F2F] transition-all duration-500" 
                                    style={{ width: `${(parseFloat(k.media) / 10) * 100}%` }}
                                />
                            </div>
                        </div>
                    )) : (
                        <div className="h-full flex items-center justify-center italic text-slate-400 font-bold uppercase text-xs">Sem dados de Ranking</div>
                    )}
                </div>
            </div>
        </div>

        {/* Área de Gráficos Analíticos de Histórico */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ResultadosPieChart vitorias={atual.vitorias} derrotas={atual.derrotas} empates={atual.empates} title="Distribuição de Resultados (Kumite)" />
          {kataChartData.length > 0 ? (
            <PerformanceChart data={kataChartData} title="Evolução do kata (média por dia)" dataKey1="tecnica" dataKey2="atletica" label1="Técnica" label2="Atlética" />
          ) : (
            <div className="bg-white border-[3px] border-black p-8 flex flex-col items-center justify-center opacity-50 italic uppercase font-bold text-slate-400">
               <Target className="w-12 h-12 mb-2" />
               Sem kata neste filtro
            </div>
          )}
        </div>

        {kumiteChartData.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <PerformanceChart title="Pontos feitos e sofridos (média por dia de luta)" dominio={[0, 'auto']} data={serieDiaria(pontosKumite, { feitos: (l) => l.pontos_totais, sofridos: (l) => l.pontos_sofridos })} dataKey1="feitos" dataKey2="sofridos" label1="Feitos" label2="Sofridos" />
            <KumiteStatsChart data={kumiteChartData} title="Golpes por luta (últimas 10)" />
          </div>
        )}
      </div>
    </div>
  );
}