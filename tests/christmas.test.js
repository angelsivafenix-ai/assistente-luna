const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const appjs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Cria o app com a data do sistema "falsificada" para testar a janela natalina.
function createAppOnDate(year, month, day) {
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
  window.confirm = () => true;
  window.prompt = () => null;
  window.addEventListener('error', () => {});

  const RealDate = window.Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) {
        super(year, month - 1, day, 12, 0, 0, 0);
      } else {
        super(...args);
      }
    }
    static now() {
      return new RealDate(year, month - 1, day, 12, 0, 0, 0).getTime();
    }
  }
  window.Date = FakeDate;
  window.eval(appjs);
  return window;
}

test('Natal ativo em 25 de dezembro: enfeites e chapéu da Luna aparecem', async (t) => {
  const w = createAppOnDate(2026, 12, 25);
  t.after(() => w.close());
  await sleep(300);

  const doc = w.document;
  assert.ok(doc.body.classList.contains('christmas-season'), 'o corpo deve receber a classe natalina');
  assert.ok(doc.querySelector('#christmasDecor'), 'a decoração de Natal deve existir');
  assert.ok(doc.querySelector('.luna-santa-hat'), 'a Luna deve usar chapéu de Natal');
  assert.ok(doc.querySelector('#chatMessages .message.bot .luna-santa-hat'), 'o chapéu deve aparecer no chat');
  assert.match(doc.querySelector('#greetingText').textContent, /🎄/);
});

test('Natal removido no dia 26 (meia-noite) e Ano Novo ativo (semana do Ano Novo)', async (t) => {
  const w = createAppOnDate(2026, 12, 26);
  t.after(() => w.close());
  await sleep(300);

  const doc = w.document;
  assert.equal(doc.body.classList.contains('christmas-season'), false, 'a classe natalina deve ser removida');
  assert.equal(doc.body.classList.contains('newyear-season'), true, 'a classe de Ano Novo deve ficar ativa');
  assert.equal(doc.querySelector('#chatMessages .message.bot .luna-santa-hat'), null, 'o chapéu de Natal deve sumir do chat');
  assert.ok(doc.querySelector('#chatMessages .message.bot .luna-newyear-hat'), 'o enfeite de Ano Novo deve aparecer no chat');
  assert.match(doc.querySelector('#greetingText').textContent, /🎆/);
  assert.match(doc.querySelector('.seasonal-banner').textContent, /Ano Novo/);
});

test('Réveillon (31/dez) mostra mensagem especial de Ano Novo', async (t) => {
  const w = createAppOnDate(2026, 12, 31);
  t.after(() => w.close());
  await sleep(300);
  const doc = w.document;
  assert.equal(doc.body.classList.contains('newyear-season'), true);
  assert.match(doc.querySelector('.seasonal-banner').textContent, /Réveillon/);
  assert.match(doc.querySelector('#greetingText').textContent, /🥂/);
});

test('Ano Novo ativo em 1º de janeiro e removido depois da semana', async (t) => {
  const w = createAppOnDate(2027, 1, 1);
  t.after(() => w.close());
  await sleep(300);
  const doc = w.document;
  assert.equal(doc.body.classList.contains('christmas-season'), false);
  assert.equal(doc.body.classList.contains('newyear-season'), true);
  assert.ok(doc.querySelector('#chatMessages .message.bot .luna-newyear-hat'));
  assert.match(doc.querySelector('#greetingText').textContent, /🎆/);

  const w2 = createAppOnDate(2027, 1, 7);
  t.after(() => w2.close());
  await sleep(300);
  assert.equal(w2.document.body.classList.contains('newyear-season'), false);
  assert.equal(w2.document.querySelector('#chatMessages .message.bot .luna-newyear-hat'), null);
});

test('Natal inativo nos outros dias do ano', async (t) => {
  const w = createAppOnDate(2026, 11, 30);
  t.after(() => w.close());
  await sleep(300);

  assert.equal(w.document.body.classList.contains('christmas-season'), false);
  assert.equal(w.document.body.classList.contains('newyear-season'), false);
  assert.equal(w.document.querySelector('#chatMessages .message.bot .luna-santa-hat'), null);
  assert.equal(w.document.querySelector('#chatMessages .message.bot .luna-newyear-hat'), null);
});
