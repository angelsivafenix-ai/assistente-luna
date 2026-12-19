const test = require('node:test');
const assert = require('node:assert/strict');

const {
  zonedToUtc,
  zonedParts,
  parseHM,
  dayKeyIn
} = require('../datetime.js');

test('parseHM aceita horários válidos e rejeita inválidos', () => {
  assert.deepEqual(parseHM('09:30'), { hour: 9, minute: 30 });
  assert.deepEqual(parseHM('23:59'), { hour: 23, minute: 59 });
  assert.equal(parseHM('24:00'), null);
  assert.equal(parseHM('12:60'), null);
  assert.equal(parseHM('abc'), null);
  assert.equal(parseHM(''), null);
});

test('zonedToUtc converte horário local para UTC', () => {
  // 09:00 em São Paulo (UTC-3) = 12:00 UTC
  const utc = zonedToUtc(2026, 12, 11, 9, 0, 'America/Sao_Paulo');
  assert.equal(utc.toISOString(), '2026-12-11T12:00:00.000Z');

  // 00:00 em São Paulo = 03:00 UTC do mesmo dia
  const meiaNoite = zonedToUtc(2026, 12, 11, 0, 0, 'America/Sao_Paulo');
  assert.equal(meiaNoite.toISOString(), '2026-12-11T03:00:00.000Z');
});

test('zonedToUtc respeita horário de verão', () => {
  // Janeiro em São Paulo é UTC-3
  const verao = zonedToUtc(2026, 1, 15, 10, 0, 'America/Sao_Paulo');
  assert.equal(verao.toISOString(), '2026-01-15T13:00:00.000Z');
});

test('dayKeyIn usa o dia local do fuso', () => {
  // 02:00 UTC já é 23:00 do dia anterior em São Paulo
  const instante = new Date('2026-12-11T02:00:00.000Z');
  assert.equal(dayKeyIn(instante, 'America/Sao_Paulo'), '2026-12-10');
  assert.equal(dayKeyIn(instante, 'UTC'), '2026-12-11');
});

test('zonedParts devolve as partes da data no fuso', () => {
  const p = zonedParts(new Date('2026-12-11T12:00:00.000Z'), 'America/Sao_Paulo');
  assert.equal(p.year, 2026);
  assert.equal(p.month, 12);
  assert.equal(p.day, 11);
  assert.equal(p.hour, 9);
  assert.equal(p.minute, 0);
});

test('mark-fired aceita formato antigo id/date/time (compat) e formato key', async () => {
  const { spawn } = require('node:child_process');
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const http = require('node:http');

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'luna-push-test-'));
  const port = 18787;
  const child = spawn(process.execPath, ['server/server.js'], {
    cwd: path.join(__dirname, '..', '..'),
    env: { ...process.env, PORT: String(port), LUNA_PUSH_DATA_DIR: dataDir },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  const waitReady = () => new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error('server timeout: ' + out)), 5000);
    child.stdout.on('data', (d) => { out += d.toString(); if (out.includes('ouvindo')) { clearTimeout(timer); resolve(out); } });
    child.stderr.on('data', (d) => { out += d.toString(); });
    child.on('exit', (code) => { clearTimeout(timer); reject(new Error('server exited ' + code + ': ' + out)); });
  });

  const req = (method, p, body) => new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : '';
    const r = http.request({ hostname: '127.0.0.1', port, path: p, method, headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, (res) => {
      let buf = ''; res.on('data', c => buf += c); res.on('end', () => resolve({ status: res.statusCode, body: buf ? JSON.parse(buf) : null }));
    });
    r.on('error', reject);
    r.write(data); r.end();
  });

  try {
    await waitReady();
    await req('POST', '/api/reminders', { deviceId: 'dev1', timezone: 'America/Sao_Paulo', items: [{ id: 'r1', time: '09:00', date: '2026-12-20', text: 'Oi', enabled: true }] });
    const r1 = await req('POST', '/api/mark-fired', { deviceId: 'dev1', id: 'r1', date: '2026-12-20', time: '09:00' });
    assert.equal(r1.body.ok, true);

    const r2 = await req('POST', '/api/mark-fired', { deviceId: 'dev1', key: 'habit-h1@2026-12-20' });
    assert.equal(r2.body.ok, true);

    const saved = JSON.parse(fs.readFileSync(path.join(dataDir, 'reminders.json'), 'utf8'));
    assert.ok(saved.dev1.fired['r1@2026-12-20 09:00']);
    assert.ok(saved.dev1.fired['habit-h1@2026-12-20']);
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => child.on('exit', r));
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
