/* Storage: chave, estado padrao e carga/migracao do localStorage.
   Extraido do src/main.js; depende apenas dos utilitarios de src/utils.js. */
import { uid, nowISO, extractTags, normalizeTagsInput, sanitizeInterests, sanitizeGoals, sanitizeCheckins, sanitizeHabits } from './utils.js';

  export const STORAGE_KEY = 'luna_assistente_v1';

  export const defaultState = () => ({
    settings: {
      userName: '',
      nickname: '',
      birthday: '',
      bio: '',
      avatar: '',
      interests: [],
      goals: [],
      personalize: true,
      profileSince: new Date().toISOString(),
      tone: 'amigavel', // amigavel | direta | motivacional
      theme: 'dark',
      tts: false,
      zodiac: '',
      fontSize: 'normal', // small | normal | large
      accent: 'roxo', // roxo | azul | verde | rosa
      notificationsEnabled: false,
      pushEnabled: false,
      pushDeviceId: '',
      pushEndpoint: '',
      onboarded: false,
      autoBackupEnabled: true,
      backupReminderEnabled: true,
      backupReminderIntervalDays: 7,
      lastExportAt: '',
      lastExportReminderAt: '',
      lastAutoBackupAt: '',
      // legacy (kept for migration)
      reminderEnabled: false,
      reminderTime: '09:00',
      reminderText: 'Hora de cuidar de você. Veja suas tarefas e respire um pouco.',
      listenOnly: false, // se true, a Luna acolhe sem dar conselhos automáticos
      language: 'pt', // pt | en | es
    },
    messages: [],
    notes: [],
    tasks: [],
    moods: [],
    favorites: [],
    dailyAdvice: { date: '', text: '', category: '' },
    reminders: [],
    reminderLastFired: '',
    customTags: [],
    autoBackups: [],
    checkins: [],
    habits: [],
    gratitude: [],
    timer: { endsAt: 0, label: '', notified: false },
    pomodoro: { date: '', count: 0 },
    conquistas: [],
    challenge: { weekKey: '', challengeId: '', dias: {} }
  });

  export function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return defaultState();
      const base = defaultState();
      const merged = { ...base, ...parsed, settings: { ...base.settings, ...(parsed.settings || {}) } };

      // Migrate notes
      merged.notes = Array.isArray(merged.notes) ? merged.notes
        .filter(n => n && typeof n === 'object')
        .map(n => ({
          id: String(n.id || uid()),
          text: n.text || '',
          time: n.time || nowISO(),
          pinned: !!n.pinned,
          color: n.color || 'default',
          tags: Array.isArray(n.tags) ? n.tags : extractTags(n.text || '')
        })) : [];

      // Migrate tasks
      merged.tasks = Array.isArray(merged.tasks) ? merged.tasks
        .filter(t => t && typeof t === 'object')
        .map(t => ({
          id: String(t.id || uid()),
          text: t.text || '',
          done: !!t.done,
          time: t.time || nowISO(),
          completedAt: t.completedAt || '',
          priority: t.priority || 'media',
          due: t.due || '',
          tags: Array.isArray(t.tags) ? t.tags : [],
          repeatType: ['daily', 'weekdays', 'weekly', 'monthly'].includes(t.repeatType) ? t.repeatType : 'none',
          repeatDays: Array.isArray(t.repeatDays) ? t.repeatDays.map(d => parseInt(d, 10)).filter(d => d >= 0 && d <= 6) : [],
          recurrenceFrom: t.recurrenceFrom || '',
          nextTaskId: t.nextTaskId || ''
        })) : [];

      // Migrate reminders (from legacy single reminder)
      if (!Array.isArray(merged.reminders)) merged.reminders = [];
      if (!merged.reminders.length && merged.settings && merged.settings.reminderEnabled) {
        merged.reminders.push({
          id: uid(),
          enabled: true,
          time: merged.settings.reminderTime || '09:00',
          text: merged.settings.reminderText || 'Hora de cuidar de você.',
          lastFired: merged.reminderLastFired || ''
        });
      }
      merged.reminders = merged.reminders
        .filter(r => r && typeof r === 'object')
        .map(r => ({
          id: String(r.id || uid()),
          enabled: r.enabled !== false,
          time: r.time || '09:00',
          text: r.text || 'Lembrete da Luna',
          date: r.date || '',
          createdAt: r.createdAt || '',
          lastFired: r.lastFired || ''
        }));

      // Migrate moods
      merged.moods = Array.isArray(merged.moods) ? merged.moods
        .filter(m => m && typeof m === 'object')
        .map(m => ({
          ...m,
          id: String(m.id || uid()),
          mood: String(m.mood || '').slice(0, 20),
          label: String(m.label || m.mood || '').slice(0, 40),
          emoji: String(m.emoji || '').slice(0, 8),
          time: m.time || nowISO()
        })) : [];
      merged.favorites = Array.isArray(merged.favorites) ? merged.favorites
        .filter(f => f && typeof f === 'object')
        .map(f => ({ ...f, id: String(f.id || uid()) })) : [];
      merged.messages = Array.isArray(merged.messages) ? merged.messages
        .filter(m => m && typeof m === 'object')
        .map(m => ({
          ...m,
          id: String(m.id || uid()),
          role: m.role === 'user' ? 'user' : 'assistant',
          text: String(m.text || '').slice(0, 10000),
          time: m.time || nowISO()
        })) : [];
      merged.customTags = Array.isArray(merged.customTags) ? normalizeTagsInput(merged.customTags.join(',')) : [];
      merged.autoBackups = Array.isArray(merged.autoBackups) ? merged.autoBackups
        .filter(b => b && typeof b === 'object')
        .slice(0, 10) : [];

      // derive custom tags from existing data if empty
      if (!merged.customTags.length) {
        const derived = [];
        merged.notes.forEach(n => (n.tags||[]).forEach(t => derived.push(t)));
        merged.tasks.forEach(t => (t.tags||[]).forEach(t => derived.push(t)));
        merged.customTags = normalizeTagsInput(derived.join(','));
      }

      merged.settings.interests = sanitizeInterests(merged.settings.interests);
      merged.settings.goals = sanitizeGoals(merged.settings.goals);
      merged.checkins = sanitizeCheckins(merged.checkins);
      merged.habits = sanitizeHabits(merged.habits);
      merged.gratitude = Array.isArray(merged.gratitude)
        ? merged.gratitude.filter(g => g && typeof g === 'object')
          .map(g => ({ id: String(g.id || uid()), text: String(g.text || '').slice(0, 280), time: g.time || nowISO() }))
        : [];
      // conquistas: garante array de objetos (um backup/localStorage corrompido
      // com tipo errado nao pode rebentar .some()/.push() em desbloquearConquista)
      merged.conquistas = Array.isArray(merged.conquistas)
        ? merged.conquistas.filter(c => c && typeof c === 'object')
        : [];
      // desafio da semana: forma sempre valida (backup corrompido nao pode
      // rebentar a renderizacao do card no Hoje)
      const ch = merged.challenge;
      merged.challenge = {
        weekKey: ch && typeof ch.weekKey === 'string' ? ch.weekKey.slice(0, 12) : '',
        challengeId: ch && typeof ch.challengeId === 'string' ? ch.challengeId.slice(0, 30) : '',
        dias: ch && ch.dias && typeof ch.dias === 'object' && !Array.isArray(ch.dias)
          ? Object.fromEntries(Object.entries(ch.dias).filter(([k, v]) => typeof k === 'string' && !!v).slice(0, 40))
          : {}
      };
      if (!merged.timer || typeof merged.timer !== 'object' || Array.isArray(merged.timer)) merged.timer = { endsAt: 0, label: '' };
      merged.timer.endsAt = Number(merged.timer.endsAt) || 0;
      merged.timer.label = String(merged.timer.label || '').slice(0, 40);
      merged.timer.notified = !!merged.timer.notified;
      if (!merged.pomodoro || typeof merged.pomodoro !== 'object' || Array.isArray(merged.pomodoro)) merged.pomodoro = { date: '', count: 0 };
      merged.pomodoro.date = String(merged.pomodoro.date || '');
      merged.pomodoro.count = Math.max(0, parseInt(merged.pomodoro.count, 10) || 0);

      // onboarding: if user already has data/name, don't force
      if (merged.settings.onboarded === false) {
        const hasData = merged.settings.userName || merged.messages.length || merged.notes.length || merged.tasks.length || merged.moods.length;
        if (hasData) merged.settings.onboarded = true;
      }

      return merged;
    } catch (e) {
      return defaultState();
    }
  }
