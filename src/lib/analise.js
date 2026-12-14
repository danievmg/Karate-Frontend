// Cálculos de desempenho. Funções puras: todas as telas usam as mesmas contas.
import { subDays, startOfDay, differenceInYears } from 'date-fns';
import { lerData, formatarData } from './datas.js';

export const PERIODOS = [[30, '30 dias'], [90, '90 dias'], [365, '1 ano'], [0, 'Tudo']];
export const MIN_AMOSTRA = 3; // abaixo disso não tiramos conclusão

const soma = (l, f) => l.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const media = (l, f) => (l.length ? soma(l, f) / l.length : null);
const pct = (parte, total) => (total ? (parte / total) * 100 : null);

// Separa os registros do período escolhido e do período anterior de mesmo tamanho
export function recortar(lista, { dias = 0, tipo = 'todos' } = {}, agora = new Date()) {
  const base = tipo === 'todos' ? lista : lista.filter((x) => (x.tipo || 'treino') === tipo);
  if (!dias) return { atual: base, anterior: null };
  const hoje = startOfDay(agora);
  const inicio = subDays(hoje, dias - 1);
  const antes = subDays(inicio, dias);
  return {
    atual: base.filter((x) => lerData(x.data) >= inicio),
    anterior: base.filter((x) => lerData(x.data) >= antes && lerData(x.data) < inicio),
  };
}

export function resumir({ kata = [], kumite = [], presencas = [] }) {
  const conta = (r) => kumite.filter((l) => l.resultado === r).length;
  const ippon = soma(kumite, (l) => l.ippon);
  const wazaAri = soma(kumite, (l) => l.waza_ari);
  const yuko = soma(kumite, (l) => l.yuko);
  const pontos = ippon * 3 + wazaAri * 2 + yuko;
  const sofridos = soma(kumite, (l) => l.pontos_sofridos);
  return {
    lutas: kumite.length,
    vitorias: conta('vitoria'), derrotas: conta('derrota'), empates: conta('empate'),
    ippon, wazaAri, yuko, pontos, sofridos,
    taxa_vitoria: pct(conta('vitoria'), kumite.length),
    media_pontos: kumite.length ? pontos / kumite.length : null,
    media_sofridos: kumite.length ? sofridos / kumite.length : null,
    saldo: kumite.length ? (pontos - sofridos) / kumite.length : null,
    alto_valor: pct(ippon * 3 + wazaAri * 2, pontos),
    katas: kata.length,
    media_kata: media(kata, (k) => k.nota_final),
    media_tecnica: media(kata, (k) => k.nota_tecnica),
    media_atletica: media(kata, (k) => k.nota_atletica),
    chamadas: presencas.length,
    frequencia: pct(presencas.filter((p) => p.presente).length, presencas.length),
  };
}

export const num = (v, casas = 1) => (v == null ? '–' : v.toFixed(casas).replace('.', ','));
export const porcento = (v) => (v == null ? '–' : `${Math.round(v)}%`);

export const INDICADORES = {
  media_kata: { nome: 'Média de kata', formato: (v) => num(v, 2), maximo: 10 },
  taxa_vitoria: { nome: 'Taxa de vitória (%)', formato: porcento, maximo: 100 },
  media_pontos: { nome: 'Pontos por luta', formato: (v) => num(v), maximo: 30 },
  frequencia: { nome: 'Frequência nos treinos (%)', formato: porcento, maximo: 100 },
};

// Diferença para o período anterior; só aparece se os dois lados têm amostra suficiente
export function variacao(atual, anterior, campo, campoN) {
  if (!anterior || atual[campoN] < MIN_AMOSTRA || anterior[campoN] < MIN_AMOSTRA) return null;
  return atual[campo] - anterior[campo];
}

// Radar com todos os eixos de 0 a 100, para poderem ser comparados.
// 8 pontos é a vantagem que encerra uma luta de kumite: serve de teto para ataque e defesa.
export function perfil(r) {
  const escala = (v) => Math.max(0, Math.min(100, v));
  return [
    { subject: 'ATAQUE', A: r.lutas ? escala((r.media_pontos / 8) * 100) : 0 },
    { subject: 'DEFESA', A: r.lutas ? escala(100 - (r.media_sofridos / 8) * 100) : 0 },
    { subject: 'WAZA E IPPON', A: r.alto_valor ?? 0 },
    { subject: 'VITÓRIAS', A: r.taxa_vitoria ?? 0 },
    { subject: 'KATA', A: r.katas ? escala(r.media_kata * 10) : 0 },
  ].map((e) => ({ ...e, A: Math.round(e.A) }));
}

// Média por dia, em ordem de data: várias avaliações no mesmo dia viram um ponto só
export function serieDiaria(lista, campos, limite = 15) {
  const dias = new Map();
  for (const x of lista) {
    const dia = formatarData(x.data, 'yyyy-MM-dd');
    if (dia) dias.set(dia, [...(dias.get(dia) || []), x]);
  }
  return [...dias].sort(([a], [b]) => a.localeCompare(b)).slice(-limite).map(([dia, itens]) => ({
    data: formatarData(dia, 'dd/MM'),
    ...Object.fromEntries(Object.entries(campos).map(([nome, f]) => [nome, Math.round(media(itens, f) * 100) / 100])),
  }));
}

// Leituras automáticas: regras simples, sempre com o número que levou à conclusão
export function gerarLeituras({ kata, kumite, atual, anterior }) {
  const l = [];
  const add = (tipo, texto) => l.push({ tipo, texto });

  const dKata = variacao(atual, anterior, 'media_kata', 'katas');
  if (dKata != null && Math.abs(dKata) >= 0.3) {
    add(dKata > 0 ? 'forte' : 'atencao', `A média de kata ${dKata > 0 ? 'subiu' : 'caiu'} ${num(Math.abs(dKata), 2)} em relação ao período anterior (agora ${num(atual.media_kata, 2)}).`);
  }
  const dVit = variacao(atual, anterior, 'taxa_vitoria', 'lutas');
  if (dVit != null && Math.abs(dVit) >= 10) {
    add(dVit > 0 ? 'forte' : 'atencao', `A taxa de vitória ${dVit > 0 ? 'subiu' : 'caiu'} ${num(Math.abs(dVit), 0)} pontos percentuais (agora ${porcento(atual.taxa_vitoria)}).`);
  }
  if (atual.katas >= MIN_AMOSTRA) {
    const dif = atual.media_tecnica - atual.media_atletica;
    if (Math.abs(dif) >= 0.5) {
      const [melhor, pior] = dif > 0 ? ['técnica', 'atlética'] : ['atlética', 'técnica'];
      add('atencao', `No kata, a nota ${pior} está ${num(Math.abs(dif))} abaixo da ${melhor}. É onde há mais espaço para evoluir.`);
    }
  }
  if (atual.lutas >= MIN_AMOSTRA) {
    if (atual.saldo >= 1) add('forte', `Faz em média ${num(atual.saldo)} pontos a mais do que sofre por luta.`);
    if (atual.saldo <= -1) add('atencao', `Sofre em média ${num(-atual.saldo)} pontos a mais do que faz por luta. Vale trabalhar a defesa e o contra-ataque.`);
    if (atual.pontos > 0 && atual.alto_valor < 40) add('atencao', `Só ${porcento(atual.alto_valor)} dos pontos vêm de waza-ari e ippon. Treinar chutes e finalizações aumenta o ganho por ataque.`);
    if (atual.alto_valor >= 65) add('forte', `${porcento(atual.alto_valor)} dos pontos vêm de waza-ari e ippon, os golpes que mais valem.`);
  }
  if (atual.chamadas >= MIN_AMOSTRA) {
    if (atual.frequencia < 75) add('atencao', `Frequência de ${porcento(atual.frequencia)} nos treinos (${atual.chamadas} chamadas).`);
    else if (atual.frequencia >= 90) add('forte', `Frequência de ${porcento(atual.frequencia)} nos treinos.`);
  }
  // Treino x competição: só quando os dois tipos estão na amostra
  const por = (lista, tipo) => lista.filter((x) => (x.tipo || 'treino') === tipo);
  const [kt, kc] = [por(kata, 'treino'), por(kata, 'competicao')];
  if (kt.length >= MIN_AMOSTRA && kc.length >= MIN_AMOSTRA) {
    const dif = media(kc, (k) => k.nota_final) - media(kt, (k) => k.nota_final);
    if (Math.abs(dif) >= 0.5) add(dif > 0 ? 'forte' : 'atencao', `Em competição, a nota de kata é ${num(Math.abs(dif), 2)} ${dif > 0 ? 'maior' : 'menor'} do que no treino.`);
  }
  const [lt, lc] = [por(kumite, 'treino'), por(kumite, 'competicao')].map((x) => resumir({ kumite: x }));
  if (lt.lutas >= MIN_AMOSTRA && lc.lutas >= MIN_AMOSTRA && Math.abs(lc.taxa_vitoria - lt.taxa_vitoria) >= 15) {
    const sobe = lc.taxa_vitoria > lt.taxa_vitoria;
    add(sobe ? 'forte' : 'atencao', `Vence ${porcento(lc.taxa_vitoria)} das lutas em competição e ${porcento(lt.taxa_vitoria)} no treino.`);
  }
  if (!l.length) {
    const pouco = atual.katas < MIN_AMOSTRA && atual.lutas < MIN_AMOSTRA;
    add('info', pouco
      ? `Ainda há poucos dados neste filtro. São precisas pelo menos ${MIN_AMOSTRA} avaliações de kata ou ${MIN_AMOSTRA} lutas.`
      : 'Desempenho estável: nada fugiu do padrão neste filtro.');
  }
  return l;
}

// Progresso da meta, contando só o que aconteceu depois que ela foi criada
export function progressoMeta(meta, { kata, kumite, presencas }, agora = new Date()) {
  const inicio = startOfDay(new Date(meta.created_at));
  const desde = (lista) => lista.filter((x) => lerData(x.data) >= inicio);
  const valor = resumir({ kata: desde(kata), kumite: desde(kumite), presencas: desde(presencas) })[meta.indicador];
  const atingida = valor != null && valor >= meta.alvo;
  return {
    valor, atingida,
    vencida: !atingida && lerData(meta.prazo) < startOfDay(agora),
    percentual: valor == null ? 0 : Math.min(100, (valor / meta.alvo) * 100),
  };
}

export const idade = (nascimento, em = new Date()) => {
  const d = lerData(nascimento);
  return d ? differenceInYears(em, d) : null;
};

// CSV para Excel em português: ; como separador, vírgula decimal e BOM para os acentos
const BOM = String.fromCharCode(0xfeff);
export function montarCsv(linhas) {
  const celula = (v) => {
    if (v == null) return '';
    if (typeof v === 'number') return String(v).replace('.', ',');
    // Texto começando com = + - @ viraria fórmula ao abrir na planilha
    const t = String(v).replace(/^([=+\-@\t\r])/, "'$1");
    return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  if (!linhas.length) return '';
  const colunas = Object.keys(linhas[0]);
  return `${BOM}${[colunas, ...linhas.map((l) => colunas.map((c) => l[c]))].map((l) => l.map(celula).join(';')).join('\r\n')}`;
}

// Com "anonimo", troca o nome por um código fixo e tira os campos de texto livre, que podem citar pessoas
export function linhasExportacao(lista, atletas, modalidade, anonimo) {
  const porId = new Map(atletas.map((a) => [a.id, a]));
  return [...lista].sort((a, b) => lerData(a.data) - lerData(b.data)).map((x) => {
    const a = porId.get(x.atleta_id) || {};
    const golpes = modalidade === 'kata'
      ? { kata: x.nome_kata, nota_tecnica: x.nota_tecnica, nota_atletica: x.nota_atletica, nota_final: x.nota_final }
      : { ippon: x.ippon, waza_ari: x.waza_ari, yuko: x.yuko, pontos_feitos: x.pontos_totais, pontos_sofridos: x.pontos_sofridos };
    return {
      atleta: anonimo ? `A${String(x.atleta_id).padStart(4, '0')}` : a.nome,
      sexo: a.sexo, idade: idade(a.data_nascimento, lerData(x.data)), faixa: a.faixa, peso_kg: a.peso,
      data: formatarData(x.data), tipo: x.tipo, ...golpes, resultado: x.resultado,
      ...(anonimo ? {} : { evento: x.evento?.nome, ...(modalidade === 'kumite' ? { adversario: x.adversario_nome } : {}), observacoes: x.observacoes }),
    };
  });
}
