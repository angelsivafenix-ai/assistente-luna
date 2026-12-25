/* Utilitarios puros extraidos do src/main.js (sem state, sem DOM) */
import { REPEAT_TYPES, WEEKDAY_NAMES } from './data/constants.js';

  export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  export const nowISO = () => new Date().toISOString();

  export const escapeHtml = (str) => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  export const formatDateTime = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  export const formatTime = (date = new Date()) => {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  export const formatDateLong = (date = new Date()) => {
    return date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  export const dayKey = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // ---------- Decoração sazonal automática ----------
  // Natal: ativa de 1º a 25 de dezembro e some à meia-noite (início do dia 26).
  export const isChristmasSeason = (date = new Date()) => {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return month === 12 && day >= 1 && day <= 25;
  };

  // Ano Novo: ativa de 26 de dezembro a 6 de janeiro (semana do Ano Novo).
  export const isNewYearSeason = (date = new Date()) => {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return (month === 12 && day >= 26 && day <= 31) || (month === 1 && day >= 1 && day <= 6);
  };

  export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  export const normalize = (str) => String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  export const hasKeyword = (text, key) => {
    const idx = text.indexOf(key);
    if (idx === -1) return false;
    const before = idx === 0 ? ' ' : text[idx - 1];
    const after = idx + key.length >= text.length ? ' ' : text[idx + key.length];
    return !/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after);
  };

  export function extractTags(text) {
    const tags = [];
    const re = /#([\p{L}\p{N}_-]{2,20})/gu;
    let m;
    while ((m = re.exec(String(text || '')))) tags.push(m[1].toLowerCase());
    return Array.from(new Set(tags)).slice(0, 8);
  }

  export function normalizeTagsInput(raw) {
    return Array.from(new Set(String(raw || '')
      .split(',')
      .map(t => t.trim().replace(/^#/, '').toLowerCase())
      .filter(t => t.length >= 2 && t.length <= 20)
    )).slice(0, 8);
  }

  export function priorityWeight(p) { return ({ alta: 3, media: 2, baixa: 1 }[p] || 2); }

  export function priorityLabel(p) { return ({ alta: 'Alta', media: 'Média', baixa: 'Baixa' }[p] || 'Média'); }

  // ---------- Perfil: interesses e metas ----------
  export function sanitizeInterests(list) {
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(
      list.map(i => String(i || '').trim().toLowerCase()).filter(i => i.length >= 2 && i.length <= 24)
    )).slice(0, 12);
  }

  export function sanitizeGoals(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter(g => g && typeof g === 'object')
      .map(g => ({
        id: String(g.id || uid()),
        title: String(g.title || '').trim().slice(0, 60),
        progress: Math.max(0, Math.min(100, parseInt(g.progress, 10) || 0)),
        createdAt: g.createdAt || nowISO(),
        doneAt: g.doneAt || ''
      }))
      .filter(g => g.title);
  }

  export function sanitizeCheckins(list) {
    if (!Array.isArray(list)) return [];
    const seenDates = new Set();
    return list
      .filter(c => c && typeof c === 'object')
      .map(c => {
        let date = isValidDateStr(c.date) ? c.date : '';
        if (!date) {
          const fallback = new Date(c.time || Date.now());
          if (!Number.isNaN(fallback.getTime())) date = dayKey(fallback);
        }
        return {
          id: String(c.id || uid()),
          date,
          mood: String(c.mood || '').slice(0, 20),
          energy: Math.max(0, Math.min(5, parseInt(c.energy, 10) || 0)),
          sleep: Math.max(0, Math.min(24, parseFloat(c.sleep) || 0)),
          gratitude: String(c.gratitude || '').slice(0, 240),
          time: c.time || nowISO()
        };
      })
      .filter(c => {
        if (!c.date || seenDates.has(c.date)) return false;
        seenDates.add(c.date);
        return true;
      })
      .slice(0, 120);
  }

  export function sanitizeHabits(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter(h => h && typeof h === 'object')
      .map(h => ({
        id: String(h.id || uid()),
        title: String(h.title || '').trim().slice(0, 40),
        icon: String(h.icon || '⭐').slice(0, 4),
        reminderTime: /^\d{2}:\d{2}$/.test(h.reminderTime || '') ? h.reminderTime : '',
        lastFired: h.lastFired || '',
        createdAt: h.createdAt || nowISO(),
        logs: (h.logs && typeof h.logs === 'object') ? h.logs : {}
      }))
      .filter(h => h.title);
  }

  // Remove words like "amanhã"/"hoje" keeping accents intact.
  // Note: \b does not work after accented letters (ã is not a \w char), so we use unicode lookarounds.
  export function stripDateWords(text) {
    return String(text || '')
      .replace(/(^|[^\p{L}])(amanh[ãa]|hoje)(?=$|[^\p{L}])/giu, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  export function formatDateShort(isoDate) {
    if (!isoDate) return '';
    const d = new Date(isoDate + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
  }

  export function isValidDateStr(value) {
    const v = String(value || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const d = new Date(v + 'T00:00:00');
    return !Number.isNaN(d.getTime()) && dayKey(d) === v;
  }

  export function normalizeTimeStr(value) {
    const m = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return '';
    const hh = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    if (hh > 23 || mm > 59) return '';
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  export function isOverdue(due, done) {
    if (!due || done) return false;
    return due < dayKey(new Date());
  }

  export function isDueSoon(due, done) {
    if (!due || done) return false;
    const today = dayKey(new Date());
    const d = new Date(); d.setDate(d.getDate()+2);
    const soon = dayKey(d);
    return due >= today && due <= soon;
  }

  export function parseDateFromText(n) {
    const today = new Date();
    if (n.includes('hoje')) return dayKey(today);
    if (n.includes('amanha')) { const d = new Date(); d.setDate(d.getDate()+1); return dayKey(d); }
    const m = n.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
    if (m) {
      const dd = String(parseInt(m[1],10)).padStart(2,'0');
      const mm = String(parseInt(m[2],10)).padStart(2,'0');
      const yy = m[3] ? (m[3].length===2 ? '20'+m[3] : m[3]) : String(today.getFullYear());
      return `${yy}-${mm}-${dd}`;
    }
    return '';
  }

  export function parseTimeFromText(n) {
    const m = n.match(/(?:as|às)?\s*(\d{1,2})(?::|h)(\d{2})|\b(\d{1,2})\s*h\b/);
    if (!m) return '';
    const hh = String(Math.min(23, parseInt(m[1] || m[3],10))).padStart(2,'0');
    const mm = String(Math.min(59, parseInt(m[2] || '0',10))).padStart(2,'0');
    return `${hh}:${mm}`;
  }

  export function sanitizeRepeatType(value) {
    const v = String(value || 'none').toLowerCase();
    return REPEAT_TYPES.includes(v) ? v : 'none';
  }

  export function repeatLabel(task) {
    const type = sanitizeRepeatType(task && task.repeatType);
    if (type === 'daily') return 'Todo dia';
    if (type === 'weekdays') return 'Dias úteis';
    if (type === 'monthly') return 'Todo mês';
    if (type === 'weekly') {
      const days = Array.isArray(task && task.repeatDays) ? task.repeatDays : [];
      if (!days.length) return 'Toda semana';
      return days.map(d => WEEKDAY_NAMES[d]).join(', ');
    }
    return '';
  }

  export function repeatTypeFromPrompt(value) {
    const n = normalize(value);
    if (n.includes('todo dia')) return 'daily';
    if (n.includes('dias uteis')) return 'weekdays';
    if (n.includes('toda semana')) return 'weekly';
    if (n.includes('todo mes')) return 'monthly';
    if (n.includes('daily')) return 'daily';
    if (n.includes('weekdays')) return 'weekdays';
    if (n.includes('weekly')) return 'weekly';
    if (n.includes('monthly')) return 'monthly';
    return 'none';
  }

  export function repeatPromptLabel(type) {
    return ({ none: 'Não repetir', daily: 'Todo dia', weekdays: 'Dias úteis', weekly: 'Toda semana', monthly: 'Todo mês' }[sanitizeRepeatType(type)] || 'Não repetir');
  }

  export function parseRepeatFromText(n) {
    const days = [];
    WEEKDAY_NAMES.forEach((name, index) => {
      const short = name.split('-')[0];
      const normalizedName = normalize(name);
      const normalizedShort = normalize(short);
      if (n.includes(normalizedName) || (normalizedShort.length >= 4 && n.includes(normalizedShort))) days.push(index);
    });
    if (days.length) return { repeatType: 'weekly', repeatDays: days };
    if (n.includes('todo dia') || n.includes('todos os dias') || n.includes('diariamente')) return { repeatType: 'daily', repeatDays: [] };
    if (n.includes('dias uteis') || n.includes('de segunda a sexta') || n.includes('segunda a sexta')) return { repeatType: 'weekdays', repeatDays: [] };
    if (n.includes('toda semana') || n.includes('semanalmente') || n.includes('todo sabado') || n.includes('todo domingo')) return { repeatType: 'weekly', repeatDays: [] };
    if (n.includes('todo mes') || n.includes('mensalmente')) return { repeatType: 'monthly', repeatDays: [] };
    return { repeatType: 'none', repeatDays: [] };
  }

  export function stripRepeatWords(text) {
    let out = String(text || '');
    out = out.replace(/\b(todos os dias|diariamente|dias uteis|de segunda a sexta|segunda a sexta|toda semana|semanalmente|todo mes|mensalmente|todo dia)\b/gi, '');
    WEEKDAY_NAMES.forEach(name => {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const short = name.split('-')[0];
      const escapedShort = short.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(`\\b(toda|todo|às?)\\s+${escaped}\\b`, 'gi'), '');
      out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), '');
      out = out.replace(new RegExp(`\\b(toda|todo|às?)\\s+${escapedShort}\\b`, 'gi'), '');
      out = out.replace(new RegExp(`\\b${escapedShort}\\b`, 'gi'), '');
    });
    return out.replace(/\s{2,}/g, ' ').replace(/^[\s,.-]+|[\s,.-]+$/g, '').trim();
  }

  export function nextRecurringDate(task, fromDate) {
    const type = sanitizeRepeatType(task && task.repeatType);
    if (type === 'none') return '';
    const base = isValidDateStr(task && task.due)
      ? new Date(`${task.due}T12:00:00`)
      : (fromDate ? new Date(`${fromDate}T12:00:00`) : new Date());
    if (fromDate && isValidDateStr(fromDate)) {
      const todayDate = new Date(`${fromDate}T12:00:00`);
      if (todayDate > base) base.setTime(todayDate.getTime());
    }
    const date = new Date(base.getTime());
    if (Number.isNaN(date.getTime())) return '';

    if (type === 'daily') {
      date.setDate(date.getDate() + 1);
      return dayKey(date);
    }
    if (type === 'weekdays') {
      do { date.setDate(date.getDate() + 1); }
      while (date.getDay() === 0 || date.getDay() === 6);
      return dayKey(date);
    }
    if (type === 'weekly') {
      const wanted = Array.isArray(task.repeatDays) && task.repeatDays.length ? task.repeatDays : [date.getDay()];
      for (let i = 1; i <= 14; i++) {
        const candidate = new Date(base.getTime());
        candidate.setDate(base.getDate() + i);
        if (wanted.includes(candidate.getDay())) return dayKey(candidate);
      }
      return '';
    }
    if (type === 'monthly') {
      // Preserve o dia original da recorrência. Assim, uma tarefa criada no
      // dia 31 continua dia 31 nos meses seguintes (em fevereiro, vira 28/29).
      const anchorValue = isValidDateStr(task && task.recurrenceFrom)
        ? task.recurrenceFrom
        : dayKey(base);
      const anchor = new Date(`${anchorValue}T12:00:00`);
      const targetYear = date.getFullYear();
      const targetMonth = date.getMonth() + 1;
      const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
      const targetDay = Math.min(anchor.getDate(), lastDay);
      const next = new Date(targetYear, targetMonth, targetDay, 12);
      if (Number.isNaN(next.getTime())) return '';
      return dayKey(next);
    }
    return '';
  }


  export function formatMessageText(text) {
    // escape then apply simple markdown: **bold**, *italic*, newlines, lists
    let s = escapeHtml(text);
    // convert URLs to clickable links
    s = s.replace(
      /(https?:\/\/[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer nofollow" class="msg-link">$1</a>'
    );
    // bold
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    // italic
    s = s.replace(/\*(.+?)\*/g, '<em>$1</em>');
    // lists
    const lines = s.split('\n');
    let out = '';
    let inList = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const m = line.match(/^- (.*)$/);
      if (m) {
        if (!inList) { out += '<ul>'; inList = true; }
        out += `<li>${m[1]}</li>`;
      } else {
        if (inList) { out += '</ul>'; inList = false; }
        if (line.trim() === '') {
          // paragraph break
          if (out && !out.endsWith('</p>') && !out.endsWith('</ul>')) out += '<br>';
        } else {
          out += `<p>${line}</p>`;
        }
      }
    }
    if (inList) out += '</ul>';
    // clean up extra breaks
    out = out.replace(/(<br>\s*){2,}/g, '<br>');
    return out;
  }


/* Helpers adicionais extraidos do src/main.js (lote 7) */
  export function checkinMoodScore(mood) {
    return ({ otimo: 5, bem: 4, ok: 3, cansado: 2, ansioso: 2, triste: 1 }[mood] || 0);
  }

  export function moodScore(mood) {
    return ({ otimo:5, bem:4, ok:3, cansado:2, ansioso:2, triste:1 }[mood] || 3);
  }

  export function moodLabelByScore(score) {
    if (score >= 4.2) return 'ótimo';
    if (score >= 3.4) return 'bom';
    if (score >= 2.6) return 'misto';
    if (score >= 1.8) return 'difícil';
    return 'bem difícil';
  }

  export function formatTimer(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  export function habitIconForTitle(title) {
    const n = normalize(title);
    if (n.includes('agua') || n.includes('beber')) return '💧';
    if (n.includes('leitura') || n.includes('ler') || n.includes('estudar') || n.includes('estudo')) return '📚';
    if (n.includes('caminhada') || n.includes('caminhar') || n.includes('exercicio')) return '🚶';
    if (n.includes('meditar') || n.includes('meditacao') || n.includes('yoga')) return '🧘';
    if (n.includes('sono') || n.includes('dormir')) return '🌙';
    if (n.includes('comida') || n.includes('alimentacao') || n.includes('almocar')) return '🥗';
    return '⭐';
  }

  export function habitStreak(habit) {
    if (!habit || !habit.logs) return 0;
    const cursor = new Date();
    const today = dayKey(cursor);
    if (!habit.logs[today]) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (habit.logs[dayKey(cursor)]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  export function zodiacFromBirthday(value) {
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    const month = parseInt(m[2], 10);
    const day = parseInt(m[3], 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) return '';
    const starts = [
      [1, 20, 'aquario'], [2, 19, 'peixes'], [3, 21, 'aries'], [4, 20, 'touro'],
      [5, 21, 'gemeos'], [6, 21, 'cancer'], [7, 23, 'leao'], [8, 23, 'virgem'],
      [9, 23, 'libra'], [10, 23, 'escorpiao'], [11, 22, 'sagitario'], [12, 22, 'capricornio']
    ];
    let sign = 'capricornio';
    starts.forEach(([mm, dd, key]) => {
      if (month > mm || (month === mm && day >= dd)) sign = key;
    });
    return sign;
  }

  export function formatBirthday(value) {
    if (!isValidDateStr(value)) return '';
    const d = new Date(value + 'T00:00:00');
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
  }

  export function sanitizeImportedNotes(list) {
    return (Array.isArray(list) ? list : [])
      .filter(n => n && typeof n === 'object')
      .map(n => ({
        ...n,
        id: String(n.id || uid()),
        text: String(n.text || '').slice(0, 10000),
        time: n.time || nowISO(),
        pinned: !!n.pinned,
        color: n.color || 'default',
        tags: (Array.isArray(n.tags) ? n.tags : extractTags(String(n.text || '')))
          .map(t => String(t).trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 8)
      }));
  }

  export function sanitizeImportedTasks(list) {
    return (Array.isArray(list) ? list : [])
      .filter(t => t && typeof t === 'object')
      .map(t => ({
        ...t,
        id: String(t.id || uid()),
        text: String(t.text || '').slice(0, 10000),
        done: !!t.done,
        time: t.time || nowISO(),
        completedAt: t.completedAt || '',
        priority: ['alta', 'media', 'baixa'].includes(t.priority) ? t.priority : 'media',
        due: isValidDateStr(t.due) ? t.due : '',
        tags: (Array.isArray(t.tags) ? t.tags : [])
          .map(tag => String(tag).trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 8),
        repeatType: ['daily', 'weekdays', 'weekly', 'monthly'].includes(t.repeatType) ? t.repeatType : 'none',
        repeatDays: Array.isArray(t.repeatDays) ? t.repeatDays.map(d => parseInt(d, 10)).filter(d => d >= 0 && d <= 6) : [],
        recurrenceFrom: isValidDateStr(t.recurrenceFrom) ? t.recurrenceFrom : '',
        nextTaskId: String(t.nextTaskId || '')
      }));
  }

  export function sanitizeImportedReminders(list) {
    return (Array.isArray(list) ? list : [])
      .filter(r => r && typeof r === 'object')
      .map(r => ({
        ...r,
        id: String(r.id || uid()),
        enabled: r.enabled !== false,
        time: normalizeTimeStr(r.time) || '09:00',
        text: String(r.text || 'Lembrete da Luna').slice(0, 140),
        date: isValidDateStr(r.date) ? r.date : '',
        createdAt: r.createdAt || nowISO(),
        lastFired: r.lastFired || ''
      }));
  }

  // ---------- Update checker ----------
  export function normalizeVersion(v) {
    return String(v || '').trim().replace(/^v/i, '');
  }

  export function compareVersions(a, b) {
    const pa = normalizeVersion(a).split('.').map(n => parseInt(n, 10) || 0);
    const pb = normalizeVersion(b).split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const na = pa[i] || 0;
      const nb = pb[i] || 0;
      if (na > nb) return 1;
      if (na < nb) return -1;
    }
    return 0;
  }

  export function releaseItems(value) {
    if (Array.isArray(value)) {
      return value.map(item => String(item || '').trim()).filter(Boolean);
    }
    const text = String(value || '').trim();
    if (!text) return [];
    return text.split(/\r?\n/).map(item => item
      .replace(/^\s*[-*]\s+/, '')
      .replace(/^\s*#+\s*/, '')
      .replace(/\*\*/g, '')
      .trim()
    ).filter(Boolean);
  }
