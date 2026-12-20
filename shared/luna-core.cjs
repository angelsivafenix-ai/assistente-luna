/* ==========================================
   LUNA - Núcleo compartilhado de push
   ==========================================
   Lógica pura de data/fuso + disparo de lembretes, usada TANTO pelo
   servidor Node (server/, CommonJS) quanto pelo Cloudflare Worker
   (worker/, ESM). Extensão .cjs garante CommonJS mesmo dentro do
   worker (que é type:module), e o wrangler/esbuild a empacota junto.

   Manter aqui evita que as duas implementações divirjam: qualquer
   mudança na regra de "qual lembrete dispara" vale para os dois.
   ========================================== */

'use strict';

// ---------- Data / fuso ----------
function zonedParts(date, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-GB', {
    timeZone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
  const p = dtf.formatToParts(date).reduce((acc, part) => {
    if (part.type !== 'literal') acc[part.type] = part.value;
    return acc;
  }, {});
  return {
    year: +p.year, month: +p.month, day: +p.day,
    hour: +p.hour % 24, minute: +p.minute, second: +p.second
  };
}

function tzOffsetMs(date, timeZone) {
  const p = zonedParts(date, timeZone);
  const asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUTC - Math.floor(date.getTime() / 1000) * 1000;
}

function zonedToUtc(year, month, day, hour, minute, timeZone) {
  const naive = Date.UTC(year, month - 1, day, hour, minute, 0);
  let guess = naive;
  for (let i = 0; i < 3; i++) {
    const off = tzOffsetMs(new Date(guess), timeZone);
    guess = naive - off;
  }
  return new Date(guess);
}

function dayKeyIn(date, timeZone) {
  const p = zonedParts(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function parseHM(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(time || '').trim());
  if (!m) return null;
  const h = parseInt(m[1], 10), min = parseInt(m[2], 10);
  if (Number.isNaN(h) || Number.isNaN(min) || h > 23 || min > 59) return null;
  return { hour: h, minute: min };
}

// ---------- Limpeza do histórico de disparos ----------
// Remove entradas antigas/inválidas de `fired` para o mapa não crescer para sempre.
function pruneFired(data, now = Date.now(), maxAgeMs = 30 * 24 * 60 * 60 * 1000) {
  const fired = data && data.fired;
  if (!fired || typeof fired !== 'object') return false;
  let changed = false;
  for (const [key, value] of Object.entries(fired)) {
    const ts = Date.parse(String(value || ''));
    if (!Number.isFinite(ts) || (now - ts) > maxAgeMs) {
      delete fired[key];
      changed = true;
    }
  }
  return changed;
}

// ---------- Regra de disparo de lembretes (fonte da verdade) ----------
// Dado a lista de itens, o mapa `fired` (mutado in place) e o instante/fuso,
// devolve:
//   - jobs:   lembretes que devem ser NOTIFICADOS agora
//   - marked: quantos foram marcados como disparados (inclui atrasados >24h,
//             que são marcados mas não notificados, para nunca reenviar)
//   - changed: true se `fired` foi alterado (o chamador persiste)
//
// Chave de dedupe:
//   - lembrete datado:  "id@AAAA-MM-DD HH:MM"
//   - recorrente/hábito: "id@AAAA-MM-DD" (dia local do fuso)
function computeDueReminders(items, fired, now, timeZone) {
  const tz = timeZone || 'UTC';
  const jobs = [];
  let marked = 0;
  const list = Array.isArray(items) ? items : [];
  for (const rem of list) {
    if (!rem || rem.enabled === false) continue;
    const hm = parseHM(rem.time);
    if (!hm) continue;

    let fireAt;
    let key;
    if (rem.date) {
      const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rem.date);
      if (!dm) continue;
      fireAt = zonedToUtc(+dm[1], +dm[2], +dm[3], hm.hour, hm.minute, tz);
      key = `${rem.id}@${rem.date} ${rem.time}`;
    } else {
      const p = zonedParts(now, tz);
      fireAt = zonedToUtc(p.year, p.month, p.day, hm.hour, hm.minute, tz);
      key = `${rem.id}@${dayKeyIn(now, tz)}`;
    }
    if (now < fireAt) continue;      // ainda não chegou a hora
    if (fired[key]) continue;         // já disparado

    fired[key] = new Date().toISOString();
    marked++;
    // atrasado há mais de 24h -> marca como entregue sem notificar
    if (now.getTime() - fireAt.getTime() > 24 * 60 * 60 * 1000) continue;
    jobs.push(rem);
  }
  return { jobs, marked, changed: marked > 0 };
}

module.exports = {
  zonedParts,
  tzOffsetMs,
  zonedToUtc,
  dayKeyIn,
  parseHM,
  pruneFired,
  computeDueReminders
};
