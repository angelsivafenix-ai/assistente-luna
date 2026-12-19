const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const swSource = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Cria um escopo mínimo que imita o global de um Service Worker e executa o sw.js.
function createSwContext(options = {}) {
  const listeners = {};
  const openedWindows = [];
  const fetchCalls = [];
  const fetchImpl = options.fetch || (() => Promise.reject(new Error('offline')));
  const cacheStore = options.cacheStore || {};

  const origin = options.origin || 'https://luna.example';
  const href = options.href || 'https://luna.example/index.html';

  function cacheKey(key) {
    return typeof key === 'string' ? key : key.url;
  }

  const sandbox = {
    console,
    URL,
    Response: class Response {
      constructor(body, init) {
        this.body = body;
        this.status = (init && init.status) || 200;
        this.statusText = (init && init.statusText) || '';
        this.headers = (init && init.headers) || {};
        this.ok = this.status >= 200 && this.status < 300;
        this.type = 'basic';
      }
      clone() { return this; }
    },
    self: {
      location: { origin, href },
      addEventListener(type, cb) { listeners[type] = cb; },
      skipWaiting() {},
      clients: {
        matchAll: async () => [],
        openWindow: async (url) => { openedWindows.push(url); },
        claim: async () => {}
      }
    },
    caches: {
      open: async () => ({
        addAll: async () => {},
        put: async () => {},
        match: async (key) => cacheStore[cacheKey(key)] || null,
        keys: async () => Object.keys(cacheStore)
      }),
      match: async (key) => cacheStore[cacheKey(key)] || null,
      keys: async () => Object.keys(cacheStore),
      delete: async () => true
    },
    fetch: (req) => { fetchCalls.push(req); return fetchImpl(req); }
  };
  sandbox.globalThis = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(swSource, sandbox);

  return { sandbox, listeners, openedWindows, fetchCalls };
}

function makeRequest(url, mode = 'navigate', accept = 'text/html') {
  return {
    url,
    mode,
    method: 'GET',
    headers: { get: (name) => (name === 'accept' ? accept : null) }
  };
}

function makeEvent() {
  const event = {
    _waited: null,
    _responded: null,
    waitUntil(promise) { this._waited = promise; },
    respondWith(promise) { this._responded = promise; }
  };
  return event;
}

test('sw: clique em notificação bloqueia URL de origem externa', async () => {
  const { listeners, openedWindows } = createSwContext();
  const event = makeEvent();
  event.notification = { close() {} };
  event.notification.data = { url: 'https://evil.example/phish' };

  listeners.notificationclick(event);
  await event._waited;
  await sleep(10);

  assert.equal(openedWindows.length, 1);
  assert.notEqual(openedWindows[0], 'https://evil.example/phish');
  assert.equal(openedWindows[0], './');
});

test('sw: clique em notificação permite URL da mesma origem', async () => {
  const { listeners, openedWindows } = createSwContext();
  const event = makeEvent();
  event.notification = { close() {} };
  event.notification.data = { url: 'https://luna.example/tarefas' };

  listeners.notificationclick(event);
  await event._waited;
  await sleep(10);

  assert.equal(openedWindows.length, 1);
  assert.equal(openedWindows[0], 'https://luna.example/tarefas');
});

test('sw: navegação offline devolve o app shell cacheado', async () => {
  const shell = { cached: true, url: './index.html' };
  const { listeners } = createSwContext({ cacheStore: { './index.html': shell } });
  const event = makeEvent();
  event.request = makeRequest('https://luna.example/hoje', 'navigate');

  listeners.fetch(event);
  const res = await event._responded;
  await sleep(10);

  assert.equal(res, shell);
});

test('sw: navegação offline sem cache devolve 504', async () => {
  const { listeners } = createSwContext({ cacheStore: {} });
  const event = makeEvent();
  event.request = makeRequest('https://luna.example/hoje', 'navigate');

  listeners.fetch(event);
  const res = await event._responded;
  await sleep(10);

  assert.equal(res.status, 504);
});
