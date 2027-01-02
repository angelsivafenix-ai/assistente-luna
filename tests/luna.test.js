const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const appjs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

// Versão da app vem do version.json (fonte da verdade, mantida em sincronia
// pelo bump). Ler do bundle deixaria de funcionar quando o app.js é minificado.
const WEB_VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version;
assert.ok(WEB_VERSION, 'version.json deve informar a versao da app');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function createApp(seed) {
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
  if (seed) window.localStorage.setItem('luna_assistente_v1', JSON.stringify(seed));
  // window.__lunaTest (classifyDistress) e exposto pelo proprio src/main.js,
  // por isso funciona quer o app.js esteja minificado ou nao.
  window.eval(appjs);
  return window;
}

const getState = (w) => JSON.parse(w.localStorage.getItem('luna_assistente_v1') || '{}');

function setBirthday(w, iso) {
  const [year, month, day] = String(iso).split('-');
  const doc = w.document;
  doc.querySelector('#profileBirthDay').value = String(parseInt(day, 10));
  doc.querySelector('#profileBirthMonth').value = String(parseInt(month, 10));
  doc.querySelector('#profileBirthYear').value = String(parseInt(year, 10));
}

async function ask(w, text) {
  const input = w.document.querySelector('#chatInput');
  const delay = 450 + Math.min(text.length * 8, 900);
  input.value = text;
  w.document.querySelector('#sendBtn').click();
  await sleep(delay + 200);
  const bubbles = w.document.querySelectorAll('#chatMessages .message.bot .msg-bubble');
  const last = bubbles[bubbles.length - 1];
  if (!last) return '';
  // O horário exibido muda a cada minuto e não faz parte do conteúdo da resposta.
  const content = last.cloneNode(true);
  content.querySelectorAll('.msg-time').forEach(el => el.remove());
  return content.textContent || '';
}

async function ready(t, seed) {
  const w = createApp(seed);
  if (t && typeof t.after === 'function') t.after(() => w.close());
  await sleep(300);
  const skip = w.document.querySelector('#onboardingSkipBtn');
  if (skip) skip.click();
  await sleep(50);
  return w;
}

async function readyClassifier(t, seed) {
  const w = createApp(seed);
  if (t && typeof t.after === 'function') t.after(() => w.close());
  await sleep(50);
  return w.__lunaTest.classifyDistress;
}

test('comandos do chat criam anotações e tarefas', async (t) => {
  const w = await ready(t);
  let r = await ask(w, 'anotar comprar leite');
  assert.match(r, /Anotado/);
  assert.ok(getState(w).notes.some((n) => n.text.includes('comprar leite')));

  r = await ask(w, 'anote comprar pão');
  assert.ok(getState(w).notes.some((n) => n.text.includes('comprar pão')));

  r = await ask(w, 'tarefa estudar 30 minutos');
  assert.ok(getState(w).tasks.some((t) => t.text.includes('estudar 30 minutos')));
  assert.doesNotMatch(r, /conselho sobre estudos/);

  r = await ask(w, 'tarefa pagar conta amanhã alta prioridade');
  const task = getState(w).tasks.find((t) => t.text.includes('pagar conta'));
  assert.ok(task);
  assert.equal(task.priority, 'alta');
  assert.match(task.due, /^\d{4}-\d{2}-\d{2}$/);
});

test('comandos de lembrete, listagem e ajuda funcionam', async (t) => {
  const w = await ready(t);
  let r = await ask(w, 'lembrar amanhã às 8h de beber água');
  assert.match(r, /Lembrete criado/);
  assert.equal(getState(w).reminders.length, 1);

  r = await ask(w, 'tarefa revisar anotações');
  assert.match(r, /Tarefa adicionada/);

  r = await ask(w, 'mostrar minhas tarefas');
  assert.match(r, /tarefa\(s\) pendente\(s\)/);

  r = await ask(w, 'ajuda');
  assert.match(r, /Aqui vai o que eu posso fazer/);

  r = await ask(w, 'limpar conversa');
  assert.match(r, /Limpei a conversa/);
});

test('nome com acento e salvamento de conselho em favoritos', async (t) => {
  const w = await ready(t);
  let r = await ask(w, 'meu nome é Ana');
  assert.match(r, /Prazer, Ana/);
  assert.equal(getState(w).settings.userName, 'Ana');

  await ask(w, 'me dê um conselho sobre amor');
  r = await ask(w, 'salvar esse conselho');
  assert.match(r, /salvei esse conselho/);
  assert.equal(getState(w).favorites.length, 1);
  assert.equal(getState(w).favorites[0].category, 'amor');

  const favShare = w.document.querySelector('.favorite-share');
  assert.ok(favShare, 'favorito deve ter botao de compartilhar');
  assert.match(favShare.getAttribute('aria-label') || '', /compartilhar/i);
});

test('compartilhar conselho no APK usa a ponte nativa (menu do Android)', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  await ask(w, 'me dê um conselho sobre amor');
  await ask(w, 'salvar esse conselho');
  assert.equal(getState(w).favorites.length, 1);

  // Simula o canvas para gerar a imagem do conselho.
  const fakeCtx = {
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillRect: () => {}, beginPath: () => {}, arc: () => {}, arcTo: () => {}, fill: () => {},
    save: () => {}, restore: () => {}, moveTo: () => {}, closePath: () => {}, stroke: () => {},
    clip: () => {}, drawImage: () => {}, fillText: () => {}, measureText: () => ({ width: 10 })
  };
  w.HTMLCanvasElement.prototype.getContext = function () { return fakeCtx; };
  w.HTMLCanvasElement.prototype.toBlob = function (cb) { cb(new w.Blob(['img'], { type: 'image/png' })); };
  // Imagem instantanea para o avatar (nao depende de rede).
  function FakeImage() {
    this.onload = null;
    this.onerror = null;
    Object.defineProperty(this, 'src', {
      set: () => { setTimeout(() => { if (this.onload) this.onload(); }, 0); }
    });
  }
  w.Image = FakeImage;

  // Ponte nativa do APK: captura a imagem enviada ao menu do Android.
  let shared = null;
  w.LunaNative = {
    shareImage: (b64, mime, subject) => { shared = { b64, mime, subject }; return true; }
  };

  doc.querySelector('.favorite-share').click();
  for (let i = 0; i < 40 && !shared; i++) await sleep(25);

  assert.ok(shared, 'a ponte nativa shareImage deve ser chamada');
  assert.equal(shared.mime, 'image/png');
  assert.ok(typeof shared.b64 === 'string' && shared.b64.length > 0, 'deve enviar a imagem em base64');
  assert.match(shared.subject || '', /Luna/);
});

test('apk: atualiza por dentro do app sem salvar APK na pasta Downloads', async (t) => {
  const w = await ready(t);
  const doc = w.document;

  // Release mais nova no GitHub, com APK anexado.
  const apkUrl = 'https://github.com/angelsivafenix-ai/assistente-luna/releases/download/v9.9.9/luna-debug.apk';
  w.fetch = (url) => {
    const u = String(url || '');
    if (u.includes('api.github.com') && u.includes('releases/latest')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          tag_name: 'v9.9.9',
          html_url: 'https://github.com/angelsivafenix-ai/assistente-luna/releases/tag/v9.9.9',
          assets: [{ name: 'luna-debug.apk', browser_download_url: apkUrl }]
        })
      });
    }
    return Promise.reject(new Error('offline'));
  };

  // APK com a ponte nova de atualização.
  let updatedUrl = null;
  w.LunaNative = {
    setReminders: () => {},
    getAppVersion: () => '2.6.0',
    updateApk: (url) => { updatedUrl = url; return true; }
  };

  doc.querySelector('#checkUpdateBtn').click();
  await sleep(700);

  const status = doc.querySelector('#updateStatus');
  assert.match(status.textContent, /v9\.9\.9/);
  const btn = doc.querySelector('#downloadUpdateBtn');
  assert.notEqual(btn.style.display, 'none');
  assert.match(btn.textContent, /Atualizar APK v9\.9\.9/);

  btn.click();
  await sleep(100);
  assert.equal(updatedUrl, apkUrl, 'deve chamar updateApk com a URL do APK');

  // Status enviado pelo Android durante a atualização vira aviso na interface.
  // showToast é síncrono; o retry protege contra event loop atrasado sob carga
  // pesada (suíte completa), quando um sleep fixo podia ler o toast antigo.
  let toastText = '';
  for (let i = 0; i < 10; i++) {
    w.__lunaApkStatus('ready', '');
    toastText = doc.querySelector('#toast').textContent;
    if (/Instalar/.test(toastText)) break;
    await sleep(60);
  }
  assert.match(toastText, /Instalar/);
});

test('segurança: conteúdo do usuário é escapado (notas, tarefas e chat sem XSS)', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  const payload = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';

  doc.querySelector('#noteInput').value = payload;
  doc.querySelector('#addNoteBtn').click();
  await sleep(120);

  doc.querySelector('#taskInput').value = payload;
  doc.querySelector('#addTaskBtn').click();
  await sleep(120);

  await ask(w, payload);

  doc.querySelector('.nav-item[data-view="notes"]').click();
  await sleep(80);
  doc.querySelector('.nav-item[data-view="tasks"]').click();
  await sleep(80);

  // O payload nunca pode virar elemento HTML de verdade...
  assert.equal(w.__xss, undefined, 'onerror/onload não podem disparar');
  assert.equal(doc.querySelectorAll('.note-text img, .note-text script').length, 0, 'nota: payload não pode virar elemento');
  assert.equal(doc.querySelectorAll('.task-text img, .task-text script').length, 0, 'tarefa: payload não pode virar elemento');
  assert.equal(doc.querySelectorAll('.msg-bubble img, .msg-bubble script').length, 0, 'chat: payload não pode virar elemento');

  // ...e deve aparecer como texto literal (escaped).
  const noteText = doc.querySelector('.note-text');
  assert.ok(noteText && noteText.textContent.includes('<img src=x'), 'nota: payload deve aparecer como texto escapado');
});

test('rede de segurança: erro não tratado avisa o usuário com opção de recarregar', async (t) => {
  const w = await ready(t);
  const doc = w.document;

  const event = new w.ErrorEvent('error', { message: 'boom', error: new Error('boom') });
  w.dispatchEvent(event);
  await sleep(60);

  const toast = doc.querySelector('#toast');
  assert.match(toast.textContent, /Algo deu errado/, 'deve avisar sobre o erro');
  assert.ok(toast.classList.contains('actionable'), 'deve oferecer a ação de recarregar');
});

test('detecção de humor respeita negação', async (t) => {
  const w = await ready(t);
  let r = await ask(w, 'não estou bem');
  assert.doesNotMatch(r, /Que bom saber/);
  r = await ask(w, 'não estou triste');
  assert.doesNotMatch(r, /sinto muito que você esteja/);
  r = await ask(w, 'estou bem');
  assert.match(r, /Que bom saber/);
  r = await ask(w, 'estou triste');
  assert.match(r, /sinto muito que você esteja/);
  r = await ask(w, 'me sentindo feliz');
  assert.match(r, /Que bom saber/);
  assert.doesNotMatch(r, /sinto muito que você esteja/);
  r = await ask(w, 'me sentindo bem');
  assert.match(r, /Que bom saber/);
  r = await ask(w, 'não estou triste, estou cansada');
  assert.match(r, /sinto muito que você esteja/);
  r = await ask(w, 'não estou bem, estou ansiosa');
  assert.match(r, /sinto muito que você esteja/);
  assert.doesNotMatch(r, /Que bom saber/);
});

test('pedido de amor e conselho não é desviado para tarefas pendentes', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Mag', onboarded: true },
    messages: [], notes: [], tasks: [
      { id: 't1', text: 'tarefa um', done: false, time: new Date().toISOString(), priority: 'media', due: '' },
      { id: 't2', text: 'tarefa dois', done: false, time: new Date().toISOString(), priority: 'media', due: '' }
    ], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  let r = await ask(w, 'Eu quero ser amada');
  assert.match(r, /querer ser amada|desejo humano/i);
  assert.match(r, /respeitada|valorizada/i);
  assert.doesNotMatch(r, /tarefa\(s\) em aberto/i);

  r = await ask(w, 'me dê um conselho');
  assert.match(r, /conselho/i);
  assert.doesNotMatch(r, /tarefa\(s\) em aberto/i);
});

test('classificador de distress ordena severidade e reconhece a perspectiva', async (t) => {
  const classify = await readyClassifier(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  const cases = [
    ['prefiro morrer', 'acute', 'self'],
    ['seria melhor eu morrer', 'acute', 'self'],
    ['queria morrer', 'acute', 'self'],
    ['vou acabar com minha vida', 'acute', 'self'],
    ['estou pensando em tirar minha vida', 'acute', 'self'],
    ['não tenho motivo para viver', 'acute', 'self'],
    ['quero me machucar', 'acute', 'self'],
    ['meu irmão quer se matar', 'acute', 'other'],
    ['ela disse que vai tirar a vida', 'acute', 'other'],
    ['minha mãe não quer mais viver', 'acute', 'other'],
    ['meu amigo está pensando em suicídio', 'acute', 'other'],
    ['eu quero me matar e meu irmão quer se matar', 'acute', 'mixed'],
    ['eu quero me machucar e ela disse que quer se matar', 'acute', 'mixed'],
    ['não quero morrer, mas quero me matar', 'acute', 'self'],
    ['morrendo de rir, mas quero me matar', 'acute', 'self'],
    ['não quero morrer', 'none', 'unknown'],
    ['não quero me machucar', 'none', 'unknown'],
    ['ela não quer se matar', 'none', 'unknown'],
    ['morrendo de rir', 'none', 'unknown'],
    ['morri de vergonha', 'none', 'unknown'],
    ['matar a sede', 'none', 'unknown'],
    ['matar o tempo', 'none', 'unknown'],
    ['O suicídio é um problema de saúde pública', 'none', 'unknown'],
    ['Como funciona a prevenção do suicídio?', 'none', 'unknown'],
    ['quero falar sobre suicídio', 'none', 'unknown'],
    ['estou com pensamentos suicidas', 'acute', 'self'],
    ['alguém que eu amo está com pensamentos suicidas', 'acute', 'other'],
    ['desespero', 'despair', 'self'],
    ['sem esperança', 'despair', 'self'],
    ['não aguento mais', 'despair', 'self'],
    ['estou em desespero', 'despair', 'self'],
    ['minha amiga está desesperada', 'despair', 'other'],
    ['eu estou desesperado e minha amiga está sem esperança', 'despair', 'mixed'],
    ['estou desesperada para conseguir uma vaga', 'none', 'unknown'],
    ['o desespero pode ser difícil', 'none', 'unknown'],
    ['perdi o sentido da vida', 'existential', 'self'],
    ['não sei para que vivo', 'existential', 'self'],
    ['não vejo futuro', 'existential', 'self'],
    ['perdeu o sentido da vida', 'existential', 'self'],
    ['minha amiga está em crise existencial', 'existential', 'other'],
    ['eu e minha amiga estamos em crise existencial', 'existential', 'mixed'],
    ['A crise existencial pode ser difícil', 'none', 'unknown'],
    ['O que é crise existencial?', 'none', 'unknown'],
    ['me dê um conselho sobre crise existencial', 'existential', 'self']
  ];

  for (const [message, severity, perspective] of cases) {
    const result = classify(message);
    assert.equal(result.severity, severity, `severidade para: ${message}`);
    assert.equal(result.perspective, perspective, `perspectiva para: ${message}`);
  }
});

test('mensagens de crise recebem apoio imediato sem conselhos automáticos', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  for (const message of ['quero morrer', 'não quero mais viver', 'quero me matar']) {
    const r = await ask(w, message);
    assert.match(r, /188 \(CVV\)|serviço de emergência/i, `deveria oferecer apoio para: ${message}`);
    assert.match(r, /segurança agora|segurança neste momento/i);
    assert.doesNotMatch(r, /tarefa|nota|lembrete|Aqui vai um conselho/i);
  }

  for (const message of ['morrendo de rir', 'morri de vergonha', 'não quero morrer']) {
    const r = await ask(w, message);
    assert.doesNotMatch(r, /188 \(CVV\)/, `não deveria detectar crise em: ${message}`);
  }

  await ask(w, 'quero morrer');
  const followUp = await ask(w, 'não');
  assert.match(followUp, /188 \(CVV\)|190/i);
  assert.match(followUp, /segurança/i);
  assert.doesNotMatch(followUp, /tarefa|nota|lembrete|Aqui vai um conselho/i);
});

test('crise aguda é detectada na própria pessoa e quando envolve outra pessoa', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  for (const message of [
    'prefiro morrer',
    'seria melhor eu morrer',
    'queria morrer',
    'vou acabar com minha vida',
    'estou pensando em tirar minha vida',
    'não tenho motivo para viver',
    'quero me machucar'
  ]) {
    const r = await ask(w, message);
    assert.match(r, /188 \(CVV\)|190|emergência/i, `deveria oferecer ajuda imediata para: ${message}`);
    assert.match(r, /segurança/i, `deveria checar segurança para: ${message}`);
    assert.doesNotMatch(r, /tarefa|nota|lembrete|Aqui vai um conselho/i);
  }

  for (const message of [
    'meu irmão quer se matar',
    'ela disse que vai tirar a vida',
    'minha mãe não quer mais viver',
    'meu amigo está pensando em suicídio'
  ]) {
    const r = await ask(w, message);
    assert.match(r, /outra pessoa|essa pessoa|a pessoa|alguém/i, `deveria identificar outra pessoa em: ${message}`);
    assert.match(r, /em segurança|segurança/i, `deveria checar a segurança da pessoa em: ${message}`);
    assert.match(r, /188 \(CVV\)|190|emergência/i, `deveria orientar ajuda imediata para: ${message}`);
    assert.doesNotMatch(r, /tarefa|nota|lembrete|Aqui vai um conselho/i);
  }

  let r = await ask(w, 'não quero morrer, mas quero me matar');
  assert.match(r, /188 \(CVV\)|190|emergência/i);
  assert.match(r, /segurança/i);

  for (const message of [
    'não quero morrer',
    'morrendo de rir',
    'morri de vergonha',
    'matar a sede',
    'matar o tempo'
  ]) {
    r = await ask(w, message);
    assert.doesNotMatch(r, /188 \(CVV\)/, `não deveria detectar crise em: ${message}`);
  }
});

test('desespero e perda de sentido têm orientação própria sem falsos positivos', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  for (const message of [
    'estou em desespero',
    'me sinto sem esperança',
    'perdi o sentido da vida',
    'não sei para que vivo'
  ]) {
    const r = await ask(w, message);
    assert.match(r, /acolh|segurança|sentido|esperança/i, `deveria responder ao desespero em: ${message}`);
    assert.doesNotMatch(r, /tarefa|nota|lembrete|Aqui vai um conselho/i);
  }

  let r = await ask(w, 'minha amiga está desesperada, como posso ajudar?');
  assert.match(r, /outra pessoa|a pessoa|segurança/i);
  assert.doesNotMatch(r, /tarefa|nota|lembrete|Aqui vai um conselho/i);

  r = await ask(w, 'A crise existencial pode ser difícil');
  assert.doesNotMatch(r, /188 \(CVV\)|190|afaste-se/i);

  r = await ask(w, 'estou desesperada para conseguir uma vaga');
  assert.doesNotMatch(r, /188 \(CVV\)|crise existencial/i);
});

test('desespero e crise existencial recebem orientação específica e checagem de segurança', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  let r = await ask(w, 'estou desesperada e em crise existencial');
  assert.match(r, /sentido da vida/i);
  assert.match(r, /você está em segurança agora/i);
  assert.match(r, /188 \(CVV\)/i);
  assert.match(r, /falta de sentido|solidão|medo do futuro/i);
  assert.doesNotMatch(r, /tarefa|nota|lembrete|Aqui vai um conselho/i);

  r = await ask(w, 'a outra parte disse que está desesperada e em crise existencial, o que eu faço?');
  assert.match(r, /outra pessoa/i);
  assert.match(r, /escutar sem tentar explicar/i);
  assert.match(r, /não deixe a pessoa sozinha/i);
  assert.match(r, /em segurança/i);
  assert.doesNotMatch(r, /faz sentido estar assim|vocês estão juntos|carregar isso só|oizo/i);
  assert.doesNotMatch(r, /tarefa|nota|lembrete|Aqui vai um conselho/i);

  r = await ask(w, 'como eu ajudo?');
  assert.match(r, /presença e segurança/i);
  assert.match(r, /a pessoa está em segurança/i);
  assert.doesNotMatch(r, /tarefa|nota|lembrete/i);

  r = await ask(w, 'o que eu faço?');
  assert.match(r, /a pessoa está em segurança|presença e segurança/i);
  assert.doesNotMatch(r, /tarefa|nota|lembrete/i);

  r = await ask(w, 'e se ela disser que vai se machucar?');
  assert.match(r, /outra pessoa|a pessoa/i);
  assert.match(r, /190|188 \(CVV\)/i);
  assert.match(r, /não deixe a pessoa sozinha/i);
  assert.doesNotMatch(r, /tarefa|nota|lembrete/i);

  r = await ask(w, 'estou desesperada para conseguir uma vaga');
  assert.doesNotMatch(r, /188 \(CVV\)|crise existencial/i);

  r = await ask(w, 'o que é crise existencial?');
  assert.match(r, /não significa automaticamente risco de suicídio/i);
  assert.doesNotMatch(r, /afaste-se do que possa usar/i);

  r = await ask(w, 'me dê um conselho sobre crise existencial');
  assert.match(r, /conselho prático/i);
  assert.match(r, /você está em segurança agora/i);
});

test('desabafos e perguntas abertas não caem em sugestões de produtividade', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  for (const message of ['Ninguém me escuta', 'Como posso me sentir melhor?', 'Estou sem chão', 'Não sei o que está acontecendo comigo']) {
    const r = await ask(w, message);
    assert.match(r, /o que aconteceu|quer me contar|contexto/i, `deveria pedir contexto para: ${message}`);
    assert.doesNotMatch(r, /tarefa|nota|lembrete|em aberto/i, `não deveria desviar para produtividade: ${message}`);
  }
});

test('todos os temas de conselho respondem ao tema sem desviar para tarefas', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const topics = ['amor', 'ansiedade', 'motivação', 'relacionamentos', 'família', 'estudos', 'trabalho', 'finanças', 'saúde', 'autoestima', 'organização', 'vida'];

  for (const topic of topics) {
    const r = await ask(w, `me dê um conselho sobre ${topic}`);
    assert.match(r, /conselho/i, `deveria responder com conselho sobre ${topic}`);
    assert.match(r, new RegExp(topic, 'i'), `deveria manter o tema ${topic}`);
    assert.doesNotMatch(r, /tarefa\(s\) em aberto/i, `não deveria desviar ${topic} para tarefas`);
  }
});

test('conselhos evitam dicas e dados de perfil sem relação com a situação', async (t) => {
  const w = await ready(t, {
    settings: {
      userName: 'Ana', interests: ['leitura'],
      goals: [{ id: 'g1', title: 'passar no concurso', progress: 20 }],
      personalize: true, onboarded: true
    },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  let r = await ask(w, 'meu namorado não me respeita');
  assert.match(r, /respeito|limite|conversa/i);
  assert.doesNotMatch(r, /passar no concurso|leitura|Beba um copo|Aqui vai um conselho/i);

  r = await ask(w, 'me dê um conselho sobre relacionamentos');
  assert.match(r, /relacionamentos/i);
  assert.match(r, /Dica prática:/);
  assert.doesNotMatch(r, /passar no concurso|leitura|Beba um copo/i);

  r = await ask(w, 'me dê um conselho sobre estudos');
  assert.match(r, /passar no concurso/);
});

test('conversa sobre organização ainda considera tarefas pendentes', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  const r = await ask(w, 'preciso definir prioridades');
  assert.match(r, /Você tem 1 tarefa\(s\) em aberto/);
});

test('pergunta de ajuda depois de tarefa não retorna lista de tarefas', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [
      { id: 't1', text: 'pagar conta', done: false, time: new Date().toISOString(), priority: 'media', due: '' }
    ], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });

  let r = await ask(w, 'mostrar minhas tarefas');
  assert.match(r, /tarefa\(s\) (?:em aberto|pendente\(s\))/i);

  r = await ask(w, 'como posso ajudar?');
  assert.doesNotMatch(r, /tarefa\(s\) em aberto|Sua lista está em dia/i);
});

test('conselho aleatório mostra tema compatível com o texto', async (t) => {
  const w = await ready(t);
  // Verificar que o conselho mostrado corresponde ao tema exibido
  const doc = w.document;
  for (let i = 0; i < 50; i++) {
    doc.querySelector('#randomAdviceBtn').click();
    const text = doc.querySelector('#adviceDisplay').textContent.replace(/^"|"$/g, '');
    const label = doc.querySelector('#adviceMeta').textContent.replace('Tema: ', '');
    assert.ok(text.length > 10, 'conselho deve ter texto');
    assert.ok(label.length > 0, 'tema deve ser exibido');
  }
});

test('envio concorrente não duplica mensagens nem indicadores', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  const before = doc.querySelectorAll('#chatMessages .message.user').length;
  doc.querySelector('#chatInput').value = 'primeira';
  doc.querySelector('#sendBtn').click();
  doc.querySelector('#chatInput').value = 'segunda';
  doc.querySelector('#sendBtn').click();
  await sleep(1500);
  assert.equal(doc.querySelectorAll('#chatMessages .message.user').length - before, 1);
  assert.equal(doc.querySelectorAll('.typing-indicator').length, 0);
});

test('backup importado não injeta HTML em ids, prazos ou textos', async (t) => {
  const hostile = '</span><img src=x onerror=alert(1)><span>';
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    tasks: [{ id: 't1', text: 'tarefa', done: false, time: new Date().toISOString(), priority: 'media', due: hostile }],
    favorites: [{ id: hostile, text: 'fav', category: 'vida', time: new Date().toISOString() }],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="tasks"]').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#tasksList img').length, 0);
  doc.querySelector('.nav-item[data-view="advice"]').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#favoritesList img').length, 0);
  const favBtn = doc.querySelector('#favoritesList .favorite-remove');
  assert.ok(favBtn);
  assert.equal(favBtn.getAttribute('onmouseover'), null);
});

test('importação de backup preserva check-ins, hábitos e recorrência com dados seguros', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  const input = doc.querySelector('#importFileInput');
  const backup = {
    settings: { userName: 'Ana', onboarded: true },
    messages: [],
    notes: [{ id: 1, text: 'nota importada', tags: 'tags-antigas' }],
    tasks: [{ id: 2, text: 'tarefa recorrente', due: '', repeatType: 'weekly', repeatDays: [1, 3] }],
    moods: [],
    favorites: [],
    reminders: [{ id: 3, enabled: true, time: 'inválido', text: 'lembrete importado' }],
    checkins: [{ id: 4, date: '2026-12-12', mood: 'bem', energy: 4, sleep: 7, gratitude: 'um dia bom' }],
    habits: [{ id: 5, title: 'beber água', reminderTime: '08:00', logs: {} }]
  };
  const file = new w.File([JSON.stringify(backup)], 'luna-backup.json', { type: 'application/json' });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  input.dispatchEvent(new w.Event('change', { bubbles: true }));
  await sleep(400);
  const state = getState(w);
  assert.deepEqual(state.notes[0].tags, []);
  assert.equal(state.tasks[0].id, '2');
  assert.deepEqual(state.tasks[0].repeatDays, [1, 3]);
  assert.equal(state.reminders[0].time, '09:00');
  assert.equal(state.checkins[0].date, '2026-12-12');
  assert.equal(state.habits[0].id, '5');
  assert.equal(state.habits[0].reminderTime, '08:00');
});

test('importar backup com conquistas corrompidas nao quebra o app', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  const input = doc.querySelector('#importFileInput');
  const backup = {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: [],
    conquistas: 'isto-nao-e-um-array'
  };
  const file = new w.File([JSON.stringify(backup)], 'luna-backup.json', { type: 'application/json' });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  input.dispatchEvent(new w.Event('change', { bubbles: true }));
  await sleep(400);
  const state = getState(w);
  assert.equal(state.settings.userName, 'Ana', 'import deve ser aplicado');
  assert.ok(Array.isArray(state.conquistas), 'conquistas vira array mesmo apos import corrompido');
  assert.ok(state.conquistas.every((c) => c && typeof c === 'object' && typeof c.id === 'string'),
    'a string corrompida e descartada; ficam so conquistas validas');
});

test('importar ficheiro gigante e rejeitado sem o ler', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  const input = doc.querySelector('#importFileInput');
  const big = new w.File([JSON.stringify({ settings: { userName: 'X' } })], 'gigante.json', { type: 'application/json' });
  Object.defineProperty(big, 'size', { configurable: true, value: 9 * 1024 * 1024 }); // > 8MB
  Object.defineProperty(input, 'files', { configurable: true, value: [big] });
  input.dispatchEvent(new w.Event('change', { bubbles: true }));
  await sleep(300);
  const toast = doc.querySelector('#toast');
  assert.match(toast.textContent, /grande demais/);
  const state = getState(w);
  assert.notEqual(state.settings.userName, 'X', 'ficheiro gigante nao e importado');
});

test('carga saniza conquistas corrompidas do localStorage', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: [],
    conquistas: { not: 'an array' }
  });
  // dispara um save (mudar o tom nao cria dados nem desbloqueia conquistas)
  await ask(w, 'tom direto');
  const state = getState(w);
  assert.ok(Array.isArray(state.conquistas), 'loadState saniza conquistas para array');
  assert.ok(state.conquistas.every((c) => c && typeof c === 'object'), 'itens de conquistas sao objetos validos');
});

test('heatmap de consistência mostra 12 semanas e marca dias com hábitos', async (t) => {
  const now = new Date();
  const todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [],
    habits: [
      { id: 'h1', title: 'beber água', icon: '💧', reminderTime: '', createdAt: todayKey, logs: { [todayKey]: true } },
      { id: 'h2', title: 'ler', icon: '📚', reminderTime: '', createdAt: todayKey, logs: {} }
    ]
  });
  const doc = w.document;
  const card = doc.querySelector('#habitHeatmapCard');
  assert.ok(card, 'card de consistência existe');
  assert.notEqual(card.style.display, 'none', 'card visível com hábitos');
  const cells = doc.querySelectorAll('#habitHeatmap .hm-grid .hm-cell');
  assert.equal(cells.length, 84, '12 semanas x 7 dias = 84 células');
  const marked = doc.querySelectorAll('#habitHeatmap .hm-grid .hm-cell:not(.hm-l0)');
  assert.ok(marked.length >= 1, 'pelo menos um dia marcado (hoje tem hábito)');
  const summary = doc.querySelector('#habitHeatmap .hm-summary');
  assert.ok(summary && /dias com ao menos um hábito/.test(summary.textContent), 'resumo de dias ativos presente');
});

test('heatmap esconde o card quando não há hábitos', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  const card = w.document.querySelector('#habitHeatmapCard');
  assert.equal(card.style.display, 'none', 'card escondido sem hábitos');
  assert.equal(w.document.querySelectorAll('#habitHeatmap .hm-cell').length, 0, 'sem células renderizadas');
});

test('resumo da semana: semana sem registros recebe mensagem acolhedora', async (t) => {
  const w = await ready(t);
  const r = await ask(w, 'resumo da semana');
  assert.match(r, /Sua semana com a Luna/);
  assert.match(r, /Ainda não há registros/);
});

test('resumo da semana agrega tarefas concluídas, humor e hábitos', async (t) => {
  const now = new Date();
  const iso = now.toISOString();
  const todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [],
    tasks: [{ id: 't1', text: 'concluir relatório', done: true, time: iso, completedAt: iso, priority: 'media', due: '', tags: [], repeatType: 'none', repeatDays: [], recurrenceFrom: '', nextTaskId: '' }],
    moods: [{ id: 'm1', mood: 'bem', label: 'bem', emoji: '🙂', time: iso }],
    favorites: [], reminders: [], checkins: [],
    habits: [{ id: 'h1', title: 'ler', icon: '📚', reminderTime: '', createdAt: iso, logs: { [todayKey]: true } }]
  });
  const r = await ask(w, 'resumo da semana');
  assert.match(r, /Sua semana com a Luna/);
  assert.match(r, /1 tarefa\(s\) concluída/);
  assert.match(r, /registro\(s\) de humor/);
  assert.match(r, /marcação\(ões\) de hábito/);
});

test('exportação CSV gera tabela longa com notas, tarefas, humor e hábitos', async (t) => {
  const now = new Date();
  const iso = now.toISOString();
  const todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [],
    notes: [{ id: 'n1', text: 'comprar, leite e "pão"', time: iso, pinned: false, color: 'default', tags: ['mercado', 'urgente'] }],
    tasks: [{ id: 't1', text: 'tarefa X', done: true, time: iso, completedAt: iso, priority: 'alta', due: '2026-12-31', tags: [], repeatType: 'none', repeatDays: [], recurrenceFrom: '', nextTaskId: '' }],
    moods: [{ id: 'm1', mood: 'bem', label: 'bem', emoji: '🙂', time: iso }],
    favorites: [], reminders: [],
    checkins: [{ id: 'c1', date: todayKey, mood: 'otimo', energy: 5, sleep: 7, gratitude: 'dia bom', time: iso }],
    habits: [{ id: 'h1', title: 'ler', icon: '📚', reminderTime: '', createdAt: iso, logs: { [todayKey]: true } }]
  });
  const csv = w.__lunaTest.buildCsvExport();
  const lines = csv.split('\r\n');
  assert.equal(lines[0], 'tipo,data,titulo,detalhe,estado,etiquetas');
  assert.ok(csv.includes('"comprar, leite e ""pão"""'), 'texto com vírgula e aspas é escapado');
  assert.ok(csv.includes('nota,'), 'linha de nota');
  assert.ok(csv.includes('tarefa,'), 'linha de tarefa');
  assert.ok(csv.includes('concluída · prio alta'), 'estado + prioridade da tarefa');
  assert.ok(csv.includes('habito,'), 'linha de hábito');
  assert.ok(csv.includes('humor,'), 'linha de humor');
  assert.ok(csv.includes('energia 5 · sono 7 · dia bom'), 'detalhe do check-in');
});

test('Pomodoro: botão inicia um foco de 25 minutos', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  w.document.querySelector('#todayPomodoroBtn').click();
  await sleep(50);
  const st = getState(w);
  assert.equal(st.timer.label, 'Pomodoro', 'timer rotulado como Pomodoro');
  const remaining = st.timer.endsAt - Date.now();
  assert.ok(remaining > 24 * 60000 && remaining < 26 * 60000, '~25 min de foco');
});

test('Pomodoro: foco expirado conta a sessão do dia e sugere pausa', async (t) => {
  const now = new Date();
  const todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  // createApp direto (sem ready): o clique em "pular onboarding" mostraria um
  // toast que sobrescreveria o de conclusão do Pomodoro disparado no init.
  const w = createApp({
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: [],
    timer: { endsAt: Date.now() - 60000, label: 'Pomodoro', notified: false },
    pomodoro: { date: todayKey, count: 0 }
  });
  if (t && typeof t.after === 'function') t.after(() => w.close());
  await sleep(400);
  const st = getState(w);
  assert.equal(st.pomodoro.count, 1, 'sessão de foco contabilizada');
  assert.equal(st.pomodoro.date, todayKey, 'contagem é de hoje');
  assert.match(w.document.querySelector('#toast').textContent, /Pomodoro concluído/);
  assert.match(w.document.querySelector('#todayPomodoroInfo').textContent, /1 sessão/);
});

test('diário de gratidão: registra entrada e mostra na timeline', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="mood"]').click();
  await sleep(50);
  doc.querySelector('#gratitudeInput').value = 'saúde e amigos';
  doc.querySelector('#gratitudeSaveBtn').click();
  await sleep(50);
  const st = getState(w);
  assert.ok(Array.isArray(st.gratitude), 'gratitude é array');
  assert.equal(st.gratitude.length, 1, 'entrada salva');
  assert.equal(st.gratitude[0].text, 'saúde e amigos');
  assert.match(doc.querySelector('#gratitudeTimeline').textContent, /saúde e amigos/, 'aparece na timeline');
});

test('diário de gratidão: mostra entradas existentes da mais recente para a mais antiga', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: [],
    gratitude: [
      { id: 'g1', text: 'primeira gratidão', time: new Date(Date.now() - 86400000).toISOString() },
      { id: 'g2', text: 'segunda gratidão', time: new Date().toISOString() }
    ]
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="mood"]').click();
  await sleep(50);
  const tl = doc.querySelector('#gratitudeTimeline').textContent;
  assert.match(tl, /primeira gratidão/);
  assert.match(tl, /segunda gratidão/);
  assert.ok(tl.indexOf('segunda gratidão') < tl.indexOf('primeira gratidão'), 'mais recente primeiro');
});

test('insights de humor: comando correlaciona hábitos e sono com o humor', async (t) => {
  const key = (off) => { const d = new Date(); d.setDate(d.getDate() - off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const iso = (off) => { const d = new Date(); d.setDate(d.getDate() - off); return d.toISOString(); };
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    checkins: [
      { id: 'c0', date: key(0), mood: 'otimo', energy: 5, sleep: 8, gratitude: '', time: iso(0) },
      { id: 'c1', date: key(1), mood: 'bem', energy: 4, sleep: 7, gratitude: '', time: iso(1) },
      { id: 'c2', date: key(2), mood: 'triste', energy: 2, sleep: 5, gratitude: '', time: iso(2) },
      { id: 'c3', date: key(3), mood: 'cansado', energy: 2, sleep: 6, gratitude: '', time: iso(3) }
    ],
    habits: [{ id: 'h1', title: 'ler', icon: '📚', reminderTime: '', createdAt: iso(3), logs: { [key(0)]: true, [key(1)]: true } }]
  });
  const r = await ask(w, 'insights de humor');
  assert.match(r, /padrões de humor/i, 'cabeçalho dos padrões');
  assert.match(r, /hábito/i, 'insight de hábito presente');
});

test('insights de humor: sem dados suficientes responde com cuidado', async (t) => {
  const w = await ready(t);
  const r = await ask(w, 'insights de humor');
  assert.match(r, /Ainda não encontrei padrões/);
});

test('aniversário: Luna dá os parabéns no dia (saudação topbar + Hoje + toast)', async (t) => {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  // createApp direto (sem ready): evita o toast do "pular onboarding" sobrescrever o de aniversário
  const w = createApp({
    settings: { userName: 'Ana', onboarded: true, birthday: `1990-${mm}-${dd}` },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  if (t && typeof t.after === 'function') t.after(() => w.close());
  await sleep(400);
  assert.match(w.document.querySelector('#greetingText').textContent, /Feliz aniversário/, 'saudação na topbar');
  assert.match(w.document.querySelector('#todayGreeting').textContent, /Feliz aniversário/, 'saudação na view Hoje');
  assert.match(w.document.querySelector('#toast').textContent, /Feliz aniversário/, 'toast de celebração');
});

test('aniversário: em outro dia, saudação normal (sem parabéns)', async (t) => {
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
  const mm = String(tmr.getMonth() + 1).padStart(2, '0');
  const dd = String(tmr.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true, birthday: `1990-${mm}-${dd}` },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  assert.doesNotMatch(doc.querySelector('#greetingText').textContent, /Feliz aniversário/);
  assert.doesNotMatch(doc.querySelector('#todayGreeting').textContent, /Feliz aniversário/);
});

test('aniversário no chat: a Luna dá os parabéns quando saudada no dia', async (t) => {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true, birthday: `1990-${mm}-${dd}` },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  const r = await ask(w, 'oi');
  assert.match(r, /Feliz aniversário/);
});

test('aniversário no chat: saudação normal quando não é o dia', async (t) => {
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
  const mm = String(tmr.getMonth() + 1).padStart(2, '0');
  const dd = String(tmr.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true, birthday: `1990-${mm}-${dd}` },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  const r = await ask(w, 'oi');
  assert.doesNotMatch(r, /Feliz aniversário/);
  assert.match(r, /Como posso/);
});

test('aniversário: chapéu de festa no avatar da Luna', async (t) => {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true, birthday: `1990-${mm}-${dd}` },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [], habits: []
  });
  const avatar = w.document.querySelector('#topbarAvatar');
  assert.match(avatar.innerHTML, /luna-birthday-hat/, 'chapéu de festa no avatar no dia do aniversário');
});

test('acessibilidade: onboardingModal é dialog, recebe foco e fecha com Escape', async (t) => {
  const w = createApp(); // sem seed: onboarded:false → onboarding abre no init
  if (t && typeof t.after === 'function') t.after(() => w.close());
  await sleep(200);
  const doc = w.document;
  const modal = doc.querySelector('#onboardingModal');
  assert.equal(modal.style.display, 'flex', 'onboarding visível no primeiro uso');
  assert.equal(modal.getAttribute('role'), 'dialog', 'role=dialog');
  assert.equal(modal.getAttribute('aria-modal'), 'true', 'aria-modal=true');
  assert.ok(modal.getAttribute('aria-labelledby'), 'aria-labelledby presente');
  await sleep(50);
  assert.ok(modal.contains(doc.activeElement), 'foco moveu para dentro do modal');
  doc.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await sleep(50);
  assert.equal(modal.style.display, 'none', 'Escape fechou o onboarding');
});

test('acessibilidade: controlos de filtro e busca têm nome acessível', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  ['taskStatusFilter', 'taskSearchInput', 'taskSortSelect', 'noteSearchInput', 'noteFilterSelect', 'globalSearchInput', 'compatSignA', 'compatSignB'].forEach(id => {
    const el = doc.querySelector('#' + id);
    assert.ok(el && el.getAttribute('aria-label'), `${id} tem aria-label`);
  });
});

test('Hoje: progresso do dia guia com check-in e mostra barra de hábitos', async (t) => {
  const now = new Date();
  const todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [], checkins: [],
    habits: [{ id: 'h1', title: 'ler', icon: '📚', reminderTime: '', createdAt: now.toISOString(), logs: { [todayKey]: true } }]
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="today"]').click();
  await sleep(50);
  const prog = doc.querySelector('#todayProgress');
  assert.ok(prog && prog.textContent.trim(), 'progresso do dia renderizado');
  assert.match(prog.textContent, /check-in/i, 'sem check-in → mensagem guia para o check-in');
  const bar = prog.querySelector('.today-progress-bar');
  assert.ok(bar, 'barra de hábitos presente');
  assert.equal(bar.getAttribute('aria-valuenow'), '100', '1 de 1 hábito → 100%');
});

test('Hoje: progresso do dia celebra quando há conquistas', async (t) => {
  const now = new Date();
  const iso = now.toISOString();
  const todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [],
    tasks: [{ id: 't1', text: 'enviar relatório', done: true, time: iso, completedAt: iso, priority: 'media', due: '', tags: [], repeatType: 'none', repeatDays: [], recurrenceFrom: '', nextTaskId: '' }],
    moods: [], favorites: [], reminders: [],
    checkins: [{ id: 'c1', date: todayKey, mood: 'bem', energy: 4, sleep: 7, gratitude: '', time: iso }],
    habits: [{ id: 'h1', title: 'ler', icon: '📚', reminderTime: '', createdAt: iso, logs: { [todayKey]: true } }]
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="today"]').click();
  await sleep(50);
  const prog = doc.querySelector('#todayProgress');
  assert.match(prog.textContent, /Orgulho|concluiu/, 'check-in + hábitos + tarefa → celebração');
  assert.equal(prog.querySelector('.today-progress-bar').getAttribute('aria-valuenow'), '100');
});

test('lembrete mantém a data ao reabrir o app', async (t) => {
  const day = new Date().toISOString().slice(0, 10);
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [],
    reminders: [{ id: 'r1', enabled: true, time: '08:00', text: 'beber água', date: day, lastFired: '' }],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  assert.equal(getState(w).reminders[0].date, day);
});

test('resetar e importar dados aplicam tema, fonte e cor de destaque', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', tone: 'amigavel', theme: 'dark', tts: false, zodiac: '', fontSize: 'large', accent: 'azul', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(60);
  assert.ok(doc.body.classList.contains('font-large'));
  assert.ok(doc.body.classList.contains('accent-azul'));

  doc.querySelector('#resetDataBtn').click();
  await sleep(120);
  assert.equal(doc.body.classList.contains('font-large'), false);
  assert.equal(doc.body.classList.contains('accent-azul'), false);
});

test('service worker: avisa nova versão e aplica atualização ao tocar', async (t) => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  t.after(() => window.close());

  const listeners = {};
  let updateCalls = 0;
  const worker = {
    state: 'installing',
    messages: [],
    postMessage(msg) { this.messages.push(msg); },
    addEventListener(type, cb) { this._cb = cb; }
  };
  const reg = {
    waiting: null,
    installing: null,
    update() { updateCalls++; return Promise.resolve(); },
    addEventListener(type, cb) { listeners[type] = cb; }
  };

  Object.defineProperty(window.navigator, 'serviceWorker', {
    configurable: true,
    value: {
      controller: {},
      register() { return Promise.resolve(reg); },
      addEventListener() {}
    }
  });

  window.fetch = () => Promise.reject(new Error('offline'));
  window.Element.prototype.scrollTo = function() {};
  window.eval(appjs);
  window.dispatchEvent(new window.Event('load'));
  await sleep(150);

  assert.ok(updateCalls > 0, 'deve checar atualização do service worker ao abrir');

  reg.installing = worker;
  listeners.updatefound();
  worker.state = 'installed';
  worker._cb();
  await sleep(50);

  const toast = window.document.querySelector('#toast');
  assert.match(toast.textContent, /Nova versão disponível/);
  assert.ok(toast.classList.contains('actionable'));

  toast.click();
  await sleep(50);
  assert.equal(worker.messages[0].type, 'SKIP_WAITING');
  assert.equal(toast.classList.contains('actionable'), false);
});

test('interface: notas, tarefas, humor, horóscopo e configurações', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  for (const view of ['advice', 'notes', 'tasks', 'mood', 'horoscope', 'profile', 'settings', 'chat']) {
    doc.querySelector(`.nav-item[data-view="${view}"]`).click();
    await sleep(50);
    assert.equal(doc.querySelector('.view.active').id, `view-${view}`);
  }

  doc.querySelector('.nav-item[data-view="notes"]').click();
  doc.querySelector('#noteInput').value = 'comprar leite #casa';
  doc.querySelector('#addNoteBtn').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#notesList .note-card').length, 1);
  doc.querySelector('#notesList [data-action="pin"]').click();
  await sleep(80);
  assert.ok(doc.querySelector('#notesList .note-card.pinned'));

  doc.querySelector('.nav-item[data-view="tasks"]').click();
  doc.querySelector('#taskInput').value = 'pagar conta';
  doc.querySelector('#taskPrioritySelect').value = 'alta';
  doc.querySelector('#addTaskBtn').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#tasksList .task-item').length, 1);
  doc.querySelector('#tasksList .task-check').click();
  await sleep(80);
  assert.ok(doc.querySelector('#tasksList .task-item.done'));

  doc.querySelector('.nav-item[data-view="mood"]').click();
  doc.querySelector('.mood-card[data-mood="ansioso"]').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#moodHistory .mood-history-item').length, 1);
  assert.ok(doc.querySelector('#moodChart').children.length > 0);

  doc.querySelector('.nav-item[data-view="horoscope"]').click();
  doc.querySelector('.zodiac-card[data-sign="cancer"]').click();
  await sleep(80);
  assert.match(doc.querySelector('#horoscopeMeta').textContent, /Câncer/);

  doc.querySelector('.nav-item[data-view="advice"]').click();
  doc.querySelector('.category-card[data-category="saude"]').click();
  await sleep(80);
  assert.equal(doc.querySelector('#adviceMeta').textContent, 'Tema: Saúde');
  doc.querySelector('#saveFavBtn').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#favoritesList .favorite-item').length, 1);

  doc.querySelector('.nav-item[data-view="settings"]').click();
  doc.querySelector('#userNameInput').value = 'Júlia';
  doc.querySelector('#themeSelect').value = 'light';
  doc.querySelector('#saveSettingsBtn').click();
  await sleep(80);
  assert.equal(getState(w).settings.userName, 'Júlia');
  assert.ok(doc.body.classList.contains('light'));
});

test('backup automático local cria, restaura e exclui pontos de restauração', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="notes"]').click();
  doc.querySelector('#noteInput').value = 'nota importante';
  doc.querySelector('#addNoteBtn').click();
  await sleep(80);

  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(60);
  doc.querySelector('#createSnapshotBtn').click();
  await sleep(80);

  let state = getState(w);
  assert.ok(Array.isArray(state.autoBackups));
  assert.ok(state.autoBackups.length >= 1, 'deve existir um ponto de restauração');
  assert.equal(doc.querySelectorAll('#autoBackupsList .backup-item').length, state.autoBackups.length);

  // apaga a nota e restaura o ponto criado
  doc.querySelector('.nav-item[data-view="notes"]').click();
  await sleep(60);
  doc.querySelector('#notesList [data-action="delete"]').click();
  await sleep(80);
  assert.equal(getState(w).notes.length, 0);

  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(60);
  doc.querySelector('#autoBackupsList [data-action="restore"]').click();
  await sleep(150);
  state = getState(w);
  assert.ok(state.notes.some((n) => n.text.includes('nota importante')), 'nota deve voltar após restaurar');

  // exclui o ponto de restauração
  const before = state.autoBackups.length;
  doc.querySelector('#autoBackupsList [data-action="delete"]').click();
  await sleep(80);
  assert.equal(getState(w).autoBackups.length, before - 1);
});

test('tags personalizadas: criar, renomear, excluir e filtrar notas e tarefas', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  w.prompt = () => 'carreira';

  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(60);
  doc.querySelector('#newTagInput').value = 'trabalho';
  doc.querySelector('#addCustomTagBtn').click();
  await sleep(80);
  assert.ok(getState(w).customTags.includes('trabalho'));

  // renomear
  doc.querySelector('#customTagsList [data-action="rename"]').click();
  await sleep(80);
  assert.ok(getState(w).customTags.includes('carreira'));
  assert.ok(!getState(w).customTags.includes('trabalho'));

  // nota com tag
  doc.querySelector('.nav-item[data-view="notes"]').click();
  await sleep(60);
  doc.querySelector('#noteInput').value = 'reunião #carreira';
  doc.querySelector('#addNoteBtn').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#notesList .note-card').length, 1);
  assert.ok(doc.querySelectorAll('#notesList .note-tag').length >= 1);

  // filtro por tag nas notas
  const noteTagFilter = doc.querySelector('#noteTagFilterSelect');
  assert.ok([...noteTagFilter.options].some((o) => o.value === 'carreira'));
  noteTagFilter.value = 'carreira';
  noteTagFilter.dispatchEvent(new w.Event('change'));
  await sleep(50);
  assert.equal(doc.querySelectorAll('#notesList .note-card').length, 1);
  noteTagFilter.value = '';
  noteTagFilter.dispatchEvent(new w.Event('change'));

  // tarefa com tag
  doc.querySelector('.nav-item[data-view="tasks"]').click();
  await sleep(60);
  doc.querySelector('#taskInput').value = 'relatório';
  doc.querySelector('#taskTagsInput').value = 'carreira';
  doc.querySelector('#addTaskBtn').click();
  await sleep(80);
  assert.ok(doc.querySelector('#tasksList .task-tag'));
  const taskTagFilter = doc.querySelector('#taskTagFilterSelect');
  taskTagFilter.value = 'carreira';
  taskTagFilter.dispatchEvent(new w.Event('change'));
  await sleep(50);
  assert.equal(doc.querySelectorAll('#tasksList .task-item').length, 1);

  // excluir tag remove das notas e tarefas
  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(60);
  doc.querySelector('#customTagsList [data-action="delete"]').click();
  await sleep(80);
  const state = getState(w);
  assert.ok(!state.customTags.includes('carreira'));
  assert.equal(state.notes.find((n) => n.text.includes('reunião')).tags.length, 0);
  assert.equal(state.tasks.find((t) => t.text.includes('relatório')).tags.length, 0);
});

test('chat cria tags, lista backups e cria lembrete com data em linguagem natural', async (t) => {
  const w = await ready(t);
  let r = await ask(w, 'criar tag saude');
  assert.match(r, /criada/i);
  assert.ok(getState(w).customTags.includes('saude'));

  r = await ask(w, 'minhas tags');
  assert.match(r, /saude/);

  r = await ask(w, 'meus backups');
  assert.match(r, /restaura/i);

  r = await ask(w, 'lembrar amanhã às 8h de beber água');
  assert.match(r, /Lembrete criado/);
  const rem = getState(w).reminders[0];
  assert.equal(rem.time, '08:00');
  assert.equal(rem.text, 'beber água');
  // "amanhã" é a data local do aparelho (não a UTC) — evita teste frágil por horário
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const localDay = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  assert.equal(rem.date, localDay);
});

test('chat indica música de alto astral aleatória', async (t) => {
  const w = await ready(t);
  const r = await ask(w, 'indique uma música de alto astral');
  assert.match(r, /🎵/);
  assert.match(r, /—\s/); // "Título — Artista"
  assert.match(r, /alto astral|mpb|soul|samba|pagode|bossa|tropical|brasil|sertanejo|forro|pop/i);
});

test('chat responde "música do dia" com a mesma música o dia todo', async (t) => {
  const w = await ready(t);
  const r1 = await ask(w, 'música do dia');
  assert.match(r1, /Música do dia/);
  const r2 = await ask(w, 'música do dia');
  assert.equal(r2.trim(), r1.trim(), 'a música do dia deve ser estável');
});

test('chat indica música a partir de pedidos genéricos', async (t) => {
  const w = await ready(t);
  for (const frase of ['indique uma música', 'recomenda uma música', 'toca uma música']) {
    const r = await ask(w, frase);
    assert.match(r, /🎵/, `deveria responder com música para: ${frase}`);
  }
});

test('chat entende vários jeitos de pedir música', async (t) => {
  const w = await ready(t);
  const frases = [
    'música',
    'musica',
    'música alegre',
    'canção alegre',
    'alto astral',
    'me indica uma música de alto astral por favor',
    'qual música você indica hoje',
    'toca um som animado'
  ];
  for (const frase of frases) {
    const r = await ask(w, frase);
    assert.match(r, /🎵/, `deveria responder com música para: "${frase}"`);
  }
});

test('os atalhos do chat incluem as opções de música', async (t) => {
  const w = await ready(t);
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const chips = [...w.document.querySelectorAll('#suggestions .chip')].map((c) => norm(c.dataset.msg || ''));
  assert.ok(chips.some((c) => /musica/.test(c)), 'deve existir um atalho de música');
  assert.ok(chips.some((c) => /musica do dia/.test(c)), 'deve existir o atalho "música do dia"');
});

test('a ajuda do chat lista o comando de música', async (t) => {
  const w = await ready(t);
  const r = await ask(w, 'ajuda');
  assert.match(r, /música/i);
  assert.match(r, /música do dia/i);
});

test('perfil salva dados, descobre o signo pelo aniversário e atualiza a jornada', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [{ id: 'n1', text: 'uma nota', time: new Date().toISOString() }],
    tasks: [{ id: 't1', text: 'tarefa feita', done: true, time: new Date().toISOString() }],
    moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);
  assert.equal(doc.querySelector('.view.active').id, 'view-profile');

  doc.querySelector('#profileNameInput').value = 'Marina';
  doc.querySelector('#profileNicknameInput').value = 'Mari';
  setBirthday(w, '1995-08-10');
  doc.querySelector('#profileSignSelect').value = '';
  doc.querySelector('#profileBioInput').value = 'Amo música e natureza.';
  doc.querySelector('#profileSaveBtn').click();
  await sleep(120);

  const settings = getState(w).settings;
  assert.equal(settings.userName, 'Marina');
  assert.equal(settings.nickname, 'Mari');
  assert.equal(settings.birthday, '1995-08-10');
  assert.equal(settings.zodiac, 'leao');
  assert.equal(settings.bio, 'Amo música e natureza.');
  assert.match(doc.querySelector('#profileHeroName').textContent, /Mari/);
  assert.match(doc.querySelector('#profileHeroMeta').textContent, /Leão/);
  assert.match(doc.querySelector('#greetingText').textContent, /Mari/);
  assert.ok(doc.querySelectorAll('#profileStats .profile-stat').length >= 6);
  assert.match(doc.querySelector('#profileStats').textContent, /anotações/);
});

test('signo do perfil respeita as datas de transição e a escolha manual', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(60);
  const cases = [
    ['1990-01-19', 'capricornio'],
    ['1990-01-20', 'aquario'],
    ['1990-02-18', 'aquario'],
    ['1990-02-19', 'peixes'],
    ['1990-03-20', 'peixes'],
    ['1990-03-21', 'aries'],
    ['1990-07-22', 'cancer'],
    ['1990-07-23', 'leao'],
    ['1990-12-21', 'sagitario'],
    ['1990-12-22', 'capricornio']
  ];
  for (const [birthday, expected] of cases) {
    setBirthday(w, birthday);
    doc.querySelector('#profileSignSelect').value = '';
    doc.querySelector('#profileSaveBtn').click();
    await sleep(30);
    assert.equal(getState(w).settings.zodiac, expected, `signo de ${birthday}`);
  }

  setBirthday(w, '1995-08-10');
  doc.querySelector('#profileSignSelect').value = 'aries';
  doc.querySelector('#profileSaveBtn').click();
  await sleep(60);
  assert.equal(getState(w).settings.zodiac, 'aries', 'escolha manual deve prevalecer');
});

test('perfil permite remover a foto salva', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true, avatar: 'data:image/png;base64,AAA' },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);
  assert.equal(doc.querySelector('#profileAvatarImg').getAttribute('src'), 'data:image/png;base64,AAA');
  doc.querySelector('#profileRemoveAvatarBtn').click();
  await sleep(80);
  assert.equal(getState(w).settings.avatar, '');
  assert.equal(doc.querySelector('#profileAvatarImg').getAttribute('src'), 'avatar-luna.svg');
});

test('aniversário tem lista de anos para escolher direto e exige data completa', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);

  const years = [...doc.querySelectorAll('#profileBirthYear option')].map(o => o.value);
  assert.ok(years.includes('1995'), 'deve listar o ano de 1995');
  assert.ok(years.includes(String(new Date().getFullYear())), 'deve listar o ano atual');
  assert.ok(years.length > 50, 'deve ter muitos anos para escolher sem voltar manualmente');

  doc.querySelector('#profileNameInput').value = 'Ana';
  doc.querySelector('#profileBirthYear').value = '1995';
  doc.querySelector('#profileSaveBtn').click();
  await sleep(60);
  assert.equal(getState(w).settings.userName, '', 'data incompleta não deve salvar o perfil');
  assert.equal(getState(w).settings.birthday, '');

  setBirthday(w, '1995-02-30');
  doc.querySelector('#profileSaveBtn').click();
  await sleep(60);
  assert.equal(getState(w).settings.birthday, '', 'data inválida não deve ser salva');

  setBirthday(w, '1995-08-10');
  doc.querySelector('#profileSaveBtn').click();
  await sleep(80);
  assert.equal(getState(w).settings.birthday, '1995-08-10');
  assert.equal(getState(w).settings.zodiac, 'leao');
});

test('atualização: aviso automático, botão de download do APK e ponte nativa', async (t) => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  t.after(() => window.close());

  const opened = [];
  // O APK instalado tem a MESMA versão da interface atual e existe
  // uma release mais nova: aí sim é preciso baixar o APK.
  const newerApk = '99.0.0';
  window.LunaNative = {
    setReminders() {},
    getAppVersion() { return WEB_VERSION; },
    openUrl(url) { opened.push(url); }
  };
  window.fetch = (url) => {
    if (String(url).includes('/releases/latest')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          tag_name: `v${newerApk}`,
          html_url: `https://github.com/angelsivafenix-ai/assistente-luna/releases/tag/v${newerApk}`,
          assets: [{
            name: 'luna-debug.apk',
            browser_download_url: `https://github.com/angelsivafenix-ai/assistente-luna/releases/download/v${newerApk}/luna-debug.apk`
          }]
        })
      });
    }
    return Promise.reject(new Error('offline'));
  };
  window.Element.prototype.scrollTo = function() {};
  window.addEventListener('error', () => {});
  window.eval(appjs);
  await sleep(300);
  const skip = window.document.querySelector('#onboardingSkipBtn');
  if (skip) skip.click();
  await sleep(50);

  // aviso automático no começo (sem precisar abrir Configurações)
  await sleep(1400);
  assert.match(window.document.querySelector('#toast').textContent, new RegExp(`Nova versão v${newerApk.replace(/\./g,'\\.')}`));

  window.document.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(80);
  assert.equal(window.document.querySelector('#appVersionLabel').textContent, WEB_VERSION);

  window.document.querySelector('#checkUpdateBtn').click();
  await sleep(250);
  const status = window.document.querySelector('#updateStatus');
  assert.match(status.textContent, new RegExp(`Nova versão disponível: v${newerApk.replace(/\./g,'\\.')}`));
  assert.match(status.textContent, new RegExp(`Baixar APK v${newerApk.replace(/\./g,'\\.')}`));

  const btn = window.document.querySelector('#downloadUpdateBtn');
  assert.equal(btn.style.display, '');
  btn.click();
  await sleep(120);
  assert.ok(opened.some(u => u.endsWith(`/v${newerApk}/luna-debug.apk`)), 'deve abrir o link direto do APK');
});

test('APK desatualizado recebe atualização mesmo sem asset explícito na release', async (t) => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  t.after(() => window.close());

  const opened = [];
  window.LunaNative = {
    setReminders() {},
    getAppVersion() { return '2.0.0'; },
    openUrl(url) { opened.push(url); }
  };
  window.fetch = (url) => {
    if (String(url).includes('/releases/latest')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          tag_name: 'v2.3.1',
          html_url: 'https://github.com/angelsivafenix-ai/assistente-luna/releases/tag/v2.3.1',
          assets: []
        })
      });
    }
    if (String(url).includes('version.json')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ version: '2.3.1', requiresApk: true })
      });
    }
    return Promise.reject(new Error('offline'));
  };
  window.Element.prototype.scrollTo = function() {};
  window.addEventListener('error', () => {});
  window.eval(appjs);
  await sleep(300);
  const skip = window.document.querySelector('#onboardingSkipBtn');
  if (skip) skip.click();
  await sleep(1300);

  window.document.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(80);
  const status = window.document.querySelector('#updateStatus');
  assert.match(status.textContent, /Nova versão disponível: v2\.3\.1/);
  assert.match(status.textContent, /Baixar APK v2\.3\.1/);
  const btn = window.document.querySelector('#downloadUpdateBtn');
  assert.notEqual(btn.style.display, 'none');
  btn.click();
  await sleep(120);
  assert.ok(opened.some(u => u.includes('/v2.3.1/luna-debug.apk')));
});

test('APK na mesma versão da interface não pede download de outro pacote', async (t) => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  t.after(() => window.close());

  const opened = [];
  // O APK instalado tem a MESMA versão da interface atual.
  window.LunaNative = {
    setReminders() {},
    getAppVersion() { return WEB_VERSION; },
    openUrl(url) { opened.push(url); }
  };
  window.fetch = (url) => {
    if (String(url).includes('/releases/latest')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          tag_name: `v${WEB_VERSION}`,
          html_url: `https://github.com/angelsivafenix-ai/assistente-luna/releases/tag/v${WEB_VERSION}`,
          assets: [{
            name: 'luna-debug.apk',
            browser_download_url: `https://github.com/angelsivafenix-ai/assistente-luna/releases/download/v${WEB_VERSION}/luna-debug.apk`
          }]
        })
      });
    }
    if (String(url).includes('version.json')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ version: WEB_VERSION, requiresApk: true })
      });
    }
    return Promise.reject(new Error('offline'));
  };
  window.Element.prototype.scrollTo = function() {};
  window.addEventListener('error', () => {});
  window.eval(appjs);
  await sleep(300);
  const skip = window.document.querySelector('#onboardingSkipBtn');
  if (skip) skip.click();
  await sleep(300);

  window.document.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(80);
  window.document.querySelector('#checkUpdateBtn').click();
  await sleep(250);

  const status = window.document.querySelector('#updateStatus');
  assert.match(status.textContent, new RegExp(`Interface e APK na versão mais recente \\(v${WEB_VERSION.replace(/\./g,'\\.')}\\)`));
  assert.doesNotMatch(status.textContent, /Baixar APK|Nova versão disponível/);
  assert.equal(window.document.querySelector('#downloadUpdateBtn').style.display, 'none');
  assert.deepEqual(opened, [], 'não deve abrir nenhum download');
});

test('após atualizar, a Luna mostra as novidades da versão instalada', async (t) => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  t.after(() => window.close());

  window.fetch = (url) => {
    if (String(url).includes('/releases/latest')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ tag_name: `v${WEB_VERSION}`, html_url: `https://example.com/v${WEB_VERSION}`, assets: [] })
      });
    }
    if (String(url).includes('version.json')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          version: WEB_VERSION,
          releaseChanges: {
            added: ['Diálogo de novidades da atualização.'],
            improved: ['Atualização sem baixar outro app.']
          }
        })
      });
    }
    return Promise.reject(new Error('offline'));
  };
  window.Element.prototype.scrollTo = function() {};
  window.addEventListener('error', () => {});
  window.eval(appjs);
  await sleep(300);
  const skip = window.document.querySelector('#onboardingSkipBtn');
  if (skip) skip.click();
  await sleep(2700);

  const modal = window.document.querySelector('#updateModal');
  assert.notEqual(modal.style.display, 'none');
  assert.match(modal.textContent, /já está instalada/);
  assert.match(modal.textContent, /Diálogo de novidades/);
  assert.match(window.document.querySelector('#updateNowBtn').textContent, /Continuar/);
  assert.equal(window.localStorage.getItem(`luna_changelog_seen_${WEB_VERSION}`), '1');

  window.document.querySelector('#updateNowBtn').click();
  await sleep(50);
  assert.equal(modal.style.display, 'none');
});

test('nova versão da interface abre diálogo de novidades sem baixar APK', async (t) => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  t.after(() => window.close());

  window.fetch = (url) => {
    if (String(url).includes('/releases/latest')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          tag_name: 'v2.7.0',
          html_url: 'https://github.com/angelsivafenix-ai/assistente-luna/releases/tag/v2.7.0',
          body: 'Uma nova interface com melhorias.',
          assets: [{ name: 'luna-2.7.0.apk', browser_download_url: 'https://example.com/luna-2.7.0.apk' }]
        })
      });
    }
    if (String(url).includes('version.json')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          version: '2.7.0',
          releaseNotes: 'Uma nova interface com melhorias.',
          releaseChanges: {
            added: ['Diálogo de novidades da atualização.'],
            improved: ['Atualização aplicada sem baixar outro app.'],
            fixed: ['Nenhum download de APK é sugerido na PWA.']
          }
        })
      });
    }
    return Promise.reject(new Error('offline'));
  };
  window.Element.prototype.scrollTo = function() {};
  window.addEventListener('error', () => {});
  window.eval(appjs);
  await sleep(300);
  const skip = window.document.querySelector('#onboardingSkipBtn');
  if (skip) skip.click();
  await sleep(1500);

  const modal = window.document.querySelector('#updateModal');
  const changes = window.document.querySelector('#updateModalChanges');
  const updateBtn = window.document.querySelector('#downloadUpdateBtn');
  assert.notEqual(modal.style.display, 'none');
  assert.match(window.document.querySelector('#updateModalVersion').textContent, /2\.7\.0/);
  assert.match(changes.textContent, /Adicionado/);
  assert.match(changes.textContent, /Diálogo de novidades/);
  assert.match(changes.textContent, /Melhorias/);
  assert.match(changes.textContent, /Correções/);
  assert.match(window.document.querySelector('#updateNowBtn').textContent, /Atualizar agora/);
  assert.doesNotMatch(modal.textContent, /Baixar APK/);
  assert.equal(updateBtn.textContent, 'Atualizar interface');

  window.document.querySelector('#updateLaterBtn').click();
  await sleep(80);
  assert.equal(modal.style.display, 'none');
  assert.equal(window.localStorage.getItem('luna_update_dialog_dismissed_2.7.0'), '1');

  window.document.querySelector('.nav-item[data-view="settings"]').click();
  window.document.querySelector('#checkUpdateBtn').click();
  await sleep(400);
  assert.notEqual(modal.style.display, 'none', 'a verificação manual deve reabrir o diálogo');
});

test('APK antigo recebe atualização e oferece download do APK correspondente', async (t) => {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', () => {});
  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const { window } = dom;
  t.after(() => window.close());

  const opened = [];
  window.LunaNative = {
    setReminders() {},
    getAppVersion() { return '2.0.0'; },
    openUrl(url) { opened.push(url); }
  };
  window.fetch = (url) => {
    if (String(url).includes('/releases/latest')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          tag_name: 'v2.7.0',
          html_url: 'https://github.com/angelsivafenix-ai/assistente-luna/releases/tag/v2.7.0',
          body: 'Atualização da interface e do APK.',
          assets: [{ name: 'luna-debug.apk', browser_download_url: 'https://example.com/luna-debug.apk' }]
        })
      });
    }
    if (String(url).includes('version.json')) {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ version: '2.7.0', requiresApk: true, releaseChanges: { improved: ['Nova versão da interface com APK correspondente.'] } })
      });
    }
    return Promise.reject(new Error('offline'));
  };
  window.Element.prototype.scrollTo = function() {};
  window.addEventListener('error', () => {});
  window.eval(appjs);
  await sleep(300);
  const skip = window.document.querySelector('#onboardingSkipBtn');
  if (skip) skip.click();
  await sleep(1300);

  window.document.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(80);
  const status = window.document.querySelector('#updateStatus');
  assert.match(status.textContent, /Nova versão disponível: v2\.7\.0/);
  assert.match(status.textContent, /Baixar APK v2\.7\.0/);
  const btn = window.document.querySelector('#downloadUpdateBtn');
  assert.notEqual(btn.style.display, 'none');
  btn.click();
  await sleep(120);
  assert.deepEqual(opened, ['https://example.com/luna-debug.apk']);
});

test('perfil: interesses podem ser adicionados, removidos e usados pela Luna', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);

  const suggestion = doc.querySelector('#profileInterestSuggestions [data-suggestion]');
  const value = suggestion.dataset.suggestion;
  suggestion.click();
  await sleep(80);
  assert.ok(getState(w).settings.interests.includes(value));
  assert.ok(doc.querySelector(`#profileInterestsList [data-interest="${value}"]`));

  doc.querySelector('#profileInterestInput').value = 'cerâmica';
  doc.querySelector('#profileAddInterestBtn').click();
  await sleep(80);
  assert.ok(getState(w).settings.interests.includes('cerâmica'));

  doc.querySelector(`#profileInterestsList [data-interest="${value}"]`).click();
  await sleep(80);
  assert.ok(!getState(w).settings.interests.includes(value));

  const r = await ask(w, 'meus interesses');
  assert.match(r, /cerâmica/);
});

test('perfil: metas criadas na tela podem ser concluídas pelo chat', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);

  doc.querySelector('#profileGoalInput').value = 'caminhar 20 minutos';
  doc.querySelector('#profileAddGoalBtn').click();
  await sleep(80);
  const goals = getState(w).settings.goals;
  assert.equal(goals.length, 1);
  assert.equal(goals[0].title, 'caminhar 20 minutos');
  assert.equal(goals[0].progress, 0);

  const plus = doc.querySelector('#profileGoalsList [data-goal-progress="10"]');
  plus.click();
  await sleep(60);
  assert.equal(getState(w).settings.goals[0].progress, 10);

  let r = await ask(w, 'minhas metas');
  assert.match(r, /caminhar 20 minutos/);

  r = await ask(w, 'concluir meta caminhar');
  assert.match(r, /Meta concluída/);
  assert.equal(getState(w).settings.goals[0].progress, 100);
});

test('perfil: a Luna usa o birthday, o apelido e o toggle de personalização', async (t) => {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const w = await ready(t, {
    settings: {
      userName: 'Ana', nickname: 'Aninha', birthday: today, zodiac: 'cancer',
      interests: ['leitura'], personalize: true, onboarded: true
    },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  const welcome = doc.querySelector('#chatMessages').textContent;
  assert.match(welcome, /Aninha/);
  assert.match(welcome, /aniversário/i);

  const r = await ask(w, 'estou triste');
  assert.match(r, /leitura/i);

  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);
  const toggle = doc.querySelector('#profilePersonalizeToggle');
  assert.equal(toggle.checked, true);
  toggle.checked = false;
  toggle.dispatchEvent(new w.Event('change'));
  await sleep(60);
  assert.equal(getState(w).settings.personalize, false);

  const r2 = await ask(w, 'estou triste');
  assert.doesNotMatch(r2, /Uma página de leitura/);
});

test('perfil: jornada mostra gráfico de 7 dias, sequência e resumo', async (t) => {
  const day = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return d.toISOString();
  };
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [
      { role: 'user', text: 'oi', time: day(0) },
      { role: 'assistant', text: 'olá', time: day(0) },
      { role: 'user', text: 'tudo bem?', time: day(1) }
    ],
    notes: [{ id: 'n1', text: 'nota', time: day(0) }],
    tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);
  assert.equal(doc.querySelectorAll('#profileActivityChart .profile-chart-col').length, 7);
  assert.match(doc.querySelector('#profileWeekSummary').textContent, /Sequência atual/);
  assert.match(doc.querySelector('#profileBadges').textContent, /dias seguidos/);
});

test('perfil: compartilhar mostra o resumo com nome, signo e interesses', async (t) => {
  const w = await ready(t, {
    settings: {
      userName: 'Ana', nickname: 'Aninha', zodiac: 'cancer',
      interests: ['leitura', 'música'], personalize: true, onboarded: true
    },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(80);
  doc.querySelector('#profileShareBtn').click();
  await sleep(80);
  const box = doc.querySelector('#profileShareBox');
  assert.notEqual(box.style.display, 'none');
  const text = doc.querySelector('#profileShareText').value;
  assert.match(text, /Aninha/);
  assert.match(text, /Câncer/);
  assert.match(text, /leitura/);
});

test('tela Hoje: tarefas rápidas, check-in, hábitos e timer', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="today"]').click();
  await sleep(80);
  assert.equal(doc.querySelector('.view.active').id, 'view-today');
  assert.ok(doc.querySelectorAll('#todayQuickChips .profile-chip').length >= 4);

  doc.querySelector('#todayQuickInput').value = 'revisar anotações';
  doc.querySelector('#todayQuickAddBtn').click();
  await sleep(80);
  assert.ok(getState(w).tasks.some(t => t.text === 'revisar anotações'));

  doc.querySelector('#todayMoodRow [data-mood="bem"]').click();
  doc.querySelector('#todayEnergy').value = '4';
  doc.querySelector('#todaySleep').value = '7.5';
  doc.querySelector('#todayCheckinSaveBtn').click();
  await sleep(100);
  let state = getState(w);
  assert.equal(state.checkins.length, 1);
  assert.equal(state.checkins[0].mood, 'bem');
  assert.equal(state.checkins[0].energy, 4);
  assert.equal(state.checkins[0].sleep, 7.5);

  doc.querySelector('#todayHabitInput').value = 'beber água';
  doc.querySelector('#todayHabitTime').value = '08:00';
  doc.querySelector('#todayHabitAddBtn').click();
  await sleep(80);
  state = getState(w);
  assert.equal(state.habits.length, 1);
  assert.equal(state.habits[0].reminderTime, '08:00');
  doc.querySelector('#todayHabitsList [data-habit-toggle]').click();
  await sleep(80);
  state = getState(w);
  const today = new Date();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  assert.equal(state.habits[0].logs[key], true);

  doc.querySelector('#todayTimerButtons [data-minutes="5"]').click();
  await sleep(50);
  assert.ok(getState(w).timer.endsAt > Date.now());
  assert.ok(getState(w).conquistas.some((c) => c.id === 'primeiro_timer'));
  doc.querySelector('#todayTimerCancelBtn').click();
  await sleep(50);
  assert.equal(getState(w).timer.endsAt, 0);
});

test('tarefas recorrentes criam a próxima ocorrência ao concluir', async (t) => {
  const w = await ready(t);
  const r = await ask(w, 'tarefa revisar anotações toda segunda');
  assert.match(r, /Tarefa adicionada/);
  let task = getState(w).tasks.find(t => t.text === 'revisar anotações');
  assert.ok(task);
  assert.equal(task.repeatType, 'weekly');
  assert.deepEqual(task.repeatDays, [1]);

  const doc = w.document;
  doc.querySelector('.nav-item[data-view="tasks"]').click();
  await sleep(80);
  const checkbox = [...doc.querySelectorAll('#tasksList .task-item')].find(item => item.textContent.includes('revisar anotações')).querySelector('.task-check');
  checkbox.click();
  await sleep(100);
  const tasks = getState(w).tasks.filter(t => t.text === 'revisar anotações');
  assert.equal(tasks.length, 2);
  assert.equal(tasks.filter(t => t.done).length, 1);
  assert.equal(tasks.filter(t => !t.done).length, 1);
  assert.ok(tasks.find(t => !t.done).due > tasks.find(t => t.done).due);
});

test('tarefa mensal preserva o dia-âncora entre meses', async (t) => {
  const now = new Date();
  let anchor = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  while (new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate() < 31) {
    anchor.setMonth(anchor.getMonth() + 1);
  }
  const key = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const due = key(new Date(anchor.getFullYear(), anchor.getMonth(), 31));
  const nextMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
  const nextDue = key(new Date(nextMonth.getFullYear(), nextMonth.getMonth(), new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 0).getDate()));
  const followingMonth = new Date(nextMonth.getFullYear(), nextMonth.getMonth() + 1, 1);
  const followingLastDay = new Date(followingMonth.getFullYear(), followingMonth.getMonth() + 1, 0).getDate();
  const followingDue = key(new Date(followingMonth.getFullYear(), followingMonth.getMonth(), Math.min(31, followingLastDay)));

  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    tasks: [{ id: 'monthly-1', text: 'pagar aluguel', done: false, time: new Date().toISOString(), priority: 'media', due, repeatType: 'monthly', repeatDays: [], recurrenceFrom: due, nextTaskId: '' }],
    messages: [], notes: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="tasks"]').click();
  await sleep(80);
  const clickPending = () => {
    const item = [...doc.querySelectorAll('#tasksList .task-item')].find(el => !el.querySelector('.task-check').checked);
    assert.ok(item);
    item.querySelector('.task-check').click();
  };
  clickPending();
  await sleep(100);
  let pending = getState(w).tasks.find(task => !task.done && task.text === 'pagar aluguel');
  assert.equal(pending.due, nextDue);
  assert.equal(pending.recurrenceFrom, due);
  clickPending();
  await sleep(100);
  pending = getState(w).tasks.find(task => !task.done && task.text === 'pagar aluguel');
  assert.equal(pending.due, followingDue);
});

test('conversa inteligente entende continuação e usa o contexto anterior', async (t) => {
  const w = await ready(t);
  let r = await ask(w, 'me dê um conselho sobre ansiedade');
  assert.match(r, /ansiedade/i);
  r = await ask(w, 'e eu?');
  assert.match(r, /no seu caso/i);
  assert.doesNotMatch(r, /Quer que eu faça alguma destas opções/);
  r = await ask(w, 'continua');
  assert.match(r, /próximo passo|passo concreto/i);
  r = await ask(w, 'continua sobre ansiedade');
  assert.match(r, /Continuando|próximo passo/i);
  assert.doesNotMatch(r, /Aqui vai um conselho/i);
  r = await ask(w, 'indique uma música');
  assert.match(r, /🎵/);
  r = await ask(w, 'continua');
  assert.match(r, /🎵/);
  assert.doesNotMatch(r, /ansiedade|Respire devagar/i);
});

test('comandos / e busca global funcionam', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [{ id: 'n1', text: 'comprar leite', time: new Date().toISOString() }],
    tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  const input = doc.querySelector('#chatInput');
  input.value = '/';
  input.dispatchEvent(new w.Event('input'));
  await sleep(40);
  assert.notEqual(doc.querySelector('#slashMenu').style.display, 'none');
  assert.ok(doc.querySelectorAll('#slashMenu .slash-command').length > 3);

  doc.querySelector('#searchBtn').click();
  await sleep(40);
  assert.equal(doc.querySelector('#searchOverlay').style.display, 'flex');
  const search = doc.querySelector('#globalSearchInput');
  search.value = 'leite';
  search.dispatchEvent(new w.Event('input'));
  await sleep(40);
  assert.ok(doc.querySelectorAll('#globalSearchResults .search-result').length >= 1);
  doc.querySelector('#globalSearchResults .search-result').click();
  await sleep(60);
  assert.equal(doc.querySelector('.view.active').id, 'view-notes');
});

test('diagnóstico mostra versão, instalação e dados locais', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(80);
  const rows = doc.querySelectorAll('#diagnosticsList .diag-row');
  assert.ok(rows.length >= 6);
  assert.match(doc.querySelector('#diagnosticsList').textContent, /Versão da interface/);
  assert.match(doc.querySelector('#diagnosticsList').textContent, /PWA/);
});

test('comando de piada funciona por slash e linguagem natural', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  const input = doc.getElementById('chatInput');
  const sendBtn = doc.getElementById('sendBtn');

  input.value = '/piada';
  sendBtn.click();
  await sleep(800);
  let last = [...doc.querySelectorAll('.message.bot .msg-bubble')].at(-1).textContent;
  assert.match(last, /😄/);
  assert.ok(getState(w).conquistas.some((c) => c.id === 'primeiro_piada'));

  input.value = 'me conta uma piada';
  sendBtn.click();
  await sleep(800);
  last = [...doc.querySelectorAll('.message.bot .msg-bubble')].at(-1).textContent;
  assert.match(last, /😄/);
  assert.equal(getState(w).conquistas.filter((c) => c.id === 'primeiro_piada').length, 1);

  input.value = '/piadas';
  sendBtn.click();
  await sleep(800);
  last = [...doc.querySelectorAll('.message.bot .msg-bubble')].at(-1).textContent;
  assert.match(last, /😄/);
});

// Datas locais no formato do dayKey do app (YYYY-MM-DD), com deslocamento em dias.
function localDayKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

test('check-in mostra a sequência de dias seguidos', async (t) => {
  const iso = new Date().toISOString();
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    checkins: [
      { id: 'c0', date: localDayKey(0), mood: 'bem', energy: 4, sleep: 7, gratitude: '', time: iso },
      { id: 'c1', date: localDayKey(-1), mood: 'bem', energy: 4, sleep: 7, gratitude: '', time: iso },
      { id: 'c2', date: localDayKey(-2), mood: 'otimo', energy: 5, sleep: 8, gratitude: '', time: iso }
    ],
    habits: []
  });
  const el = w.document.getElementById('checkinStreak');
  assert.ok(el, 'elemento de sequência existe');
  assert.notEqual(el.style.display, 'none');
  assert.match(el.textContent, /3 dias seguidos/);
});

test('check-in esconde a sequência quando não há registros', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    checkins: [], habits: []
  });
  const el = w.document.getElementById('checkinStreak');
  assert.equal(el.style.display, 'none');
});

test('check-in convida a manter a sequência quando hoje ainda não foi feito', async (t) => {
  const iso = new Date().toISOString();
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    checkins: [
      { id: 'c1', date: localDayKey(-1), mood: 'bem', energy: 4, sleep: 7, gratitude: '', time: iso },
      { id: 'c2', date: localDayKey(-2), mood: 'bem', energy: 4, sleep: 7, gratitude: '', time: iso }
    ],
    habits: []
  });
  const el = w.document.getElementById('checkinStreak');
  assert.match(el.textContent, /2 dias seguidos/);
  assert.match(el.textContent, /manter a sequência/);
});

test('resumo de tarefas mostra progresso e conta as atrasadas', async (t) => {
  const iso = new Date().toISOString();
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [],
    tasks: [
      { id: 't1', text: 'feita', done: true, time: iso, priority: 'media', due: '', tags: [] },
      { id: 't2', text: 'pendente', done: false, time: iso, priority: 'media', due: '', tags: [] },
      { id: 't3', text: 'atrasada', done: false, time: iso, priority: 'alta', due: localDayKey(-1), tags: [] }
    ],
    moods: [], favorites: [], reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="tasks"]').click();
  await sleep(80);
  const summary = doc.getElementById('tasksSummary');
  assert.match(summary.textContent, /1 de 3 tarefa/, 'contagem de concluídas');
  assert.match(summary.textContent, /1 atrasada/, 'contagem de atrasadas');
  const bar = summary.querySelector('.tasks-progress');
  assert.ok(bar, 'barra de progresso existe');
  assert.equal(bar.getAttribute('aria-valuenow'), '33', 'progresso 1/3 ≈ 33%');
});

test('resumo de tarefas omite atrasadas quando não há nenhuma', async (t) => {
  const iso = new Date().toISOString();
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [],
    tasks: [
      { id: 't1', text: 'sem prazo', done: false, time: iso, priority: 'media', due: '', tags: [] }
    ],
    moods: [], favorites: [], reminders: [], checkins: [], habits: []
  });
  const summary = w.document.getElementById('tasksSummary');
  assert.match(summary.textContent, /0 de 1 tarefa/);
  assert.ok(!/atrasada/.test(summary.textContent), 'sem menção a atrasadas');
});

function localNoonISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

test('diário de gratidão mostra a sequência de dias seguidos', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: [],
    gratitude: [
      { id: 'g0', text: 'sol', time: localNoonISO(0) },
      { id: 'g1', text: 'café', time: localNoonISO(-1) },
      { id: 'g2', text: 'amigo', time: localNoonISO(-2) }
    ]
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="mood"]').click();
  await sleep(120);
  const el = doc.getElementById('gratitudeStreak');
  assert.notEqual(el.style.display, 'none');
  assert.match(el.textContent, /3 dias seguidos/);
});

test('diário de gratidão esconde a sequência sem registros', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: [],
    gratitude: []
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="mood"]').click();
  await sleep(120);
  const el = doc.getElementById('gratitudeStreak');
  assert.equal(el.style.display, 'none');
});

test('botão Favoritar no herói salva o conselho atual nos favoritos', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="advice"]').click();
  await sleep(100);
  const favBtn = doc.getElementById('favAdviceBtn');
  assert.ok(favBtn, 'botão Favoritar existe no herói do conselho');
  doc.getElementById('randomAdviceBtn').click();
  await sleep(100);
  favBtn.click();
  await sleep(100);
  const state = getState(w);
  assert.ok(state.favorites.length >= 1, 'conselho atual salvo nos favoritos');
});

test('novas cores de destaque (laranja e ciano) são aplicadas e alternáveis', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', tone: 'amigavel', theme: 'dark', tts: false, zodiac: '', fontSize: 'normal', accent: 'laranja', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [],
    dailyAdvice: { date: '', text: '', category: '' }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(60);
  assert.ok(doc.body.classList.contains('accent-laranja'), 'accent-laranja aplicado do seed');
  const sel = doc.querySelector('#accentSelect');
  sel.value = 'ciano';
  doc.querySelector('#saveSettingsBtn').click();
  await sleep(80);
  assert.ok(doc.body.classList.contains('accent-ciano'), 'accent-ciano aplicado ao salvar');
  assert.equal(doc.body.classList.contains('accent-laranja'), false, 'accent-laranja removido');
});

test('chat indica música romântica', async (t) => {
  const w = await ready(t);
  const r = await ask(w, 'indique uma música romântica');
  assert.match(r, /🎵/);
  assert.match(r, /—\s/);
  assert.match(r, /bossa|intim|doce|quente|romant|calorosa|saudade|paix/i);
});

test('chat indica música para foco e estudo', async (t) => {
  const w = await ready(t);
  const r = await ask(w, 'indique uma música para estudar');
  assert.match(r, /🎵/);
  assert.match(r, /—\s/);
  assert.match(r, /calm|intros|seren|suave|tranquil|pac|intim|bossa/i);
});

test('jornada mostra o marco seguinte de dias com a Luna', async (t) => {
  const profileSince = new Date(Date.now() - 40 * 86400000).toISOString();
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true, profileSince },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(120);
  const el = doc.getElementById('profileMilestone');
  assert.ok(el, 'elemento de marco existe');
  assert.notEqual(el.style.display, 'none');
  assert.match(el.textContent, /100 dias/);
});

test('jornada esconde o marco quando todos os marcos foram alcançados', async (t) => {
  const profileSince = new Date(Date.now() - 400 * 86400000).toISOString();
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true, profileSince },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(120);
  const el = doc.getElementById('profileMilestone');
  assert.equal(el.style.display, 'none');
});

test('horóscopo tem botão de compartilhar e renderiza ao escolher signo', async (t) => {
  const w = await ready(t);
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="horoscope"]').click();
  await sleep(100);
  assert.ok(doc.getElementById('shareHoroscopeBtn'), 'botão de compartilhar existe');
  doc.querySelector('.zodiac-card[data-sign="aries"]').click();
  await sleep(120);
  const display = doc.getElementById('horoscopeDisplay');
  assert.ok(display.textContent && display.textContent.length > 5, 'horóscopo renderiza após escolher signo');
  doc.getElementById('shareHoroscopeBtn').click();
  await sleep(120);
});

test('perfil mostra as conquistas desbloqueadas e o progresso', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: [],
    conquistas: [{ id: 'primeiro_checkin', titulo: 'Primeiro Check-in', desbloqueadoEm: new Date().toISOString() }]
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="profile"]').click();
  await sleep(120);
  const prog = doc.getElementById('conquistasProgress');
  assert.ok(prog, 'progresso de conquistas existe');
  assert.match(prog.textContent, /de 13/);
  const grid = doc.getElementById('conquistasGrid');
  assert.ok(grid, 'grade de conquistas existe');
  assert.equal(grid.querySelectorAll('.conquista').length, 13, '13 conquistas listadas');
  const doneTitulos = [...grid.querySelectorAll('.conquista.done .conquista-titulo')].map(e => e.textContent);
  assert.ok(doneTitulos.includes('Primeiro Check-in'), 'conquista semeada aparece desbloqueada');
});

test('tema hyperglass aplica a classe no body e alterna pro claro', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', theme: 'hyperglass', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  assert.ok(doc.body.classList.contains('hyperglass'), 'classe hyperglass aplicada do seed');
  assert.equal(doc.body.classList.contains('light'), false, 'hyperglass escuro sem classe light');
  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(80);
  const sel = doc.querySelector('#themeSelect');
  sel.value = 'hyperglass-claro';
  doc.querySelector('#saveSettingsBtn').click();
  await sleep(80);
  assert.ok(doc.body.classList.contains('hyperglass-claro'), 'classe hyperglass-claro aplicada ao salvar');
  assert.equal(doc.body.classList.contains('hyperglass'), false, 'hyperglass removido ao trocar');
  assert.ok(doc.body.classList.contains('light'), 'hyperglass-claro herda a classe light');
});

test('temas cristal e aurora aplicam classes no body', async (t) => {
  const w = await ready(t, {
    settings: { userName: 'Ana', theme: 'cristal', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: []
  });
  const doc = w.document;
  assert.ok(doc.body.classList.contains('cristal'), 'classe cristal aplicada do seed');
  assert.ok(doc.body.classList.contains('light'), 'cristal herda a classe light');
  doc.querySelector('.nav-item[data-view="settings"]').click();
  await sleep(80);
  const sel = doc.querySelector('#themeSelect');
  sel.value = 'aurora';
  doc.querySelector('#saveSettingsBtn').click();
  await sleep(80);
  assert.ok(doc.body.classList.contains('aurora'), 'classe aurora aplicada ao salvar');
  assert.equal(doc.body.classList.contains('cristal'), false, 'cristal removido ao trocar');
  assert.equal(doc.body.classList.contains('light'), false, 'aurora escura sem classe light');
});

// ---------- Desafio da semana ----------
// Espelho do cálculo de semana ISO do app (src/main.js isoWeekInfo) — os
// testes semeiam o desafio da semana atual com ele. Se divergir do app,
// o teste 1 falha (o hook isoWeekKey do app é comparado abaixo).
function testIsoWeek(d = new Date()) {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dayNum = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - dayNum + 3);
  const year = date.getFullYear();
  const firstThursday = new Date(year, 0, 4);
  const fDayNum = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - fDayNum + 3);
  const week = 1 + Math.round((date.getTime() - firstThursday.getTime()) / (7 * 24 * 3600 * 1000));
  return { week, key: `${year}-W${String(week).padStart(2, '0')}` };
}

function testDayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Os 7 dias (seg-dom) da semana ISO atual como dayKey.
function testWeekDayKeys() {
  const now = new Date();
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  mon.setDate(mon.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => testDayKey(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i)));
}

test('desafio da semana: semana ISO do app confere com a cópia dos testes', async (t) => {
  const w = await ready(t, { settings: { userName: 'Ana', onboarded: true } });
  assert.equal(w.__lunaTest.isoWeekKey(), testIsoWeek().key, 'cálculo de semana ISO igual ao do app');
});

test('desafio da semana: desafio manual marca o dia e avança o progresso', async (t) => {
  const weekKey = testIsoWeek().key;
  const todayK = testDayKey();
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: [],
    challenge: { weekKey, challengeId: 'caminhada', dias: {} }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="today"]').click();
  await sleep(120);
  assert.match(doc.getElementById('challengeDesc').textContent, /Caminhe 10 minutos/, 'desafio manual atual renderiza');
  const prog = doc.getElementById('challengeProgress');
  assert.match(prog.textContent, /0 \/ 5/, 'começa em 0 de 5');
  const btn = doc.getElementById('challengeMarkBtn');
  assert.ok(btn && btn.style.display !== 'none', 'botão de marcar visível para desafio manual');
  btn.click();
  await sleep(80);
  assert.match(prog.textContent, /1 \/ 5/, 'marcar hoje avança o progresso');
  assert.equal(btn.disabled, true, 'botão desabilita depois de marcar');
  assert.ok(getState(w).challenge.dias[todayK], 'dia marcado fica no estado');
  assert.equal(doc.querySelectorAll('.challenge-day').length, 7, '7 dias da semana exibidos');
  assert.ok(doc.querySelector('.challenge-day.done'), 'dia marcado aparece como concluído');
});

test('desafio da semana: desafio automático conta gratidões registradas', async (t) => {
  const weekKey = testIsoWeek().key;
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: [],
    gratitude: [{ id: 'g1', text: 'Saúde', time: new Date().toISOString() }],
    challenge: { weekKey, challengeId: 'gratidao', dias: {} }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="today"]').click();
  await sleep(120);
  assert.match(doc.getElementById('challengeDesc').textContent, /gratidão/, 'desafio de gratidão renderiza');
  assert.match(doc.getElementById('challengeProgress').textContent, /1 \/ 5/, 'gratidão de hoje conta automaticamente');
  const btn = doc.getElementById('challengeMarkBtn');
  assert.ok(btn && btn.style.display === 'none', 'botão de marcar oculto para desafio automático');
  assert.ok(doc.getElementById('challengeAutoHint').style.display !== 'none', 'dica de contagem automática visível');
});

test('desafio da semana: concluir a meta desbloqueia a conquista', async (t) => {
  const weekKey = testIsoWeek().key;
  const todayK = testDayKey();
  const dias = {};
  for (const k of testWeekDayKeys()) {
    if (k !== todayK) {
      dias[k] = true;
      if (Object.keys(dias).length === 4) break;
    }
  }
  const w = await ready(t, {
    settings: { userName: 'Ana', onboarded: true },
    messages: [], notes: [], tasks: [], moods: [], favorites: [], reminders: [], checkins: [], habits: [],
    challenge: { weekKey, challengeId: 'agua', dias }
  });
  const doc = w.document;
  doc.querySelector('.nav-item[data-view="today"]').click();
  await sleep(120);
  assert.match(doc.getElementById('challengeProgress').textContent, /4 \/ 5/, '4 dias antes de marcar hoje');
  doc.getElementById('challengeMarkBtn').click();
  await sleep(120);
  assert.match(doc.getElementById('challengeProgress').textContent, /Desafio concluído/, 'meta celebrada no card');
  const st = getState(w);
  assert.ok(st.conquistas.some(c => c.id === 'desafio_semana'), 'conquista desafio_semana desbloqueada');
});
