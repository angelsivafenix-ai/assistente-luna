/* Testes da lógica pura de disparo de lembretes (shared/luna-core.cjs).
   Essa é a fonte única usada pelo server E pelo worker — testar aqui
   garante que a regra não divirja entre as duas implementações. */
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  computeDueReminders,
  pruneFired,
  dayKeyIn,
  zonedToUtc
} = require('../../shared/luna-core.cjs');

const TZ = 'America/Sao_Paulo';

test('computeDueReminders: lembrete datado na hora dispara uma única vez', () => {
  // 09:00 em São Paulo (UTC-3) = 12:00 UTC; "agora" = 12:30 UTC (09:30 SP)
  const now = new Date('2026-12-20T12:30:00.000Z');
  const fired = {};
  const items = [{ id: 'r1', time: '09:00', date: '2026-12-20', text: 'Oi', enabled: true }];

  const first = computeDueReminders(items, fired, now, TZ);
  assert.equal(first.jobs.length, 1, 'deve notificar 1 lembrete');
  assert.equal(first.marked, 1);
  assert.equal(first.changed, true);
  assert.ok(fired['r1@2026-12-20 09:00'], 'chave de dedupe do lembrete datado');

  const second = computeDueReminders(items, fired, now, TZ);
  assert.equal(second.jobs.length, 0, 'não pode reenviar o mesmo lembrete');
  assert.equal(second.marked, 0);
  assert.equal(second.changed, false);
});

test('computeDueReminders: lembrete futuro ainda não dispara', () => {
  // 08:00 SP (11:00 UTC) — o lembrete das 09:00 SP ainda não chegou
  const now = new Date('2026-12-20T11:00:00.000Z');
  const fired = {};
  const items = [{ id: 'r1', time: '09:00', date: '2026-12-20', text: 'Oi', enabled: true }];
  const r = computeDueReminders(items, fired, now, TZ);
  assert.equal(r.jobs.length, 0);
  assert.equal(r.marked, 0);
  assert.equal(r.changed, false);
});

test('computeDueReminders: recorrente (sem data) usa chave id@dia-local', () => {
  const now = new Date('2026-12-20T12:30:00.000Z'); // 09:30 SP, dia 2026-12-20
  const fired = {};
  const items = [{ id: 'h1', time: '09:00', text: 'Hábito', enabled: true }];
  const r = computeDueReminders(items, fired, now, TZ);
  assert.equal(r.jobs.length, 1);
  assert.equal(r.jobs[0].id, 'h1');
  assert.ok(fired[`h1@${dayKeyIn(now, TZ)}`], 'chave deve ser id@dia-local');
});

test('computeDueReminders: atrasado há mais de 24h marca mas não notifica', () => {
  const now = new Date('2026-12-20T12:30:00.000Z');
  const fired = {};
  // lembrete de 09:00 no dia 18 -> ~2 dias atrasado
  const items = [{ id: 'r1', time: '09:00', date: '2026-12-18', text: 'Velho', enabled: true }];
  const r = computeDueReminders(items, fired, now, TZ);
  assert.equal(r.jobs.length, 0, 'atrasado >24h não deve notificar');
  assert.equal(r.marked, 1, 'mas deve ser marcado para nunca reenviar');
  assert.ok(fired['r1@2026-12-18 09:00']);
});

test('computeDueReminders: ignora inválidos, desabilitados e nulos', () => {
  const now = new Date('2026-12-20T12:30:00.000Z');
  const fired = {};
  const items = [
    { id: 'a', time: '25:00', date: '2026-12-20' },              // hora inválida
    { id: 'b', time: '09:00', date: '2026-12-20', enabled: false }, // desabilitado
    { id: 'c', time: '09:00', date: 'data-invalida' },            // data inválida
    null,
    { id: 'd', time: 'abc', date: '2026-12-20' }                  // hora inválida
  ];
  const r = computeDueReminders(items, fired, now, TZ);
  assert.equal(r.jobs.length, 0);
  assert.equal(r.marked, 0);
  assert.equal(r.changed, false);
});

test('computeDueReminders: respeita o fuso (mesmo instante, resultados diferentes)', () => {
  // 20:00 UTC = 17:00 SP.
  const now = new Date('2026-12-20T20:00:00.000Z');

  // 18:00 UTC já passou às 20:00 UTC -> dispara.
  const firedUtc = {};
  const utc = computeDueReminders([{ id: 'x', time: '18:00', date: '2026-12-20', enabled: true }], firedUtc, now, 'UTC');
  assert.equal(utc.jobs.length, 1, '18:00 UTC já passou às 20:00 UTC');

  // 18:00 SP (= 21:00 UTC) ainda não chegou às 20:00 UTC -> não dispara.
  const firedSp = {};
  const sp = computeDueReminders([{ id: 'x', time: '18:00', date: '2026-12-20', enabled: true }], firedSp, now, TZ);
  assert.equal(sp.jobs.length, 0, '18:00 SP (=21:00 UTC) ainda não chegou às 20:00 UTC');
});

test('pruneFired remove entradas antigas e inválidas, preserva recentes', () => {
  const now = Date.parse('2026-12-20T12:00:00.000Z');
  const data = {
    fired: {
      old: '2026-11-01T12:00:00.000Z',   // > 30 dias
      bad: 'não-eh-data',                 // inválida
      recent: '2026-12-19T12:00:00.000Z'  // recente
    }
  };
  const changed = pruneFired(data, now);
  assert.equal(changed, true);
  assert.equal(data.fired.old, undefined);
  assert.equal(data.fired.bad, undefined);
  assert.ok(data.fired.recent, 'entrada recente deve ser preservada');
});

test('datetime compartilhado: zonedToUtc/dayKeyIn seguem coerentes', () => {
  // 09:00 SP = 12:00 UTC em dezembro (UTC-3, sem horário de verão)
  const utc = zonedToUtc(2026, 12, 20, 9, 0, TZ);
  assert.equal(utc.toISOString(), '2026-12-20T12:00:00.000Z');
  assert.equal(dayKeyIn(new Date('2026-12-20T12:30:00.000Z'), TZ), '2026-12-20');
});
