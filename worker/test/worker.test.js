/* Teste local do Worker da Luna:
   - sobe um endpoint HTTPS falso (o "navegador")
   - assina uma subscription como o navegador faria
   - chama o Worker (fetch handler) com um KV em memória
   - DESCIFRA o payload recebido com a biblioteca de REFERÊNCIA do Node
     (http_ece, a mesma usada pelo web-push que conversa com o FCM)
     -> prova que o que o Worker gera é compatível com o padrão real

   Roda sem Cloudflare: npm test
*/
import test from 'node:test';
import assert from 'node:assert/strict';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

// o endpoint de push do teste usa certificado autoassinado
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import worker from '../src/index.js';
import { generateVapidKeys, serializeVapidKeys } from '../src/crypto.js';

// referência de decifragem (a mesma pilha que o FCM consome);
// instala como devDependency do Worker, mas cai para a cópia do server/
// caso alguém rode o teste antes do npm install.
let httpEce;
try {
  httpEce = (await import('http_ece')).default;
} catch {
  httpEce = (await import('../../server/node_modules/http_ece/ece.js')).default;
}

const BASE = 'http://127.0.0.1:8907';

const fakePushServers = [];
let received = [];

// ---------- VAPID de teste ----------
const vapid = await serializeVapidKeys(await generateVapidKeys());

// ---------- KV em memória ----------
function makeKV() {
  const store = new Map();
  return {
    store,
    async get(k) { return store.has(k) ? store.get(k) : null; },
    async put(k, v) { store.set(k, v); },
    async delete(k) { store.delete(k); }
  };
}

const kv = makeKV();
const env = {
  LUNA_DATA: kv,
  VAPID_PUBLIC_KEY: vapid.publicKey,
  VAPID_PRIVATE_KEY: vapid.privateKey,
  VAPID_SUBJECT: 'mailto:teste@luna.local',
  ADMIN_TOKEN: 'luna-admin'
};

// ---------- helpers ----------
function makeSelfSignedCert() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'luna-worker-cert-'));
  const key = path.join(dir, 'key.pem');
  const cert = path.join(dir, 'cert.pem');
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', key, '-out', cert, '-days', '2', '-subj', '/CN=localhost'
  ], { stdio: 'ignore' });
  return { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
}

async function startFakePush(tag) {
  const creds = makeSelfSignedCert();
  const s = https.createServer(creds, (req, res) => {
    const chunks = [];
    req.on('data', (d) => chunks.push(Buffer.from(d)));
    req.on('end', () => {
      received.push({
        tag,
        headers: req.headers,
        body: Buffer.concat(chunks).toString('base64url')
      });
      res.writeHead(201, { 'Content-Type': 'text/plain' });
      res.end('ok');
    });
  });
  s.keepAliveTimeout = 100;
  fakePushServers.push(s);
  await new Promise((resolve) => s.listen(0, '127.0.0.1', resolve));
  return s.address().port;
}

// gera o par de chaves do "navegador" (receiver) + o segredo de auth
function makeReceiver() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const authSecret = crypto.randomBytes(16);
  return {
    ecdh,
    authSecret,
    subscription: {
      keys: {
        p256dh: ecdh.getPublicKey().toString('base64url'),
        auth: authSecret.toString('base64url')
      }
    }
  };
}

// decifra com a referência do Node (http_ece)
function decryptWithReference(msg, receiver) {
  const body = Buffer.from(msg.body, 'base64url');
  // o rs precisa estar em big-endian (RFC 8188) -> o navegador real exigiria isso
  const rs = body.readUInt32BE(16);
  assert.equal(rs, 4096, 'o tamanho do registro deve ser 4096 em big-endian');

  const plain = httpEce.decrypt(body, {
    version: 'aes128gcm',
    privateKey: receiver.ecdh,
    authSecret: receiver.authSecret.toString('base64url')
  });
  return plain.toString('utf8');
}

// ---------- testes ----------
test('subscribe + self-test entrega notificação criptografada (decifrada pela referência)', async () => {
  const fakePort = await startFakePush('self-test');
  const endpoint = `https://127.0.0.1:${fakePort}/push/worker`;
  const receiver = makeReceiver();

  const subRes = await worker.fetch(new Request(`${BASE}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: 'worker-device', endpoint,
      keys: receiver.subscription.keys, platform: 'web'
    })
  }), env);
  assert.equal(subRes.status, 200);

  const testRes = await worker.fetch(new Request(`${BASE}/api/self-test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'worker-device', body: 'Olá da Luna!' })
  }), env);
  const result = await testRes.json();
  assert.equal(result.ok, true, `o envio deveria ter sido aceito: ${JSON.stringify(result)}`);

  const minhas = received.filter((r) => r.tag === 'self-test');
  assert.equal(minhas.length, 1, 'a notificação deveria ter chegado');
  assert.match(minhas[0].headers.authorization || '', /vapid t=/);
  assert.match(minhas[0].headers.authorization || '', /k=/);
  assert.equal(minhas[0].headers['content-encoding'], 'aes128gcm');

  // decifra com a referência e confere o conteúdo
  const plain = decryptWithReference(minhas[0], receiver);
  const payload = JSON.parse(plain);
  assert.equal(payload.body, 'Olá da Luna!');
  assert.equal(payload.title, 'Luna 🌙');
});

test('subscribe sem deviceId é rejeitado', async () => {
  const res = await worker.fetch(new Request(`${BASE}/api/subscribe`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: 'x', keys: { p256dh: 'a', auth: 'b' } })
  }), env);
  assert.equal(res.status, 400);
  assert.equal((await res.json()).ok, false);
});

test('notify exige token de administrador', async () => {
  const semToken = await worker.fetch(new Request(`${BASE}/api/notify`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'x', body: 'y' })
  }), env);
  assert.equal(semToken.status, 401);

  const comToken = await worker.fetch(new Request(`${BASE}/api/notify?token=luna-admin`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'x', body: 'y' })
  }), env);
  assert.equal(comToken.status, 200);
});

test('lembrete agendado dispara na hora correta (fuso America/Sao_Paulo)', async () => {
  const fakePort = await startFakePush('lembrete');
  const endpoint = `https://127.0.0.1:${fakePort}/push/lembrete`;
  const receiver = makeReceiver();

  await worker.fetch(new Request(`${BASE}/api/subscribe`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'worker-lembrete', endpoint, keys: receiver.subscription.keys })
  }), env);

  // agendamos para daqui a ~10 segundos no fuso de São Paulo
  // agendamos para o minuto atual no fuso de São Paulo.
  // (usar o minuto atual deixa o teste determinístico: com "agora + 10s" o
  //  teste quebrava justamente quando o minuto virava no meio da execução)
  const agora = new Date();
  const p = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(agora).reduce((acc, part) => {
    if (part.type !== 'literal') acc[part.type] = part.value;
    return acc;
  }, {});
  const hhmm = `${p.hour}:${p.minute}`;
  const date = `${p.year}-${p.month}-${p.day}`;

  await worker.fetch(new Request(`${BASE}/api/reminders`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: 'worker-lembrete', timezone: 'America/Sao_Paulo',
      items: [{ id: 'lem-worker', time: hhmm, date, text: 'Lembrete de teste', enabled: true }]
    })
  }), env);

  // o cron do worker roda a cada minuto; aqui chamamos o handler direto
  const antes = received.filter((r) => r.tag === 'lembrete').length;
  const cronResult = await worker.scheduled({}, env, {});
  await new Promise((r) => setTimeout(r, 2500));

  const chegou = received.filter((r) => r.tag === 'lembrete').slice(antes);
  console.log('  cron:', JSON.stringify(cronResult), '| lembretes recebidos:', chegou.length);
  assert.ok(chegou.length >= 1, 'o lembrete agendado deveria ter disparado');
  const plain = JSON.parse(decryptWithReference(chegou[0], receiver));
  assert.equal(plain.body, 'Lembrete de teste');
});

test('mark-fired aceita formato antigo id/date/time e evita reenvio', async () => {
  const localKv = makeKV();
  const localEnv = { ...env, LUNA_DATA: localKv };
  const fakePort = await startFakePush('mark-fired-compat');
  const endpoint = `https://127.0.0.1:${fakePort}/push/compat`;
  const receiver = makeReceiver();

  await worker.fetch(new Request(`${BASE}/api/subscribe`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'compat-device', endpoint, keys: receiver.subscription.keys })
  }), localEnv);

  const agora = new Date();
  const p = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  }).formatToParts(agora).reduce((acc, part) => {
    if (part.type !== 'literal') acc[part.type] = part.value;
    return acc;
  }, {});
  const hhmm = `${p.hour}:${p.minute}`;
  const date = `${p.year}-${p.month}-${p.day}`;

  await worker.fetch(new Request(`${BASE}/api/reminders`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId: 'compat-device', timezone: 'America/Sao_Paulo',
      items: [{ id: 'lem-compat', time: hhmm, date, text: 'Não deve duplicar', enabled: true }]
    })
  }), localEnv);

  const markRes = await worker.fetch(new Request(`${BASE}/api/mark-fired`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'compat-device', id: 'lem-compat', date, time: hhmm })
  }), localEnv);
  const mark = await markRes.json();
  assert.equal(mark.ok, true);

  const before = received.filter((r) => r.tag === 'mark-fired-compat').length;
  const cronResult = await worker.scheduled({}, localEnv, {});
  await new Promise((r) => setTimeout(r, 1500));
  const after = received.filter((r) => r.tag === 'mark-fired-compat').length;
  assert.equal(after - before, 0, `não deveria reenviar; cron=${JSON.stringify(cronResult)}`);
});

test.after(async () => {
  for (const s of fakePushServers) {
    await new Promise((r) => s.close(r));
    s.closeAllConnections?.();
  }
});
