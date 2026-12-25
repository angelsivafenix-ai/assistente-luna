/* Logica do horoscopo: fase da lua, previsoes diaria/semanal, por area e
   compatibilidade. Funcoes puras (dados em src/data/), extraidas do src/main.js. */
import { ZODIAC, MOON_PHASES } from './data/zodiac.js';
import { HOROSCOPE_MESSAGES, HOROSCOPE_BY_AREA, HOROSCOPE_DAILY_EXTRA } from './data/horoscope.js';
import { formatDateLong } from './utils.js';

  export function getMoonPhase(date = new Date()) {
    // Cálculo aproximado da fase da lua baseado em dias desde uma lua nova conhecida
    const knownNewMoon = new Date(2026, 0, 29); // aproximada
    const diffMs = date.getTime() - knownNewMoon.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const cycle = 29.53;
    const phaseIndex = ((diffDays % cycle) + cycle) % cycle;
    if (phaseIndex < 1.8) return MOON_PHASES[0];
    if (phaseIndex < 7.4) return MOON_PHASES[1];
    if (phaseIndex < 12.9) return MOON_PHASES[2];
    if (phaseIndex < 18.5) return MOON_PHASES[3];
    if (phaseIndex < 24.1) return MOON_PHASES[0];
    if (phaseIndex < 29.6) return MOON_PHASES[1];
    return MOON_PHASES[0];
  }

  export function getWeeklyHoroscope(sign) {
    // 7 dias de previsão, cada dia com uma variação da mensagem base
    const msgs = HOROSCOPE_MESSAGES[sign] || [];
    const baseMsgs = HOROSCOPE_BY_AREA[sign];
    const week = [];
    const today = new Date();
    const dayNames = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const seed = d.getFullYear()*10000 + (d.getMonth()+1)*100 + d.getDate() + sign.length;
      const idx = seed % msgs.length;
      let area = '';
      if (baseMsgs) {
        const areas = Object.keys(baseMsgs);
        const areaKey = areas[seed % areas.length];
        const areaMsgs = baseMsgs[areaKey];
        const areaIdx = (seed + areaKey.length) % areaMsgs.length;
        const areaLabels = { amor: 'Amor', trabalho: 'Trabalho', saude: 'Saúde', dinheiro: 'Dinheiro', familia: 'Família' };
        area = `🔸 ${areaLabels[areaKey]}: ${areaMsgs[areaIdx]}`;
      }
      week.push({
        day: dayNames[d.getDay()],
        date: d.getDate() + '/' + String(d.getMonth()+1).padStart(2,'0'),
        text: msgs[idx],
        area
      });
    }
    return week;
  }

  export function getDailyHoroscope(sign, date = new Date()) {
    const info = ZODIAC[sign];
    if (!info) return null;
    const msgs = HOROSCOPE_MESSAGES[sign] || [];
    // deterministic message per sign per day
    const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    const idx = (seed + sign.length * 7) % msgs.length;
    return {
      sign,
      name: info.name,
      emoji: info.emoji,
      text: msgs[idx],
      date: formatDateLong(date)
    };
  }

  export function getHoroscopeExtras(sign, date = new Date()) {
    const colors = ['Violeta','Azul','Verde','Rosa','Amarelo','Dourado','Branco','Laranja','Vermelho','Prata','Turquesa','Lilás'];
    const moods = ['Calmo','Focado','Inspirado','Confiante','Sensível','Corajoso','Leve','Determinado'];
    const seed = date.getFullYear()*10000 + (date.getMonth()+1)*100 + date.getDate() + sign.length*13;
    const color = colors[seed % colors.length];
    const number = (seed % 9) + 1;
    const mood = moods[(seed + 3) % moods.length];
    return { color, number, mood };
  }

  export function getHoroscopeByArea(sign, area) {
    const byArea = HOROSCOPE_BY_AREA[sign];
    if (!byArea) return null;
    const msgs = byArea[area];
    if (!msgs || msgs.length === 0) return null;
    const seed = new Date().getFullYear() * 10000 + (new Date().getMonth() + 1) * 100 + new Date().getDate();
    const idx = (seed + area.length * 5) % msgs.length;
    return msgs[idx];
  }

  export function getHoroscopeDailyExtra(sign) {
    const extra = HOROSCOPE_DAILY_EXTRA[sign];
    if (!extra) return null;
    return extra;
  }

  export function calcCompatibility(a, b) {
    const elems = { aries:'fogo', leao:'fogo', sagitario:'fogo', touro:'terra', virgem:'terra', capricornio:'terra', gemeos:'ar', libra:'ar', aquario:'ar', cancer:'agua', escorpiao:'agua', peixes:'agua' };
    const ea = elems[a], eb = elems[b];
    const names = (k) => (ZODIAC[k] ? ZODIAC[k].name : k);
    if (!ea || !eb) return { score: 0, text: 'Selecione dois signos válidos.' };
    if (a === b) return { score: 88, text: `${names(a)} com ${names(b)}: vocês se entendem bem, mas cuidado para repetir os mesmos erros. Com diálogo, a combinação flui.` };
    const pair = [ea, eb].sort().join('-');
    const base = { 'ar-fogo': 78, 'agua-agua': 82, 'agua-terra': 85, 'ar-ar': 76, 'fogo-fogo': 80, 'terra-terra': 84, 'agua-fogo': 60, 'ar-terra': 62, 'fogo-terra': 65, 'agua-ar': 68 };
    let score = base[pair] || 70;
    const seed = (a.length*31 + b.length*17 + new Date().getDate()) % 7;
    score = Math.min(98, score + seed);
    let tip = '';
    if (score >= 82) tip = 'Combinação forte hoje: aproveitem para conversar e criar planos juntos.';
    else if (score >= 70) tip = 'Boa conexão, mas exige paciência e escuta de ambos os lados.';
    else tip = 'Diferenças podem aparecer, mas com respeito e combinados claros dá para dar certo.';
    return { score, text: `${names(a)} + ${names(b)}: ${score}% de sintonia hoje. ${tip}` };
  }
