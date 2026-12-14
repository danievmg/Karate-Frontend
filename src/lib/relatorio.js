// Relatório do atleta em PDF. O jsPDF é pesado: só é baixado quando alguém gera o relatório.
import { INDICADORES, PERIODOS, idade, num, porcento, progressoMeta } from './analise';
import { formatarData, hoje, lerData } from './datas';

export async function gerarRelatorio({ atleta, filtro, resumo, leituras, kata, kumite, metas, dados }) {
  const { default: jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  let y = 20;
  const linha = (texto, { tamanho = 10, negrito = false, x = 20 } = {}) => {
    doc.setFont('helvetica', negrito ? 'bold' : 'normal').setFontSize(tamanho);
    for (const parte of doc.splitTextToSize(texto, 190 - x)) {
      if (y > 280) { doc.addPage(); y = 20; }
      doc.text(parte, x, y);
      y += tamanho * 0.5 + 1;
    }
  };
  const secao = (titulo) => {
    y += 5;
    if (y > 265) { doc.addPage(); y = 20; }
    linha(titulo, { tamanho: 13, negrito: true });
    doc.setLineWidth(0.5).line(20, y - 4, 190, y - 4);
    y += 3;
  };

  const anos = idade(atleta.data_nascimento);
  linha('RELATÓRIO DE DESEMPENHO', { tamanho: 18, negrito: true });
  linha(atleta.nome, { tamanho: 14, negrito: true });
  linha([atleta.dojo?.nome, atleta.faixa && `Faixa ${atleta.faixa}`, anos != null && `${anos} anos`, atleta.peso && `${num(atleta.peso)} kg`].filter(Boolean).join(' | '));
  const situacao = { todos: 'treino e competição', treino: 'só treino', competicao: 'só competição' }[filtro.tipo];
  linha(`Período: ${PERIODOS.find(([d]) => d === filtro.dias)[1]} (${situacao}). Gerado em ${formatarData(hoje())}.`);

  secao('Indicadores');
  linha(`Kata: média ${num(resumo.media_kata, 2)} em ${resumo.katas} avaliações (técnica ${num(resumo.media_tecnica, 2)}, atlética ${num(resumo.media_atletica, 2)})`);
  linha(`Kumite: ${resumo.lutas} lutas, ${resumo.vitorias} vitórias, ${resumo.derrotas} derrotas, ${resumo.empates} empates (${porcento(resumo.taxa_vitoria)} de vitória)`);
  linha(`Pontos por luta: faz ${num(resumo.media_pontos)}, sofre ${num(resumo.media_sofridos)}`);
  linha(`Golpes: ${resumo.ippon} ippon, ${resumo.wazaAri} waza-ari, ${resumo.yuko} yuko`);
  linha(`Frequência: ${porcento(resumo.frequencia)} em ${resumo.chamadas} treinos com chamada`);

  secao('Leitura dos dados');
  leituras.forEach((l) => linha(`- ${l.texto}`));

  if (metas.length) {
    secao('Metas');
    metas.forEach((m) => {
      const p = progressoMeta(m, dados);
      const { nome, formato } = INDICADORES[m.indicador];
      linha(`- ${nome}: alvo ${formato(m.alvo)}, atual ${formato(p.valor)}, prazo ${formatarData(m.prazo)}${p.atingida ? ' (atingida)' : ''}`);
    });
  }

  const recentes = (l) => [...l].sort((a, b) => lerData(b.data) - lerData(a.data)).slice(0, 8);
  if (kata.length) {
    secao('Últimas avaliações de kata');
    recentes(kata).forEach((k) => linha(`${formatarData(k.data)}  ${k.nome_kata || 'Kata'}: ${num(k.nota_final, 2)}`));
  }
  if (kumite.length) {
    secao('Últimas lutas');
    const resultado = { vitoria: 'vitória', derrota: 'derrota', empate: 'empate' };
    recentes(kumite).forEach((l) => linha(`${formatarData(l.data)}  ${l.pontos_totais} x ${l.pontos_sofridos}  ${resultado[l.resultado] || 'sem resultado'}${l.adversario_nome ? ` contra ${l.adversario_nome}` : ''}`));
  }
  doc.save(`Relatorio_${atleta.nome.replace(/[^\p{L}\d]+/gu, '_')}_${hoje()}.pdf`);
}
