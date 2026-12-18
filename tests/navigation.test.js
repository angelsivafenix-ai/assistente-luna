const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const appjs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeApp() {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  window.fetch = () => Promise.reject(new Error('offline'));
  window.Element.prototype.scrollTo = function() {};
  window.addEventListener('error', () => {});
  // Carrega o CSS para que getComputedStyle reflita o CSS real.
  const style = window.document.createElement('style');
  style.textContent = css;
  window.document.head.appendChild(style);
  window.eval(appjs);
  return window;
}

// Simula o toque real do Android: touchstart -> touchend -> click
function tap(win, el) {
  const rect = { left: 0, top: 0, width: 100, height: 40 };
  const touch = { clientX: 10, clientY: 10, target: el };
  const opts = { bubbles: true, cancelable: true, touches: [touch], changedTouches: [touch], targetTouches: [touch] };
  el.dispatchEvent(new win.TouchEvent('touchstart', opts));
  el.dispatchEvent(new win.TouchEvent('touchend', opts));
  el.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
}

test('barra lateral navega com toque real (touchend)', async (t) => {
  const w = makeApp();
  t.after(() => w.close());
  await sleep(300);
  const doc = w.document;

  for (const view of ['chat', 'advice', 'notes', 'tasks', 'mood', 'horoscope', 'profile', 'settings', 'today']) {
    const btn = doc.querySelector(`.nav-item[data-view="${view}"]`);
    assert.ok(btn, `botão ${view} existe`);
    tap(w, btn);
    await sleep(30);
    assert.ok(
      doc.querySelector('#view-' + view).classList.contains('active'),
      `tela ${view} deveria ficar ativa após o toque`
    );
    assert.equal(doc.querySelector('#viewTitle').textContent.length > 0, true);
  }
});

test('menu hambúrguer abre a sidebar com toque', async (t) => {
  const w = makeApp();
  t.after(() => w.close());
  await sleep(300);
  const doc = w.document;
  tap(w, doc.querySelector('#menuBtn'));
  await sleep(30);
  assert.ok(doc.querySelector('#sidebar').classList.contains('open'), 'a sidebar deve abrir');
});

test('card do conselho do dia abre conselhos com toque', async (t) => {
  const w = makeApp();
  t.after(() => w.close());
  await sleep(300);
  const doc = w.document;
  tap(w, doc.querySelector('.sidebar-footer .daily-card'));
  await sleep(30);
  assert.ok(doc.querySelector('#view-advice').classList.contains('active'));
});

test('card do perfil na sidebar abre perfil com toque', async (t) => {
  const w = makeApp();
  t.after(() => w.close());
  await sleep(300);
  const doc = w.document;
  tap(w, doc.querySelector('.sidebar-user'));
  await sleep(30);
  assert.ok(doc.querySelector('#view-profile').classList.contains('active'));
});

test('elementos decorativos/animados não capturam toques', async (t) => {
  const w = makeApp();
  t.after(() => w.close());
  await sleep(300);
  const doc = w.document;

  // O brilho do perfil, a órbita da marca e as névoas cósmicas ficavam
  // por cima dos controles e "engoliam" os toques no WebView do Android.
  ['.profile-hero-glow', '.brand-orbit', '.cosmic-glow', '.space-field', '.christmas-decor'].forEach(sel => {
    const el = doc.querySelector(sel);
    if (!el) return;
    const pe = w.getComputedStyle(el).pointerEvents;
    assert.equal(pe, 'none', `${sel} não pode capturar toques (pointer-events: ${pe})`);
  });

  // O card de perfil (que tem o brilho dentro) precisa continuar clicável.
  const glow = doc.querySelector('.profile-hero-glow');
  assert.ok(glow, 'o brilho do perfil existe');
  const pe = w.getComputedStyle(glow).pointerEvents;
  assert.equal(pe, 'none');
});
