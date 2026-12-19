/* ==========================================
   LUNA - Worker do servidor de push (Web Push / VAPID)
   ==========================================
   Roda na Cloudflare Workers (URL fixa, sem túnel).
   Guarda assinaturas e lembretes no KV e dispara as
   notificações via Cron Trigger (a cada minuto).

   Endpoints (mesmos do servidor Node, para o app não mudar):
     GET  /api/health
     GET  /api/vapid
     POST /api/subscribe
     POST /api/unsubscribe
     POST /api/reminders
     POST /api/mark-fired
     POST /api/self-test
     POST /api/notify   (token de administrador)

   Segredos (wrangler secret put):
     VAPID_PUBLIC_KEY   chave pública VAPID (base64url)
     VAPID_PRIVATE_KEY  chave privada VAPID em PKCS#8 (base64url)
     VAPID_SUBJECT      contato do VAPID (ex.: mailto:luna@exemplo.com)
     ADMIN_TOKEN        token do /api/notify
   ========================================== */

import { encryptPayload, createVapidJwt, importVapidKeys, toB64Url } from './crypto.js';
import { zonedParts, zonedToUtc, dayKeyIn, parseHM } from './datetime.js';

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

const DEFAULT_ADMIN_TOKEN = 'luna-admin';
const MAX_BODY = 256 * 1024;

// ---------- chaves VAPID (cache por isolate) ----------
let vapidCache = null;
function getVapid(env) {
  if (!vapidCache) {
    vapidCache = importVapidKeys(env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  }
  return vapidCache;
}

// ---------- helpers ----------
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, x-luna-token',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Cache-Control': 'no-store',
      ...extraHeaders
    }
  });
}

async function readBody(req) {
  const raw = await req.text();
  if (!raw) return {};
  if (raw.length > MAX_BODY) throw new Error('corpo grande demais');
  try { return JSON.parse(raw); } catch { throw new Error('JSON inválido'); }
}

async function listDevices(env) {
  try {
    const raw = await env.LUNA_DATA.get('devices');
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

async function saveDevices(env, ids) {
  await env.LUNA_DATA.put('devices', JSON.stringify(ids));
}

async function getSub(env, deviceId) {
  const raw = await env.LUNA_DATA.get(`sub:${deviceId}`);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

// ---------- envio de push ----------
async function sendPush(env, sub, payload, opts = {}) {
  if (!sub || !sub.endpoint || !sub.keys) return { sent: false, reason: 'sem subscription' };
  try {
    const keys = await getVapid(env);
    const body = await encryptPayload(JSON.stringify(payload), sub.keys);
    const endpoint = new URL(sub.endpoint);
    const jwt = await createVapidJwt(
      keys.privateKey,
      endpoint.origin,
      env.VAPID_SUBJECT || 'luna@localhost'
    );

    const headers = new Headers();
    headers.set('Content-Type', 'application/octet-stream');
    headers.set('Content-Length', String(body.byteLength));
    headers.set('TTL', String(opts.ttl || 60 * 60));
    headers.set('Urgency', opts.urgency || 'normal');
    headers.set('Authorization', `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`);
    headers.set('Content-Encoding', 'aes128gcm');

    const res = await fetch(sub.endpoint, { method: 'POST', headers, body });
    if (!res.ok) {
      const code = res.status;
      if (code === 404 || code === 410) return { sent: false, reason: `subscription removida (${code})`, gone: true };
      let detail = '';
      try { detail = (await res.text()).slice(0, 120); } catch { /* ignora */ }
      return { sent: false, reason: `HTTP ${code} ${detail}`.trim() };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, reason: err && err.message ? err.message : 'erro' };
  }
}

async function sendToDevice(env, deviceId, payload, opts = {}) {
  const sub = await getSub(env, deviceId);
  const result = await sendPush(env, sub, payload, opts);
  if (result.gone) {
    // subscription morta: remove do KV
    await env.LUNA_DATA.delete(`sub:${deviceId}`);
    const ids = (await listDevices(env)).filter((id) => id !== deviceId);
    await saveDevices(env, ids);
  }
  return result;
}

async function notifyAll(env, payload, opts = {}) {
  const ids = await listDevices(env);
  const results = [];
  for (const id of ids) {
    results.push(await sendToDevice(env, id, payload, opts));
  }
  return {
    total: ids.length,
    sent: results.filter((r) => r.sent).length,
    failed: results.filter((r) => !r.sent).length
  };
}

// ---------- agendador ----------
async function fireDueReminders(env, now = new Date()) {
  const ids = await listDevices(env);
  let sent = 0;
  let fired = 0;

  for (const deviceId of ids) {
    const raw = await env.LUNA_DATA.get(`rem:${deviceId}`);
    if (!raw) continue;
    let data;
    try { data = JSON.parse(raw); } catch { continue; }

    const tz = data.timezone || 'UTC';
    const items = Array.isArray(data.items) ? data.items : [];
    const firedMap = data.fired || (data.fired = {});
    const jobs = [];
    let changed = pruneFired(data, now.getTime());

    for (const rem of items) {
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
      if (now < fireAt) continue;
      if (firedMap[key]) continue;

      firedMap[key] = new Date().toISOString();
      fired++;
      changed = true;
      // atrasado há mais de 24h -> marca como entregue sem notificar
      if (now.getTime() - fireAt.getTime() > 24 * 60 * 60 * 1000) continue;
      jobs.push(rem);
    }

    if (changed) await env.LUNA_DATA.put(`rem:${deviceId}`, JSON.stringify(data));

    for (const rem of jobs) {
      const result = await sendToDevice(env, deviceId, {
        title: 'Luna 🌙',
        body: rem.text || 'Lembrete da Luna',
        url: './',
        tag: `luna-reminder-${rem.id}`,
        type: 'reminder'
      }, { urgency: 'high' });
      if (result.sent) sent++;
    }
  }

  return { sent, fired, devices: ids.length };
}

// ---------- HTTP ----------
async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  if (request.method === 'OPTIONS') return json({ ok: true });

  if (request.method === 'GET' && path === '/api/health') {
    const ids = await listDevices(env);
    return json({
      ok: true,
      service: 'luna-push-worker',
      devices: ids.length,
      vapidPublicKey: env.VAPID_PUBLIC_KEY || '',
      time: new Date().toISOString()
    });
  }

  if (request.method === 'GET' && path === '/api/vapid') {
    return json({ ok: true, vapidPublicKey: env.VAPID_PUBLIC_KEY || '' });
  }

  if (request.method === 'POST' && path === '/api/subscribe') {
    const body = await readBody(request);
    const deviceId = String(body.deviceId || '').trim();
    if (!deviceId) return json({ ok: false, error: 'deviceId é obrigatório' }, 400);
    const endpoint = String(body.endpoint || '').trim();
    const keys = body.keys || {};
    if (!endpoint || !keys.p256dh || !keys.auth) {
      return json({ ok: false, error: 'subscription incompleta' }, 400);
    }
    await env.LUNA_DATA.put(`sub:${deviceId}`, JSON.stringify({
      endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth },
      platform: body.platform || '', createdAt: new Date().toISOString()
    }));
    const ids = await listDevices(env);
    if (!ids.includes(deviceId)) {
      ids.push(deviceId);
      await saveDevices(env, ids);
    }
    return json({ ok: true, deviceId });
  }

  if (request.method === 'POST' && path === '/api/unsubscribe') {
    const body = await readBody(request);
    const deviceId = String(body.deviceId || '').trim();
    if (deviceId) {
      await env.LUNA_DATA.delete(`sub:${deviceId}`);
      const ids = (await listDevices(env)).filter((id) => id !== deviceId);
      await saveDevices(env, ids);
    }
    return json({ ok: true });
  }

  if (request.method === 'POST' && path === '/api/reminders') {
    const body = await readBody(request);
    const deviceId = String(body.deviceId || '').trim();
    if (!deviceId) return json({ ok: false, error: 'deviceId é obrigatório' }, 400);
    const timezone = String(body.timezone || 'UTC');
    const items = Array.isArray(body.items) ? body.items : [];
    const prevRaw = await env.LUNA_DATA.get(`rem:${deviceId}`);
    let prev = { fired: {} };
    if (prevRaw) { try { prev = JSON.parse(prevRaw); } catch { /* ignora */ } }
    await env.LUNA_DATA.put(`rem:${deviceId}`, JSON.stringify({
      timezone,
      items,
      fired: prev.fired || {},
      updatedAt: new Date().toISOString()
    }));
    return json({ ok: true, count: items.length });
  }

  if (request.method === 'POST' && path === '/api/mark-fired') {
    // o app já disparou o lembrete localmente -> evita notificação duplicada
    const body = await readBody(request);
    const deviceId = String(body.deviceId || '').trim();
    let key = String(body.key || '').trim();
    if (!deviceId) return json({ ok: false, error: 'deviceId é obrigatório' }, 400);

    const raw = await env.LUNA_DATA.get(`rem:${deviceId}`);
    let data = null;
    if (raw) { try { data = JSON.parse(raw); } catch { data = null; } }

    // Compatibilidade: o cliente antigo envia id/date/time (formato do servidor Node).
    if (!key) {
      const id = String(body.id || '').trim();
      const date = String(body.date || '').trim();
      const time = String(body.time || '').trim();
      if (id) {
        if (date) {
          key = `${id}@${date} ${time}`;
        } else {
          const tz = (data && data.timezone) || 'UTC';
          key = `${id}@${dayKeyIn(new Date(), tz)}`;
        }
      }
    }

    if (!key) return json({ ok: false, error: 'deviceId e key são obrigatórios' }, 400);
    if (!data) return json({ ok: true, marked: false });
    data.fired = data.fired || {};
    data.fired[key] = new Date().toISOString();
    await env.LUNA_DATA.put(`rem:${deviceId}`, JSON.stringify(data));
    return json({ ok: true, marked: true });
  }

  if (request.method === 'POST' && path === '/api/self-test') {
    const body = await readBody(request);
    const payload = {
      title: body.title || 'Luna 🌙',
      body: body.body || 'Notificação de teste da Luna!',
      url: body.url || './',
      tag: body.tag || 'luna-self-test',
      type: 'test'
    };
    const deviceId = String(body.deviceId || '').trim();
    if (deviceId) {
      const r = await sendToDevice(env, deviceId, payload, { urgency: 'high' });
      return json({ ok: r.sent, result: r });
    }
    const r = await notifyAll(env, payload, { urgency: 'high' });
    return json({ ok: true, ...r });
  }

  if (request.method === 'POST' && path === '/api/notify') {
    const configuredToken = String(env.ADMIN_TOKEN || env.LUNA_ADMIN_TOKEN || DEFAULT_ADMIN_TOKEN);
    const token = request.headers.get('x-luna-token') || url.searchParams.get('token') || '';
    if (!(env.ADMIN_TOKEN || env.LUNA_ADMIN_TOKEN)) console.warn('[luna-push] AVISO: token admin não configurado; usando padrão.');
    if (String(token) !== configuredToken) {
      return json({ ok: false, error: 'token inválido' }, 401);
    }
    const body = await readBody(request);
    const payload = {
      title: body.title || 'Luna 🌙',
      body: body.body || '',
      url: body.url || './',
      tag: body.tag || 'luna-notify',
      type: body.type || 'notify'
    };
    const deviceId = String(body.deviceId || '').trim();
    if (deviceId) {
      const r = await sendToDevice(env, deviceId, payload, { urgency: 'high' });
      return json({ ok: r.sent, result: r });
    }
    const r = await notifyAll(env, payload, { urgency: 'high' });
    return json({ ok: true, ...r });
  }

  return json({ ok: false, error: 'rota não encontrada' }, 404);
}

export default {
  async fetch(request, env) {
    try {
      return await handleRequest(request, env);
    } catch (err) {
      return json({ ok: false, error: err && err.message ? err.message : 'erro' }, 400);
    }
  },

  async scheduled(event, env) {
    const result = await fireDueReminders(env, new Date());
    console.log(`[luna-push] cron: devices=${result.devices} fired=${result.fired} enviados=${result.sent}`);
    return result;
  }
};
