// Uso: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { recortar, resumir, variacao, perfil, serieDiaria, gerarLeituras, progressoMeta, montarCsv, linhasExportacao, idade } from '../src/lib/analise.js';

const agora = new Date(2026, 11, 14, 22, 30);
const dia = (d) => `${d}T00:00:00.000Z`;
const kata = (data, t, a, tipo = 'treino') => ({ atleta_id: 1, data: dia(data), nota_tecnica: t, nota_atletica: a, nota_final: (t + a) / 2, tipo });
const luta = (data, ippon, waza_ari, yuko, pontos_sofridos, resultado, tipo = 'treino') => ({ atleta_id: 1, data: dia(data), ippon, waza_ari, yuko, pontos_sofridos, resultado, tipo });

test('período: bordas exatas, sem sobrepor o anterior', () => {
  const l = ['2026-12-14', '2026-11-15', '2026-11-14', '2026-10-16', '2026-10-15'].map((d) => kata(d, 7, 7));
  const r = recortar(l, { dias: 30 }, agora);
  assert.deepEqual(r.atual.map((x) => x.data.slice(0, 10)), ['2026-12-14', '2026-11-15']);
  assert.deepEqual(r.anterior.map((x) => x.data.slice(0, 10)), ['2026-11-14', '2026-10-16']);
  assert.equal(recortar(l, {}, agora).anterior, null);
  assert.equal(recortar([...l, kata('2026-12-01', 7, 7, 'competicao')], { tipo: 'competicao' }, agora).atual.length, 1);
});

test('resumo: contas conferidas à mão e vazio sem NaN', () => {
  const r = resumir({
    kata: [kata('2026-12-01', 8, 7), kata('2026-12-02', 6, 7)],
    kumite: [luta('2026-12-01', 1, 2, 1, 4, 'vitoria'), luta('2026-12-02', 0, 0, 2, 4, 'derrota')],
    presencas: [{ presente: true }, { presente: true }, { presente: true }, { presente: false }],
  });
  assert.equal(r.pontos, 10);
  assert.equal(r.media_pontos, 5);
  assert.equal(r.saldo, 1);
  assert.equal(r.taxa_vitoria, 50);
  assert.equal(r.alto_valor, 70);
  assert.equal(r.media_kata, 7);
  assert.equal(r.frequencia, 75);
  const vazio = resumir({});
  assert.equal(vazio.media_kata, null);
  assert.ok(perfil(vazio).every((e) => e.A === 0));
  assert.ok(perfil(r).every((e) => e.A >= 0 && e.A <= 100));
});

test('não compara nem conclui com amostra pequena', () => {
  const r = resumir({ kata: [kata('2026-12-01', 9, 5), kata('2026-12-02', 9, 5)] });
  assert.equal(variacao(r, r, 'media_kata', 'katas'), null);
  const l = gerarLeituras({ kata: [], kumite: [], atual: r, anterior: r });
  assert.deepEqual(l.map((x) => x.tipo), ['info']);
});

test('leituras apontam o que fugiu do padrão', () => {
  const lutas = [1, 2, 3].map((d) => luta(`2026-12-0${d}`, 0, 0, 2, 5, 'derrota'));
  const atual = resumir({ kumite: lutas, kata: [1, 2, 3].map((d) => kata(`2026-12-0${d}`, 8, 6)) });
  const textos = gerarLeituras({ kata: [], kumite: lutas, atual, anterior: null }).map((x) => x.texto).join(' ');
  assert.match(textos, /atlética está 2,0 abaixo/);
  assert.match(textos, /Sofre em média 3,0/);
  assert.match(textos, /Só 0% dos pontos/);
});

test('série junta avaliações do mesmo dia em ordem de data', () => {
  const s = serieDiaria([kata('2026-12-02', 9, 9), kata('2026-12-01', 6, 6), kata('2026-12-01', 8, 8)], { nota: (k) => k.nota_final });
  assert.deepEqual(s, [{ data: '01/12', nota: 7 }, { data: '02/12', nota: 9 }]);
});

test('meta só conta o que veio depois da criação', () => {
  const meta = { indicador: 'media_kata', alvo: 8, prazo: dia('2026-12-20'), created_at: '2026-12-10T15:00:00.000Z' };
  const d = { kata: [kata('2026-12-01', 10, 10), kata('2026-12-10', 6, 6)], kumite: [], presencas: [] };
  assert.deepEqual(progressoMeta(meta, d, agora), { valor: 6, atingida: false, vencida: false, percentual: 75 });
  assert.equal(progressoMeta({ ...meta, prazo: dia('2026-12-13') }, d, agora).vencida, true);
  assert.equal(progressoMeta({ ...meta, prazo: dia('2026-12-14') }, d, agora).vencida, false);
});

test('exportação anônima não leva nome nem texto livre; CSV não executa fórmula', () => {
  const atletas = [{ id: 1, nome: 'JOANA', sexo: 'feminino', data_nascimento: dia('2010-12-15') }];
  const x = { ...luta('2026-12-14', 1, 0, 0, 0, 'vitoria'), pontos_totais: 3, adversario_nome: 'CARLA', observacoes: 'Joana foi bem', evento: { nome: 'COPA' } };
  const anon = montarCsv(linhasExportacao([x], atletas, 'kumite', true));
  assert.doesNotMatch(anon, /joana|carla/i);
  assert.match(anon, /A0001;feminino;15;/);
  assert.match(montarCsv(linhasExportacao([x], atletas, 'kumite', false)), /JOANA.*CARLA/);
  assert.equal(montarCsv([{ a: '=1+1', b: 'x;"y"', c: 7.5 }]), '﻿a;b;c\r\n\'=1+1;"x;""y""";7,5');
  assert.equal(idade(dia('2010-12-14'), agora), 16);
});
