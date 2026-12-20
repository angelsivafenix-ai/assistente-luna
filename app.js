/* ==========================================
   LUNA - Assistente Virtual
   Funciona offline, dados salvos no localStorage
   ========================================== */

(() => {
  'use strict';

  const APP_VERSION = '2.6.19';
  const REPO_RELEASES_URL = 'https://github.com/angelsivafenix-ai/assistente-luna/releases';
  const LATEST_RELEASE_API = 'https://api.github.com/repos/angelsivafenix-ai/assistente-luna/releases/latest';

  // ---------- Utilities ----------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const nowISO = () => new Date().toISOString();
  const escapeHtml = (str) => String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const formatDateTime = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const formatTime = (date = new Date()) => {
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDateLong = (date = new Date()) => {
    return date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  const dayKey = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // ---------- Decoração sazonal automática ----------
  // Natal: ativa de 1º a 25 de dezembro e some à meia-noite (início do dia 26).
  const isChristmasSeason = (date = new Date()) => {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return month === 12 && day >= 1 && day <= 25;
  };

  // Ano Novo: ativa de 26 de dezembro a 6 de janeiro (semana do Ano Novo).
  const isNewYearSeason = (date = new Date()) => {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return (month === 12 && day >= 26 && day <= 31) || (month === 1 && day >= 1 && day <= 6);
  };

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const normalize = (str) => String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const hasKeyword = (text, key) => {
    const idx = text.indexOf(key);
    if (idx === -1) return false;
    const before = idx === 0 ? ' ' : text[idx - 1];
    const after = idx + key.length >= text.length ? ' ' : text[idx + key.length];
    return !/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after);
  };

  // ---------- Internacionalização (i18n) ----------
  // Idiomas suportados: pt (padrão), en, es
  // As respostas da Luna (conselhos, mensagens de crise, etc.) permanecem em português.
  const I18N = {
    pt: {
      // Perfil
      profile: 'Perfil',
      yourData: 'Seus dados',
      name: 'Nome',
      nameHint: 'Como a Luna deve te chamar.',
      nickname: 'Apelido (opcional)',
      nicknameHint: 'Um carinho a mais nas respostas. Se vazio, usamos o nome.',
      birthday: 'Aniversário (opcional)',
      birthdayHint: 'Escolha o ano direto na lista, sem voltar mês a mês.',
      zodiac: 'Signo',
      zodiacHint: 'Escolha ou deixe a Luna descobrir pelo aniversário.',
      bio: 'Sobre você',
      bioHint: 'Gostos, momento de vida, o que te faz bem...',
      useProfile: 'Usar meu perfil nas respostas',
      useProfileHint: 'Quando ligado, a Luna usa seu nome, signo, interesses e metas nas conversas.',
      saveProfile: 'Salvar perfil',

      // Interesses
      interests: 'Interesses',
      interestsHint: 'O que você gosta. A Luna usa para indicar músicas, conselhos e perguntas personalizadas.',
      addInterest: 'Adicionar',

      // Metas
      goals: 'Metas',
      goalsHint: 'Metas simples para acompanhar o progresso.',
      addGoal: 'Adicionar meta',

      // Jornada
      journey: 'Sua jornada com a Luna',
      about: 'Sobre a Luna 🌙',
      aboutText: 'A Luna é sua assistente virtual: um espaço para conversar, organizar o dia e cuidar de você. Ela guarda tudo neste aparelho e funciona offline.',
      privacyNote: 'A Luna não substitui ajuda profissional. Em momentos difíceis, procure apoio de alguém de confiança ou um profissional de saúde.',
      conversations: 'Conversa — conselhos, desabafos e companhia no dia a dia.',
      organization: 'Organização — anotações, tarefas e lembretes.',
      wellBeing: 'Bem-estar — humor, música do dia e mensagens de alto astral.',
      horoscope: 'Horóscopo — mensagens leves para refletir.',
      privacy: 'Privacidade — seus dados ficam no seu aparelho; nada de conversas é enviado.',
      stats: 'dias com a Luna',
      msgs: 'mensagens suas',
      notes: 'anotações',
      openTasks: 'tarefas abertas',
      doneTasks: 'tarefas concluídas',
      moods: 'registros de humor',
      reminders: 'lembretes ativos',
      favorites: 'conselhos salvos',
      goalsDone: 'metas concluídas',
      streak: 'dias seguidos',

      // Configurações
      settings: 'Configurações',
      settingsHint: 'Personalize a Luna do seu jeito.',
      yourName: 'Seu nome',
      yourNameHint: 'A Luna vai usar seu nome nas conversas.',
      tone: 'Tom da assistente',
      toneHint: 'Define o estilo das respostas da Luna.',
      appearance: 'Aparência',
      appearanceHint: 'Escolha entre tema escuro ou claro.',
      fontSize: 'Tamanho do texto',
      fontSizeHint: 'Ajuste o tamanho da fonte para melhor leitura.',
      accentColor: 'Cor de destaque',
      accentColorHint: 'Personalize a cor principal da Luna.',
      tts: 'Voz da Luna (falar respostas)',
      ttsHint: 'Quando ativado, a Luna lê as respostas em voz alta (quando suportado pelo dispositivo).',
      listenOnly: 'Ouvir apenas',
      listenOnlyHint: 'A Luna acolhe você sem dar conselhos automáticos, apenas escuta e acompanha.',
      browserNotif: 'Notificações do navegador',
      browserNotifHint: 'Permite avisos de lembrete quando o navegador permitir (além do aviso no app).',
      language: 'Idioma',
      languageHint: 'Escolha o idioma da interface da Luna.',
      addReminder: '+ Lembrete',
      reminders: 'Lembretes',
      remindersHint: 'Crie vários lembretes e ative/desative individualmente. Os avisos aparecem quando o app estiver aberto (ou por notificação do navegador, se permitida).',
      pushNotif: 'Notificações push (celular)',
      pushNotifHint: 'Receba os lembretes mesmo com o app fechado. No Android, use o Chrome e instale a Luna na tela inicial para o push funcionar.',
      checkPushSupport: 'Verificando suporte a push...',
      pushEnabled: 'Push ativado',
      pushDisabled: 'Push desativado',
      enablePush: 'Ativar push',
      disablePush: 'Desativar push',
      backup: 'Backup',
      backupHint: 'Exporte ou importe seus dados. Tudo fica salvo neste aparelho.',
      exportBackup: 'Exportar backup',
      importBackup: 'Importar backup',
      resetData: 'Resetar dados',
      resetDataHint: 'Apaga tudo e começa do zero.',
      diagnose: 'Diagnóstico',
      diagnoseHint: 'Verificar versão, instalação e dados locais.',
      update: 'Atualização',
      checkUpdate: 'Verificar atualização',
      noUpdate: 'Você já está na versão mais recente.',
      updateAvailable: 'Nova versão disponível.',
      shareProfile: 'Compartilhar perfil',
      copyText: 'Copiar texto',
      removePhoto: 'Remover foto',
      changePhoto: 'Trocar foto',

      // Navegação
      today: 'Hoje',
      chat: 'Conversa',
      music: 'Música',
      horoscopeMenu: 'Horóscopo',
      notesMenu: 'Anotações',
      tasksMenu: 'Tarefas',
      remindersMenu: 'Lembretes',
      settingsMenu: 'Configurações',

      // Toast / mensagens
      profileSaved: 'Perfil salvo.',
      dataExported: 'Backup exportado.',
      dataImported: 'Backup importado.',
      dataReset: 'Dados resetados.',
      updateChecked: 'Você já está na versão mais recente.',
      noConnection: 'Sem conexão.',
      copied: 'Copiado!',

      // Ajuda
      helpTitle: 'Aqui vai o que eu posso fazer:',
      helpAdvice: 'Conselhos: "me dê um conselho de amor" (ou outro tema)',
      helpHoroscope: 'Horóscopo: "horóscopo de áries" / "meu horóscopo"',
      helpMusic: 'Música: "indique uma música de alto astral" / "música do dia"',
      helpJoke: 'Piada: "me conta uma piada" / "/piada"',
      helpNote: 'Anotar: "anotar comprar leite #casa"',
      helpTask: 'Tarefa: "tarefa pagar conta amanhã alta prioridade"',
      helpReminder: 'Lembrete: "lembrar amanhã às 8h de beber água"',
      helpToday: 'Check-in e hábitos: use a tela Hoje para registrar humor, energia, sono e sequências',
      helpSearch: 'Busca global: clique na lupa ou digite "/buscar"',
      helpShortcuts: 'Atalhos: digite "/" no chat para ver os comandos rápidos',
      helpTags: 'Tags: "minhas tags" / "criar tag trabalho" / "excluir tag trabalho"',
      helpBackup: 'Backup: "exportar backup" / "meus backups"',
      helpClear: 'Conversa: "limpar conversa"',
      helpSaveAdvice: 'Salvar conselho: "salvar esse conselho"',
      helpName: 'Seu nome/tom: "meu nome é Ana" / "tom direto"',
      helpBreath: 'Respiração: "fazer exercício de respiração"',
      helpListenOnly: 'Ouvir apenas: "/ouvir" ativa o modo em que a Luna acolhe sem dar conselhos automáticos',
      helpAdviceOfTheDay: 'Conselho do dia: "/conselho dia" mostra o conselho fixo de hoje',

      // Diagnóstico
      diagnosis: 'Diagnóstico',
      diagnosisTitle: 'Versão, instalação e dados locais',
      interfaceVersion: 'Versão da interface',
      apkVersion: 'APK',
      installation: 'Instalação',
      internet: 'Internet',
      serviceWorker: 'Service Worker',
      notifications: 'Notificações',
      nativeAlarms: 'Alarmes nativos',
      push: 'Push',
      localData: 'Dados locais',
      timer: 'Timer',
      lastExport: 'Último export',
      copyDiagnostics: 'Copiar diagnóstico',
      clearCache: 'Limpar cache',
      reloadApp: 'Recarregar app',

      // Tom
      toneFriendly: 'Amigável e acolhedora',
      toneDirect: 'Direta e objetiva',
      toneMotivational: 'Motivacional',
      themeDark: 'Escuro',
      themeLight: 'Claro',
      themeAuto: 'Automático',
      fontSmall: 'Pequeno',
      fontNormal: 'Normal',
      fontLarge: 'Grande',
      accentPurple: 'Roxo (padrão)',
      accentBlue: 'Azul',
      accentGreen: 'Verde',
      accentPink: 'Rosa',
      noPhoto: 'Não instalado',
      changeLanguage: 'Idioma da interface',
    },
    en: {
      // Perfil
      profile: 'Profile',
      yourData: 'Your data',
      name: 'Name',
      nameHint: 'How Luna should call you.',
      nickname: 'Nickname (optional)',
      nicknameHint: 'A little extra affection in responses. If empty, we use your name.',
      birthday: 'Birthday (optional)',
      birthdayHint: 'Pick the year directly from the list.',
      zodiac: 'Zodiac sign',
      zodiacHint: 'Choose or let Luna discover it from your birthday.',
      bio: 'About you',
      bioHint: 'Likes, moment in life, what makes you feel good...',
      useProfile: 'Use my profile in responses',
      useProfileHint: 'When on, Luna uses your name, sign, interests and goals in conversations.',
      saveProfile: 'Save profile',

      // Interesses
      interests: 'Interests',
      interestsHint: 'What you like. Luna uses it to suggest music, advice and personalized questions.',
      addInterest: 'Add',

      // Metas
      goals: 'Goals',
      goalsHint: 'Simple goals to track progress.',
      addGoal: 'Add goal',

      // Jornada
      journey: 'Your journey with Luna',
      about: 'About Luna 🌙',
      aboutText: 'Luna is your virtual assistant: a space to talk, organize your day and take care of yourself. She keeps everything on this device and works offline.',
      privacyNote: 'Luna does not replace professional help. In difficult moments, seek support from someone you trust or a health professional.',
      conversations: 'Conversation — advice, venting and daily company.',
      organization: 'Organization — notes, tasks and reminders.',
      wellBeing: 'Well-being — mood, song of the day and uplifting messages.',
      horoscope: 'Horoscope — light messages to reflect on.',
      privacy: 'Privacy — your data stays on your device; no conversations are sent.',
      stats: 'days with Luna',
      msgs: 'your messages',
      notes: 'notes',
      openTasks: 'open tasks',
      doneTasks: 'completed tasks',
      moods: 'mood records',
      reminders: 'active reminders',
      favorites: 'saved advice',
      goalsDone: 'completed goals',
      streak: 'consecutive days',

      // Configurações
      settings: 'Settings',
      settingsHint: 'Customize Luna your way.',
      yourName: 'Your name',
      yourNameHint: 'Luna will use your name in conversations.',
      tone: 'Assistant tone',
      toneHint: 'Defines the style of Luna\'s responses.',
      appearance: 'Appearance',
      appearanceHint: 'Choose between dark or light theme.',
      fontSize: 'Text size',
      fontSizeHint: 'Adjust font size for better readability.',
      accentColor: 'Accent color',
      accentColorHint: 'Personalize Luna\'s main color.',
      tts: 'Luna\'s voice (speak responses)',
      ttsHint: 'When on, Luna reads responses out loud (when supported by the device).',
      listenOnly: 'Listen only',
      listenOnlyHint: 'Luna welcomes you without giving automatic advice, just listens and accompanies.',
      browserNotif: 'Browser notifications',
      browserNotifHint: 'Allows reminder alerts when the browser allows (in addition to in-app alerts).',
      language: 'Language',
      languageHint: 'Choose Luna\'s interface language.',
      addReminder: '+ Reminder',
      reminders: 'Reminders',
      remindersHint: 'Create several reminders and enable/disable individually. Alerts appear when the app is open (or via browser notification, if allowed).',
      pushNotif: 'Push notifications (phone)',
      pushNotifHint: 'Receive reminders even with the app closed. On Android, use Chrome and install Luna on the home screen for push to work.',
      checkPushSupport: 'Checking push support...',
      pushEnabled: 'Push enabled',
      pushDisabled: 'Push disabled',
      enablePush: 'Enable push',
      disablePush: 'Disable push',
      backup: 'Backup',
      backupHint: 'Export or import your data. Everything is saved on this device.',
      exportBackup: 'Export backup',
      importBackup: 'Import backup',
      resetData: 'Reset data',
      resetDataHint: 'Erase everything and start over.',
      diagnose: 'Diagnostic',
      diagnoseHint: 'Check version, installation and local data.',
      update: 'Update',
      checkUpdate: 'Check for updates',
      noUpdate: 'You are already on the latest version.',
      updateAvailable: 'New version available.',
      shareProfile: 'Share profile',
      copyText: 'Copy text',
      removePhoto: 'Remove photo',
      changePhoto: 'Change photo',

      // Navegação
      today: 'Today',
      chat: 'Chat',
      music: 'Music',
      horoscopeMenu: 'Horoscope',
      notesMenu: 'Notes',
      tasksMenu: 'Tasks',
      remindersMenu: 'Reminders',
      settingsMenu: 'Settings',

      // Toast / mensagens
      profileSaved: 'Profile saved.',
      dataExported: 'Backup exported.',
      dataImported: 'Backup imported.',
      dataReset: 'Data reset.',
      updateChecked: 'You are already on the latest version.',
      noConnection: 'No connection.',
      copied: 'Copied!',

      // Ajuda
      helpTitle: 'Here is what I can do:',
      helpAdvice: 'Advice: "give me advice about love" (or another theme)',
      helpHoroscope: 'Horoscope: "horoscope for Aries" / "my horoscope"',
      helpMusic: 'Music: "suggest an uplifting song" / "song of the day"',
      helpNote: 'Note: "note buy milk #home"',
      helpTask: 'Task: "task pay bill tomorrow high priority"',
      helpReminder: 'Reminder: "remind me tomorrow at 8am to drink water"',
      helpToday: 'Check-in and habits: use the Today screen to log mood, energy, sleep and streaks',
      helpSearch: 'Global search: click the magnifying glass or type "/search"',
      helpShortcuts: 'Shortcuts: type "/" in chat to see quick commands',
      helpTags: 'Tags: "my tags" / "create tag work" / "delete tag work"',
      helpBackup: 'Backup: "export backup" / "my backups"',
      helpClear: 'Conversation: "clear conversation"',
      helpSaveAdvice: 'Save advice: "save this advice"',
      helpName: 'Your name/tone: "my name is Ana" / "direct tone"',
      helpBreath: 'Breathing: "do a breathing exercise"',
      helpListenOnly: 'Listen only: "/listen" activates the mode where Luna welcomes without giving automatic advice',
      helpAdviceOfTheDay: "Advice of the day: \"/advice of the day\" shows today's fixed advice",

      // Diagnóstico
      diagnosis: 'Diagnostic',
      diagnosisTitle: 'Version, installation and local data',
      interfaceVersion: 'Interface version',
      apkVersion: 'APK',
      installation: 'Installation',
      internet: 'Internet',
      serviceWorker: 'Service Worker',
      notifications: 'Notifications',
      nativeAlarms: 'Native alarms',
      push: 'Push',
      localData: 'Local data',
      timer: 'Timer',
      lastExport: 'Last export',
      copyDiagnostics: 'Copy diagnostic',
      clearCache: 'Clear cache',
      reloadApp: 'Reload app',

      // Tom
      toneFriendly: 'Friendly and welcoming',
      toneDirect: 'Direct and objective',
      toneMotivational: 'Motivational',
      themeDark: 'Dark',
      themeLight: 'Light',
      themeAuto: 'Automatic',
      fontSmall: 'Small',
      fontNormal: 'Normal',
      fontLarge: 'Large',
      accentPurple: 'Purple (default)',
      accentBlue: 'Blue',
      accentGreen: 'Green',
      accentPink: 'Pink',
      noPhoto: 'Not installed',
      changeLanguage: 'Interface language',
    },
    es: {
      // Perfil
      profile: 'Perfil',
      yourData: 'Tus datos',
      name: 'Nombre',
      nameHint: 'Cómo debe llamarte Luna.',
      nickname: 'Apodo (opcional)',
      nicknameHint: 'Un cariño extra en las respuestas. Si está vacío, usamos tu nombre.',
      birthday: 'Cumpleaños (opcional)',
      birthdayHint: 'Elige el año directamente de la lista.',
      zodiac: 'Signo zodiacal',
      zodiacHint: 'Elige o deja que Luna lo descubra por tu cumpleaños.',
      bio: 'Sobre ti',
      bioHint: 'Gustos, momento de vida, lo que te hace sentir bien...',
      useProfile: 'Usar mi perfil en las respuestas',
      useProfileHint: 'Cuando está activado, Luna usa tu nombre, signo, intereses y metas en las conversaciones.',
      saveProfile: 'Guardar perfil',

      // Interesses
      interests: 'Intereses',
      interestsHint: 'Lo que te gusta. Luna lo usa para sugerir música, consejos y preguntas personalizadas.',
      addInterest: 'Añadir',

      // Metas
      goals: 'Metas',
      goalsHint: 'Metas simples para seguir el progreso.',
      addGoal: 'Añadir meta',

      // Jornada
      journey: 'Tu viaje con Luna',
      about: 'Sobre Luna 🌙',
      aboutText: 'Luna es tu asistente virtual: un espacio para hablar, organizar el día y cuidar de ti. Ella guarda todo en este dispositivo y funciona sin conexión.',
      privacyNote: 'Luna no reemplaza la ayuda profesional. En momentos difíciles, busca el apoyo de alguien de confianza o un profesional de la salud.',
      conversations: 'Conversación — consejos, desahogos y compañía día a día.',
      organization: 'Organización — notas, tareas y recordatorios.',
      wellBeing: 'Bienestar — humor, canción del día y mensajes positivos.',
      horoscope: 'Horóscopo — mensajes ligeros para reflexionar.',
      privacy: 'Privacidad — tus datos permanecen en tu dispositivo; nada de conversaciones se envía.',
      stats: 'días con Luna',
      msgs: 'tus mensajes',
      notes: 'notas',
      openTasks: 'tareas abiertas',
      doneTasks: 'tareas completadas',
      moods: 'registros de ánimo',
      reminders: 'recordatorios activos',
      favorites: 'consejos guardados',
      goalsDone: 'metas completadas',
      streak: 'días seguidos',

      // Configurações
      settings: 'Configuración',
      settingsHint: 'Personaliza Luna a tu manera.',
      yourName: 'Tu nombre',
      yourNameHint: 'Luna usará tu nombre en las conversaciones.',
      tone: 'Tono de la asistente',
      toneHint: 'Define el estilo de las respuestas de Luna.',
      appearance: 'Apariencia',
      appearanceHint: 'Elige entre tema oscuro o claro.',
      fontSize: 'Tamaño del texto',
      fontSizeHint: 'Ajusta el tamaño de fuente para mejor legibilidad.',
      accentColor: 'Color de acento',
      accentColorHint: 'Personaliza el color principal de Luna.',
      tts: 'Voz de Luna (leer respuestas)',
      ttsHint: 'Cuando está activado, Luna lee las respuestas en voz alta (cuando lo soporta el dispositivo).',
      listenOnly: 'Solo escuchar',
      listenOnlyHint: 'Luna te acoge sin dar consejos automáticos, solo escucha y acompaña.',
      browserNotif: 'Notificaciones del navegador',
      browserNotifHint: 'Permite avisos de recordatorio cuando el navegador lo permita (además del aviso en la app).',
      language: 'Idioma',
      languageHint: 'Elige el idioma de la interfaz de Luna.',
      addReminder: '+ Recordatorio',
      reminders: 'Recordatorios',
      remindersHint: 'Crea varios recordatorios y actívalos/desactívalos individualmente. Las alertas aparecen cuando la app está abierta (o mediante notificación del navegador, si está permitida).',
      pushNotif: 'Notificaciones push (teléfono)',
      pushNotifHint: 'Recibe los recordatorios incluso con la app cerrada. En Android, usa Chrome e instala Luna en la pantalla de inicio para que push funcione.',
      checkPushSupport: 'Verificando soporte de push...',
      pushEnabled: 'Push activado',
      pushDisabled: 'Push desactivado',
      enablePush: 'Activar push',
      disablePush: 'Desactivar push',
      backup: 'Copia de seguridad',
      backupHint: 'Exporta o importa tus datos. Todo está guardado en este dispositivo.',
      exportBackup: 'Exportar copia de seguridad',
      importBackup: 'Importar copia de seguridad',
      resetData: 'Restablecer datos',
      resetDataHint: 'Borra todo y empieza de cero.',
      diagnose: 'Diagnóstico',
      diagnoseHint: 'Verificar versión, instalación y datos locales.',
      update: 'Actualización',
      checkUpdate: 'Buscar actualización',
      noUpdate: 'Ya tienes la versión más reciente.',
      updateAvailable: 'Nueva versión disponible.',
      shareProfile: 'Compartir perfil',
      copyText: 'Copiar texto',
      removePhoto: 'Eliminar foto',
      changePhoto: 'Cambiar foto',

      // Navegação
      today: 'Hoy',
      chat: 'Chat',
      music: 'Música',
      horoscopeMenu: 'Horóscopo',
      notesMenu: 'Notas',
      tasksMenu: 'Tareas',
      remindersMenu: 'Recordatorios',
      settingsMenu: 'Configuración',

      // Toast / mensagens
      profileSaved: 'Perfil guardado.',
      dataExported: 'Copia de seguridad exportada.',
      dataImported: 'Copia de seguridad importada.',
      dataReset: 'Datos restablecidos.',
      updateChecked: 'Ya tienes la versión más reciente.',
      noConnection: 'Sin conexión.',
      copied: '¡Copiado!',

      // Ajuda
      helpTitle: 'Aquí está lo que puedo hacer:',
      helpAdvice: 'Consejos: "dame un consejo sobre amor" (o otro tema)',
      helpHoroscope: 'Horóscopo: "horóscopo de Aries" / "mi horóscopo"',
      helpMusic: 'Música: "sugiere una canción optimista" / "canción del día"',
      helpJoke: 'Chiste: "cuéntame un chiste" / "/piada"',
      helpNote: 'Nota: "anotar comprar leche #casa"',
      helpTask: 'Tarea: "tarea pagar cuenta mañana prioridad alta"',
      helpReminder: 'Recordatorio: "recuerdame mañana a las 8am beber agua"',
      helpToday: 'Check-in y hábitos: usa la pantalla Hoy para registrar humor, energía, sueño y rachas',
      helpSearch: 'Búsqueda global: haz clic en la lupa o escribe "/buscar"',
      helpShortcuts: 'Atajos: escribe "/" en el chat para ver comandos rápidos',
      helpTags: 'Etiquetas: "mis etiquetas" / "crear etiqueta trabajo" / "eliminar etiqueta trabajo"',
      helpBackup: 'Respaldo: "exportar respaldo" / "mis respaldos"',
      helpClear: 'Conversación: "limpiar conversación"',
      helpSaveAdvice: 'Guardar consejo: "guardar este consejo"',
      helpName: 'Tu nombre/tono: "me llamo Ana" / "tono directo"',
      helpBreath: 'Respiración: "hacer ejercicio de respiración"',
      helpListenOnly: 'Solo escuchar: "/escuchar" activa el modo donde Luna acoge sin dar consejos automáticos',
      helpAdviceOfTheDay: "Consejo del día: \"/consejo del día\" muestra el consejo fijo de hoy",

      // Diagnóstico
      diagnosis: 'Diagnóstico',
      diagnosisTitle: 'Versión, instalación y datos locales',
      interfaceVersion: 'Versión de la interfaz',
      apkVersion: 'APK',
      installation: 'Instalación',
      internet: 'Internet',
      serviceWorker: 'Service Worker',
      notifications: 'Notificaciones',
      nativeAlarms: 'Alarmas nativas',
      push: 'Push',
      localData: 'Datos locales',
      timer: 'Temporizador',
      lastExport: 'Última exportación',
      copyDiagnostics: 'Copiar diagnóstico',
      clearCache: 'Limpiar caché',
      reloadApp: 'Recargar app',

      // Tom
      toneFriendly: 'Amigable y acogedora',
      toneDirect: 'Directa y objetiva',
      toneMotivational: 'Motivacional',
      themeDark: 'Oscuro',
      themeLight: 'Claro',
      themeAuto: 'Automático',
      fontSmall: 'Pequeño',
      fontNormal: 'Normal',
      fontLarge: 'Grande',
      accentPurple: 'Morado (predeterminado)',
      accentBlue: 'Azul',
      accentGreen: 'Verde',
      accentPink: 'Rosa',
      noPhoto: 'No instalado',
      changeLanguage: 'Idioma de la interfaz',
    },
  };

  let currentLang = 'pt';

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    if (I18N[lang]) {
      currentLang = lang;
      state.settings.language = lang;
      saveState();
    }
  }

  function t(key) {
    const langStrings = I18N[currentLang] || I18N.pt;
    return langStrings[key] || key;
  }

  function tCategory(category) {
    const labels = CATEGORY_LABELS[currentLang] || CATEGORY_LABELS.pt;
    return labels[category] || category;
  }

  function tTip(category) {
    const tips = CATEGORY_TIPS[currentLang] || CATEGORY_TIPS.pt;
    return tips[category] || '';
  }

  function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.placeholder = t(key);
    });
    document.querySelectorAll('[data-i18n-label]').forEach(el => {
      const key = el.getAttribute('data-i18n-label');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.title = t(key);
    });
    document.querySelectorAll('[data-i18n-hint]').forEach(el => {
      const key = el.getAttribute('data-i18n-hint');
      if (key) el.textContent = t(key);
    });
  }

  // ---------- Storage ----------
  const STORAGE_KEY = 'luna_assistente_v1';

  const defaultState = () => ({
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
    timer: { endsAt: 0, label: '', notified: false },
    conquistas: []
  });

  let state = loadState();

  // Inicializa o idioma com o salvo ou padrão 'pt'
  currentLang = state.settings.language || 'pt';

  function loadState() {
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
      if (!merged.timer || typeof merged.timer !== 'object' || Array.isArray(merged.timer)) merged.timer = { endsAt: 0, label: '' };
      merged.timer.endsAt = Number(merged.timer.endsAt) || 0;
      merged.timer.label = String(merged.timer.label || '').slice(0, 40);
      merged.timer.notified = !!merged.timer.notified;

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

  function extractTags(text) {
    const tags = [];
    const re = /#([\p{L}\p{N}_-]{2,20})/gu;
    let m;
    while ((m = re.exec(String(text || '')))) tags.push(m[1].toLowerCase());
    return Array.from(new Set(tags)).slice(0, 8);
  }

  function normalizeTagsInput(raw) {
    return Array.from(new Set(String(raw || '')
      .split(',')
      .map(t => t.trim().replace(/^#/, '').toLowerCase())
      .filter(t => t.length >= 2 && t.length <= 20)
    )).slice(0, 8);
  }

  function priorityWeight(p) { return ({ alta: 3, media: 2, baixa: 1 }[p] || 2); }
  function priorityLabel(p) { return ({ alta: 'Alta', media: 'Média', baixa: 'Baixa' }[p] || 'Média'); }

  // ---------- Perfil: interesses e metas ----------
  function sanitizeInterests(list) {
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(
      list.map(i => String(i || '').trim().toLowerCase()).filter(i => i.length >= 2 && i.length <= 24)
    )).slice(0, 12);
  }

  function sanitizeGoals(list) {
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

  function sanitizeCheckins(list) {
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

  function sanitizeHabits(list) {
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
  function stripDateWords(text) {
    return String(text || '')
      .replace(/(^|[^\p{L}])(amanh[ãa]|hoje)(?=$|[^\p{L}])/giu, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function formatDateShort(isoDate) {
    if (!isoDate) return '';
    const d = new Date(isoDate + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
  }
  function isValidDateStr(value) {
    const v = String(value || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const d = new Date(v + 'T00:00:00');
    return !Number.isNaN(d.getTime()) && dayKey(d) === v;
  }
  function normalizeTimeStr(value) {
    const m = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return '';
    const hh = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    if (hh > 23 || mm > 59) return '';
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  function isOverdue(due, done) {
    if (!due || done) return false;
    return due < dayKey(new Date());
  }
  function isDueSoon(due, done) {
    if (!due || done) return false;
    const today = dayKey(new Date());
    const d = new Date(); d.setDate(d.getDate()+2);
    const soon = dayKey(d);
    return due >= today && due <= soon;
  }
  function parseDateFromText(n) {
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
  function parseTimeFromText(n) {
    const m = n.match(/(?:as|às)?\s*(\d{1,2})(?::|h)(\d{2})|\b(\d{1,2})\s*h\b/);
    if (!m) return '';
    const hh = String(Math.min(23, parseInt(m[1] || m[3],10))).padStart(2,'0');
    const mm = String(Math.min(59, parseInt(m[2] || '0',10))).padStart(2,'0');
    return `${hh}:${mm}`;
  }

  const REPEAT_TYPES = ['none', 'daily', 'weekdays', 'weekly', 'monthly'];
  const WEEKDAY_NAMES = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

  function sanitizeRepeatType(value) {
    const v = String(value || 'none').toLowerCase();
    return REPEAT_TYPES.includes(v) ? v : 'none';
  }

  function repeatLabel(task) {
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

  function repeatTypeFromPrompt(value) {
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

  function repeatPromptLabel(type) {
    return ({ none: 'Não repetir', daily: 'Todo dia', weekdays: 'Dias úteis', weekly: 'Toda semana', monthly: 'Todo mês' }[sanitizeRepeatType(type)] || 'Não repetir');
  }

  function parseRepeatFromText(n) {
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

  function stripRepeatWords(text) {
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

  function nextRecurringDate(task, fromDate) {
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

  const AUTO_BACKUP_LIMIT = 5;
  const AUTO_BACKUP_MIN_MS = 5 * 60 * 1000;
  const AUTO_BACKUP_MAX_MESSAGES = 120;

  function saveState(opts = {}) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      syncNativeReminders();
      if (!opts.skipAutoBackup) maybeCreateAutoBackup();
      verificarConquistas();
      return true;
    } catch (e) {
      try {
        showToast('Não foi possível salvar: armazenamento do aparelho cheio.');
      } catch (_) { /* interface ainda não inicializada */ }
      return false;
    }
  }

  function getStateSnapshot() {
    const snapshot = JSON.parse(JSON.stringify(state));
    // keep backups small: don't duplicate the entire chat history
    if (Array.isArray(snapshot.messages) && snapshot.messages.length > AUTO_BACKUP_MAX_MESSAGES) {
      snapshot.messages = snapshot.messages.slice(0, AUTO_BACKUP_MAX_MESSAGES);
    }
    return snapshot;
  }

  function maybeCreateAutoBackup(force = false) {
    try {
      if (!state.settings.autoBackupEnabled && !force) return;
      const now = Date.now();
      const last = Date.parse(state.settings.lastAutoBackupAt || '') || 0;
      if (!force && (now - last) < AUTO_BACKUP_MIN_MS) return;

      // avoid storing backups inside backups
      const snapshotState = getStateSnapshot();
      snapshotState.autoBackups = [];
      const entry = {
        id: uid(),
        time: new Date().toISOString(),
        label: force ? 'Manual' : 'Automático',
        size: JSON.stringify(snapshotState).length,
        state: snapshotState
      };
      state.autoBackups = Array.isArray(state.autoBackups) ? state.autoBackups : [];
      state.autoBackups.unshift(entry);
      state.autoBackups = state.autoBackups.slice(0, AUTO_BACKUP_LIMIT);
      state.settings.lastAutoBackupAt = entry.time;

      // persist, dropping the oldest backup if storage is full
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (quota) {
        state.autoBackups.pop();
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) { /* ignore */ }
      }
      if (typeof renderAutoBackups === 'function') renderAutoBackups();
    } catch (e) { /* ignore */ }
  }

  function createManualSnapshot() {
    maybeCreateAutoBackup(true);
    // ensure persisted even if throttled logic changes
    state.settings.lastAutoBackupAt = new Date().toISOString();
    saveState({ skipAutoBackup: true });
    renderAutoBackups();
    showToast('Backup automático local criado.');
  }

  function restoreAutoBackup(id) {
    const entry = (state.autoBackups || []).find(b => b.id === id);
    if (!entry || !entry.state) { showToast('Backup não encontrado.'); return; }
    if (!confirm('Restaurar este ponto de backup? Os dados atuais serão substituídos.')) return;
    const keepBackups = (state.autoBackups || []).slice(0, AUTO_BACKUP_LIMIT);
    const base = defaultState();
    const parsed = entry.state;
    state = {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      moods: Array.isArray(parsed.moods) ? parsed.moods : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      customTags: Array.isArray(parsed.customTags) ? parsed.customTags : [],
      autoBackups: keepBackups
    };
    saveState({ skipAutoBackup: true });
    syncRemindersToServer();
    applyTheme(); applyFontSize(); applyAccent();
    loadSettingsForm(); setGreeting(); renderMessages(); renderNotes(); renderTasks(); renderToday();
    renderMoodHistory(); renderFavorites(); renderDailyAdvice(); renderHoroscope(state.settings.zodiac);
    renderCustomTags(); renderAutoBackups();
    conversationMemory = { topic: '', intent: '', lastUserText: '', lastReply: '' };
    initTimer();
    showToast('Backup restaurado.');
  }

  function deleteAutoBackup(id) {
    const entry = (state.autoBackups || []).find(b => b.id === id);
    if (!entry) return;
    if (!confirm('Excluir este ponto de backup?')) return;
    state.autoBackups = state.autoBackups.filter(b => b.id !== id);
    saveState({ skipAutoBackup: true });
    renderAutoBackups();
    showToast('Backup removido.');
  }

  // Reminds the user to export a backup from time to time
  function checkBackupReminder() {
    try {
      if (!state.settings.backupReminderEnabled) return;
      const days = parseInt(state.settings.backupReminderIntervalDays, 10) || 7;
      const now = Date.now();
      const lastExport = Date.parse(state.settings.lastExportAt || '') || 0;
      const lastNag = Date.parse(state.settings.lastExportReminderAt || '') || 0;
      const dueAt = lastExport + days * 24 * 60 * 60 * 1000;
      if (now < dueAt) return;
      // don't nag more than once per day
      if (now - lastNag < 24 * 60 * 60 * 1000) return;

      state.settings.lastExportReminderAt = new Date().toISOString();
      saveState({ skipAutoBackup: true });
      const msg = 'Faz tempo desde o seu último backup exportado. Vale exportar uma cópia dos seus dados 💾';
      showToast(msg);
      if (state.settings.notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
        try { new Notification('Luna', { body: msg, icon: 'icon-192.png' }); } catch (e) {}
      }
    } catch (e) { /* ignore */ }
  }

  function resetState() {
    state = defaultState();
    saveState();
  }

  // ---------- Data: Advice bank ----------
  const ADVICE = {
    pt: {
      motivacao: [
        "Comece pequeno, mas comece. O progresso de hoje, por menor que pareça, constrói a confiança de amanhã.",
        "Você não precisa fazer tudo de uma vez. Escolha uma coisa importante e dê o primeiro passo agora.",
        "Disciplina é cuidar do seu futuro mesmo nos dias em que a motivação falta.",
        "Quando bater a dúvida, lembre-se de quantas vezes você já superou momentos difíceis antes.",
        "Não espere se sentir pronto para agir. A ação é o que cria a prontidão.",
        "Errar faz parte do caminho. O importante é aprender rápido e continuar andando.",
        "Compare-se com quem você era ontem, não com o destaque dos outros.",
        "Um dia ruim não cancela o seu esforço. Descanse, ajuste a rota e siga.",
        "Defina uma micro-tarefa de 5 minutos para começar agora: beber água, abrir o documento, colocar a roupa de academia.",
        "Se estiver travado, mude de lugar por 10 minutos. Uma nova posição física pode destravar sua mente.",
        "Não espere a inspiração chegar. Sentar e começar é o que chama a inspiração.",
        "Marque no calendário um horário fixo para a tarefa mais importante. Compromisso consigo mesmo conta.",
        "Quando parecer impossível, divida em partes tão pequenas que dar errado fica difícil."
      ],
      ansiedade: [
        "Respire devagar: inspire por 4 segundos, segure por 4 e solte por 6. Repita algumas vezes para acalmar o corpo.",
        "Quando a mente correr para o futuro, traga o foco para o que você pode fazer nos próximos 10 minutos.",
        "Nem todo pensamento é um fato. Pergunte a si mesmo: qual é a evidência real disso?",
        "Diminua o tamanho do problema: o que é urgente agora e o que pode esperar?",
        "Falar sobre o que sente com alguém de confiança pode aliviar mais do que guardar tudo.",
        "Se estiver sobrecarregado, faça uma pausa curta. Água, alongamento e um respiro já ajudam.",
        "Você não precisa controlar tudo. Concentre sua energia no que está ao seu alcance.",
        "Seja gentil com você. Ansiedade não é fraqueza; é um sinal de que você precisa de cuidado.",
        "Nomeie o que sente: 'estou ansioso porque...'. Dar nome ao sentimento reduz o poder dele.",
        "Liste 5 coisas que você vê, 4 que ouve, 3 que toca, 2 que cheira e 1 que prova. Isso te traz de volta ao presente.",
        "Não precisa resolver tudo hoje. Só precisa passar pelos próximos 30 minutos.",
        "Reduza o consumo de notícias e redes sociais por hoje. El costumam amplificar a preocupação."
      ],
      relacionamentos: [
        "Comunicação clara evita muitos mal-entendidos. Diga o que você sente com calma e respeito.",
        "Ouvir de verdade é tão importante quanto falar. Tente entender antes de responder.",
        "Limites saudáveis não afastam quem gosta de você; eles tornam a relação mais leve.",
        "Você não precisa ganhar todas as discussões. Às vezes, preservar a paz vale mais.",
        "Peça desculpas quando errar. Um pedido sincero fortalece a confiança.",
        "Valorize quem demonstra cuidado com atitudes, não só com palavras.",
        "Nem toda relação precisa ser mantida. Se faz mal constantemente, é ok se afastar.",
        "Elogie e agradeça mais. Pequenos gestos de carinho mantêm boas conexões vivas.",
        "Se alguém te machuca repetidamente, perdoar não significa aceitar de volta. Proteja seu espaço.",
        "Não espere que o outro adivinhe o que você precisa. Diga com palavras.",
        "Se estiver com raiva, espere 10 minutos antes de responder. Fale depois, não no impulso.",
        "Relações boas não exigem que você se anule para caber nelas."
      ],
    estudos: [
      "Estude em blocos curtos e focados (25 a 40 minutos) e faça pausas. Seu cérebro aprende melhor assim.",
      "Em vez de só reler, tente explicar o conteúdo com suas próprias palavras.",
      "Comece pelo assunto que mais cai ou pelo que você tem mais dificuldade, quando sua energia estiver alta.",
      "Organize um plano simples: o que estudar, por quanto tempo e qual meta cumprir hoje.",
      "Faça exercícios práticos. Errar nos treinos é o que prepara você para acertar na prova.",
      "Um lugar organizado e com menos distrações faz diferença real no rendimento.",
      "Dormir bem é parte do estudo. O descanso ajuda a fixar o que você aprendeu.",
      "Constância vale mais que maratona. Um pouco todo dia supera muito de vez em quando.",
        "Se não conseguiu estudar hoje, não abandone tudo. Volte amanhã com 15 minutos.",
        "Apague as notificações do celular enquanto estuda. Cada aviso custa tempo de foco."
    ],
    trabalho: [
      "Defina a tarefa mais importante do dia e faça ela primeiro. Isso dá direção e alívio.",
      "Se algo leva menos de 2 minutos, resolva na hora para evitar acúmulo.",
      "Pedir ajuda não é sinal de incapacidade; é sinal de maturidade e colaboração.",
      "Aprenda a dizer 'não' ou negociar prazos quando estiver no limite. Sustentabilidade também é produtividade.",
      "Documente o que você faz. Isso evita retrabalho e mostra seu progresso.",
      "Erros acontecem. Foque em entender a causa e melhorar o processo, não em se culpar.",
      "Faça pausas curtas ao longo do dia. Mente descansada trabalha melhor.",
      "Invista em aprender um pouco sempre. Pequenas melhorias de habilidade abrem grandes portas.",
        "No trabalho, foque em uma tarefa de cada vez. Multitarefa reduz a qualidade e aumenta o estresse.",
        "Se estiver sem energia para algo grande, faça apenas a parte mínima. Algo é melhor que nada."
    ],
    vida: [
      "Nem tudo precisa ser resolvido hoje. Algumas respostas chegam com o tempo e com calma.",
      "Cuide do básico: sono, água, comida e movimento. O simples sustenta o complexo.",
      "Agradeça por uma coisa boa do seu dia, mesmo que pequena. Isso muda o olhar.",
      "Você pode recomeçar quantas vezes precisar. Recomeçar também é coragem.",
      "Proteja seu tempo. Dizer sim para tudo pode significar dizer não para você.",
      "A vida não é uma corrida. Respeite seu ritmo e seu processo.",
      "Escolhas pequenas e consistentes moldam o seu futuro mais do que grandes decisões raras.",
      "Permita-se sentir. Emoções passam com mais facilidade quando são acolhidas, não ignoradas.",
        "Não espere o momento perfeito para começar algo. O momento perfeito é agora, mesmo que imperfeito.",
        "Cuidar de você não é egoísmo. É manutenção necessária para seguir em frente."
    ],
    autoestima: [
      "Fale com você mesmo com o mesmo respeito que usaria com alguém que você ama.",
      "Seu valor não depende de produtividade. Você merece cuidado até nos dias improdutivos.",
      "Celebre suas conquistas, inclusive as pequenas. Elas contam.",
      "Não se compare com o palco dos outros; você só vê os bastidores da sua vida.",
      "Você tem qualidades reais. Tente listar três coisas que você faz bem.",
      "Errar não te torna um erro. É só uma parte do aprendizado.",
      "Cuidar da aparência, do espaço e da saúde também é uma forma de carinho próprio.",
      "Você não precisa ser perfeito para ser digno de respeito e amor.",
        "Dizer 'não' para os outros às vezes é dizer 'sim' para si mesmo.",
        "Suas qualidades existem mesmo quando ninguém as reconhece."
    ],
    organizacao: [
      "Anote tudo que está na sua cabeça. Tirar da mente e colocar no papel já traz clareza.",
      "Planeje o dia com no máximo 3 prioridades. Menos lista, mais execução.",
      "Deixe pronto na noite anterior o que você vai precisar no dia seguinte.",
      "Divida tarefas grandes em passos pequenos e concretos. Fica mais fácil começar.",
      "Use um horário fixo para revisar suas tarefas e ajustar o plano.",
      "Organização não é rigidez. Um bom sistema é aquele que você consegue manter.",
      "Guarde cada coisa em um lugar definido. Isso economiza tempo e energia.",
      "Se estiver perdido, comece pelo básico: o que é mais importante e o que é mais urgente?",
        "Limpe uma gaveta ou uma mesa hoje. Um espaço externo organizado acalma a mente interna.",
        "Escreva suas tarefas em uma lista. Ver riscado dá satisfação e clareza."
    ],
    amor: [
      "Amor saudável começa com respeito. Observe como a pessoa te trata no dia a dia, não só nas palavras.",
      "Não tenha medo de demonstrar carinho, mas também não se esqueça de cuidar de você.",
      "Se existe dúvida constante, converse com sinceridade. O diálogo claro evita sofrimentos desnecessários.",
      "Você não precisa aceitar menos do que merece para não ficar sem companhia. Companhia boa soma, não diminui.",
      "O amor próprio é a base: quando você se valoriza, escolhe relações melhores.",
      "Ciúme em excesso desgasta. Confiança e combinados claros fortalecem a relação.",
      "Um término dói, mas também pode ser um recomeço. Dê tempo ao seu coração para curar.",
      "Gestos pequenos de cuidado mantêm o amor vivo: ouvir, apoiar e agradecer fazem diferença.",
      "Se alguém dizia te amar e deu um vácuo — sumiu, parou de responder, se afastou sem explicação — acredite no silêncio, não nas palavras antigas. Amor se mostra com presença, não com promessas do passado.",
      "Não corra atrás de quem some. Quem te ama de verdade não deixa você ficar no vácuo se perguntando o que fez de errado.",
      "Palavras de amor sem atitude são só palavras. Observe o que a pessoa faz, não só o que diz.",
      "Você merece alguém que escolha ficar, que responda, que esteja presente. Não aceite migalhas de atenção como se fosse amor.",
      "Um vácuo repentino dói, mas não é reflexo do seu valor. É uma escolha da outra pessoa, não um julgamento sobre você.",
        "No amor, actions falam mais alto que promessas. Observe o que a pessoa faz, não só o que diz.",
        "Relações saudáveis não exigem que você se anule para agradar o outro."
    ],
    familia: [
      "Família nem sempre concorda em tudo, mas respeito e escuta podem evitar feridas desnecessárias.",
      "Se algo te incomoda, tente falar com calma e no momento certo, focando no que você sente.",
      "Valorize os momentos simples juntos. Pequenas memórias constroem laços fortes.",
      "Colocar limites também é uma forma de cuidado, inclusive com quem amamos.",
      "Perdoar pode aliviar, mas não significa aceitar desrespeito. Proteja sua paz.",
      "Quando possível, demonstre carinho com atitudes: uma ligação, uma mensagem, um abraço.",
        "Conversar sobre o que incomoda evita ressentimentos acumulados.",
        "Você pode amar a família e ainda ter limites saudáveis com eles."
    ],
    saude: [
      "Cuide do básico todos os dias: água, sono e alimentação equilibrada fazem muita diferença.",
      "Movimente o corpo um pouco por dia. Caminhar já é um ótimo começo.",
      "Ouça os sinais do seu corpo. Descanso também é parte da saúde.",
      "Pequenos hábitos consistentes valem mais do que mudanças radicais que não duram.",
      "Sua saúde mental importa tanto quanto a física. Permita-se pedir ajuda quando precisar.",
      "Se algo persistir ou preocupar, procure um profissional de saúde. Cuidar cedo é melhor.",
        "Desligue as telas pelo menos 30 minutos antes de dormir. Ajuda na qualidade do sono.",
        "Beba água ao acordar. Seu corpo precisa de hidratação depois de horas de sono."
    ],
    financas: [
      "Anote seus gastos. Saber para onde o dinheiro vai é o primeiro passo para ter controle.",
      "Antes de comprar por impulso, espere um pouco e pergunte: eu realmente preciso disso agora?",
      "Se puder, guarde um pouco todo mês, mesmo que seja pouco. Constância faz diferença.",
      "Evite dívidas que não cabem no seu orçamento. Paz financeira vale mais que status.",
      "Defina uma meta simples: economizar para algo específico ajuda a manter o foco.",
      "Separe o que é necessidade do que é desejo. Isso ajuda a fazer escolhas melhores.",
        "Não espere sobrar dinheiro para economizar. Separe a poupança no início do mês.",
        "Antes de comprar por impulso, espere 48 horas. Muitas vezes o desejo passa."
    ]
  },
  en: {
    motivacao: [
      "Start small, but start. Today's progress, however small, builds tomorrow's confidence.",
      "You don't need to do everything at once. Choose one important thing and take the first step now.",
      "Discipline is taking care of your future even on days when motivation is lacking.",
      "When doubt hits, remember how many times you've already overcome difficult moments.",
      "Don't wait until you feel ready to act. Action is what creates readiness.",
      "Making mistakes is part of the path. The important thing is to learn quickly and keep moving forward.",
      "Compare yourself with who you were yesterday, not with others' highlights.",
      "A bad day doesn't cancel your effort. Rest, adjust course, and keep going.",
        "Set a micro-task of 5 minutes to start now: drink water, open the document, put on your workout clothes.",
        "If you're stuck, change location for 10 minutes. A new physical position can unlock your mind.",
        "Don't wait for inspiration to arrive. Sitting down and starting is what calls inspiration.",
        "Mark a fixed time on your calendar for your most important task. A commitment to yourself counts."
    ],
    ansiedade: [
      "Breathe slowly: inhale for 4 seconds, hold for 4 and exhale for 6. Repeat a few times to calm your body.",
      "When your mind races to the future, bring your focus to what you can do in the next 10 minutes.",
      "Not every thought is a fact. Ask yourself: what is the real evidence of this?",
      "Reduce the size of the problem: what is urgent now and what can wait?",
      "Talking about what you feel with someone you trust can relieve more than keeping it all in.",
      "If you're overwhelmed, take a short break. Water, stretching and a breath already help.",
      "You don't need to control everything. Concentrate your energy on what is within your reach.",
      "Be kind to yourself. Anxiety is not weakness; it's a sign that you need care."
    ],
    relacionamentos: [
      "Clear communication avoids many misunderstandings. Say what you feel with calm and respect.",
      "Truly listening is as important as speaking. Try to understand before responding.",
      "Healthy boundaries don't push away those who love you; they make the relationship lighter.",
      "You don't need to win every argument. Sometimes preserving peace is worth more.",
      "Apologize when you're wrong. A sincere apology strengthens trust.",
      "Value those who show care with actions, not just words.",
      "Not every relationship needs to be maintained. If it constantly hurts, it's ok to step away.",
      "Praise and thank more. Small gestures of affection keep good connections alive."
    ],
    estudos: [
      "Study in short, focused blocks (25 to 40 minutes) and take breaks. Your brain learns better this way.",
      "Instead of just rereading, try explaining the content in your own words.",
      "Start with the subject that matters most or the one you struggle with most, when your energy is high.",
      "Organize a simple plan: what to study, for how long and what goal to accomplish today.",
      "Do practical exercises. Making mistakes in practice is what prepares you to succeed on the test.",
      "An organized place with fewer distractions makes a real difference in performance.",
      "Sleeping well is part of studying. Rest helps fix what you learned.",
      "Consistency beats marathon. A little every day beats a lot once in a while."
    ],
    trabalho: [
      "Define the most important task of the day and do it first. This gives direction and relief.",
      "If something takes less than 2 minutes, do it now to avoid buildup.",
      "Asking for help is not a sign of incapacity; it's a sign of maturity and collaboration.",
      "Learn to say 'no' or negotiate deadlines when you're at your limit. Sustainability is also productivity.",
      "Document what you do. This avoids rework and shows your progress.",
      "Mistakes happen. Focus on understanding the cause and improving the process, not on blaming yourself.",
      "Take short breaks throughout the day. A rested mind works better.",
      "Invest in learning a little bit always. Small skill improvements open big doors."
    ],
    vida: [
      "Not everything needs to be resolved today. Some answers come with time and calm.",
      "Take care of the basics: sleep, water, food and movement. The simple sustains the complex.",
      "Be grateful for one good thing from your day, however small. This changes your perspective.",
      "You can start over as many times as you need. Starting over is also courage.",
      "Protect your time. Saying yes to everything can mean saying no to yourself.",
      "Life is not a race. Respect your rhythm and your process.",
      "Small, consistent choices shape your future more than rare big decisions.",
      "Allow yourself to feel. Emotions pass more easily when they are welcomed, not ignored."
    ],
    autoestima: [
      "Talk to yourself with the same respect you would use with someone you love.",
      "Your worth doesn't depend on productivity. You deserve care even on unproductive days.",
      "Celebrate your achievements, including the small ones. They count.",
      "Don't compare yourself to others' stage; you only see your own backstage.",
      "You have real qualities. Try listing three things you do well.",
      "Making a mistake doesn't make you a mistake. It's just part of learning.",
      "Taking care of your appearance, your space and your health is also a form of self-care.",
      "You don't need to be perfect to be worthy of respect and love."
    ],
    organizacao: [
      "Write down everything on your mind. Getting it out of your head and onto paper already brings clarity.",
      "Plan your day with at most 3 priorities. Less list, more execution.",
      "Prepare the night before what you'll need the next day.",
      "Divide big tasks into small and concrete steps. It's easier to start.",
      "Use a fixed time to review your tasks and adjust the plan.",
      "Organization isn't rigidity. A good system is one you can maintain.",
      "Put each thing in a defined place. This saves time and energy.",
      "If you're lost, start with the basics: what's most important and what's most urgent?"
    ],
    amor: [
      "Healthy love starts with respect. Observe how the person treats you day to day, not just in words.",
      "Don't be afraid to show affection, but don't forget to take care of yourself either.",
      "If there's constant doubt, talk with sincerity. Clear dialogue avoids unnecessary suffering.",
      "You don't need to accept less than you deserve just to not be alone. Good company adds, it doesn't subtract.",
      "Self-love is the foundation: when you value yourself, you choose better relationships.",
      "Excessive jealousy wears out. Trust and clear agreements strengthen the relationship.",
      "A breakup hurts, but it can also be a new beginning. Give your heart time to heal.",
      "Small gestures of care keep love alive: listening, supporting, thanking make a difference.",
      "If someone said they loved you and gave you a vacuum — disappeared, stopped replying, walked away without explanation — believe the silence, not the old words. Love shows with presence, not with promises from the past.",
      "Don't chase after those who disappear. Those who truly love you don't leave you in a vacuum wondering what you did wrong.",
      "Words of love without attitude are just words. Watch what the person does, not just what they say.",
      "You deserve someone who chooses to stay, who responds, who is present. Don't accept crumbs of attention as if it were love.",
      "A sudden vacuum hurts, but it's not a reflection of your worth. It's the other person's choice, not a judgment about you."
    ],
    familia: [
      "Family doesn't always agree on everything, but respect and listening can avoid unnecessary wounds.",
      "If something bothers you, try to speak calmly and at the right moment, focusing on what you feel.",
      "Value simple moments together. Small memories build strong bonds.",
      "Setting boundaries is also a form of care, including for those we love.",
      "Forgiving can relieve, but it doesn't mean accepting disrespect. Protect your peace.",
      "When possible, show affection with actions: a call, a message, a hug."
    ],
    saude: [
      "Take care of the basics every day: water, sleep and balanced food make a huge difference.",
      "Move your body a little every day. Walking is already a great start.",
      "Listen to your body's signals. Rest is also part of health.",
      "Small consistent habits are worth more than radical changes that don't last.",
      "Your mental health matters as much as your physical health. Allow yourself to seek help when you need it.",
      "If something persists or worries you, seek a health professional. Taking care early is better."
    ],
    financas: [
      "Write down your expenses. Knowing where your money goes is the first step to having control.",
      "Before buying on impulse, wait a bit and ask: do I really need this now?",
      "If you can, save a little every month, even if it's little. Consistency makes a difference.",
      "Avoid debts that don't fit your budget. Financial peace is worth more than status.",
      "Set a simple goal: saving for something specific helps you stay focused.",
      "Separate what's a need from what's a wish. This helps you make better choices."
    ]
  },
  es: {
    motivacao: [
      "Empieza pequeño, pero empieza. El progreso de hoy, por pequeño que sea, construye la confianza de mañana.",
      "No necesitas hacer todo de una vez. Elige una cosa importante y da el primer paso ahora.",
      "La disciplina es cuidar de tu futuro incluso en los días que te falta motivación.",
      "Cuando llegue la duda, recuerda cuántas veces ya has superado momentos difíciles antes.",
      "No esperes sentirte listo para actuar. La acción es lo que crea la disposición.",
      "Equivocarse es parte del camino. Lo importante es aprender rápido y seguir adelante.",
      "Compárate con quien eras ayer, no con los logros de los demás.",
      "Un mal día no cancela tu esfuerzo. Descansa, ajusta la ruta y sigue."
    ],
    ansiedade: [
      "Respira lento: inspira por 4 segundos, aguantá 4 y exhalá por 6. Repetí algunas veces para calmar el cuerpo.",
      "Cuando la mente corre al futuro, llevá el foco a lo que podés hacer en los próximos 10 minutos.",
      "No todo pensamiento es un hecho. Preguntate: ¿cuál es la evidencia real de esto?",
      "Reducí el tamaño del problema: ¿qué es urgente ahora y qué puede esperar?",
      "Hablar sobre lo que sentís con alguien de confianza puede aliviar más que guardarlo todo.",
      "Si estás sobrecargado, hacé una pausa corta. Agua, estiramiento y una respiración ya ayudan.",
      "No necesitás controlar todo. Concentrá tu energía en lo que está a tu alcance.",
      "Sé gentil con vos. La ansiedad no es debilidad; es una señal de que necesitás cuidado."
    ],
    relacionamentos: [
      "Comunicación clara evita muchos malentendidos. Decí lo que sentís con calma y respeto.",
      "Escuchar de verdad es tan importante como hablar. Tratá de entender antes de responder.",
      "Los límites saludables no alejan a quien te quiere; hacen la relación más liviana.",
      "No necesitás ganar todas las discusiones. A veces, preservar la paz vale más.",
      "Pedí disculpas cuando te equivocás. Una disculpa sincera fortalece la confianza.",
      "Valorá a quien demuestra cuidado con acciones, no solo con palabras.",
      "No toda relación necesita ser mantenida. Si hace mal constantemente, está bien alejarse.",
      "Elogié y agradecé más. Pequeños gestos de cariño mantienen vivas las buenas conexiones."
    ],
    estudos: [
      "Estudá en bloques cortos y enfocados (25 a 40 minutos) y hacé pausas. Tu cerebro aprende mejor así.",
      "En vez de solo releer, tratá de explicar el contenido con tus propias palabras.",
      "Empezá por lo que más cae o por lo que más te cuesta, cuando tu energía esté alta.",
      "Organizá un plan simple: qué estudiar, por cuánto tiempo y qué meta cumplir hoy.",
      "Hacé ejercicios prácticos. Equivocarse en la práctica es lo que te prepara para acertar en el examen.",
      "Un lugar organizado y con menos distracciones hace una diferencia real en el rendimiento.",
      "Dormir bien es parte del estudio. El descanso ayuda a fijar lo que aprendiste.",
      "La constancia vale más que la maratón. Un poco todos los días supera mucho de vez en cuando."
    ],
    trabalho: [
      "Definí la tarea más importante del día y hacéla primero. Eso da dirección y alivio.",
      "Si algo lleva menos de 2 minutos, hacelo ahora para evitar acumulación.",
      "Pedir ayuda no es señal de incapacidad; es señal de madurez y colaboración.",
      "Aprendé a decir 'no' o negociar plazos cuando estés al límite. La sostenibilidad también es productividad.",
      "Documentá lo que hacés. Eso evita retrabajo y muestra tu progreso.",
      "Los errores pasan. Enfocate en entender la causa y mejorar el proceso, no en culparte.",
      "Hacé pausas cortas durante el día. Una mente descansada trabaja mejor.",
      "Invertí en aprender un poco siempre. Pequeñas mejoras de habilidad abren grandes puertas."
    ],
    vida: [
      "No todo necesita resolverse hoy. Algunas respuestas llegan con el tiempo y la calma.",
      "Cuidá lo básico: sueño, agua, comida y movimiento. Lo simple sostiene lo complejo.",
      "Agradecé por una cosa buena de tu día, por pequeña que sea. Eso cambia la mirada.",
      "Podés empezar de nuevo cuántas veces necesites. Empezar de nuevo también es coraje.",
      "Protegé tu tiempo. Decir que sí a todo puede significar decir que no a vos.",
      "La vida no es una carrera. Respetá tu ritmo y tu proceso.",
      "Elecciones pequeñas y consistentes moldean tu futuro más que grandes decisiones raras.",
      "Permitite sentir. Las emociones pasan con más facilidad cuando se las acoge, no se las ignora."
    ],
    autoestima: [
      "Hablate a vos mismo con el mismo respeto que usarías con alguien que amás.",
      "Tu valor no depende de la productividad. Te merecé cuidado incluso en los días improductivos.",
      "Celebrá tus logros, incluidos los pequeños. Cuentan.",
      "No te compares con el escenario de los demás; solo ves los bastidores de tu vida.",
      "Tenés cualidades reales. Tratá de listar tres cosas que hacés bien.",
      "Equivocarse no te convierte en un error. Es solo una parte del aprendizaje.",
      "Cuidar la apariencia, el espacio y la salud también es una forma de cariño propio.",
      "No necesitás ser perfecto para ser merecedor de respeto y amor."
    ],
    organizacao: [
      "Anotá todo lo que tenés en la cabeza. Sacarlo de la mente y ponerlo en el papel ya trae claridad.",
      "Planificá el día con máximo 3 prioridades. Menos lista, más ejecución.",
      "Dejá listo la noche anterior lo que vas a necesitar al día siguiente.",
      "Dividí las tareas grandes en pasos pequeños y concretos. Es más fácil empezar.",
      "Usá un horario fijo para revisar tus tareas y ajustar el plan.",
      "Organización no es rigidez. Un buen sistema es aquel que podés mantener.",
      "Guardá cada cosa en un lugar definido. Eso ahorra tiempo y energía.",
      "Si estás perdido, empezá por lo básico: qué es más importante y qué es más urgente."
    ],
    amor: [
      "Amor saludable comienza con respeto. Observá cómo la persona te trata día a día, no solo en palabras.",
      "No tengas miedo de demostrar cariño, pero no te olvides de cuidarte a vos también.",
      "Si hay dudas constantes, hablá con sinceridad. El diálogo claro evita sufrimientos innecesarios.",
      "No necesitás aceptar menos de lo que merecés solo para no quedar sola/o. La buena compañía suma, no resta.",
      "El amor propio es la base: cuando te valorás, elegís mejores relaciones.",
      "Los celos en exceso desgastan. La confianza y los acuerdos claros fortalecen la relación.",
      "Una ruptura duele, pero también puede ser un nuevo comienzo. Dale tiempo a tu corazón para sanar.",
      "Gestos pequeños de cuidado mantienen el amor vivo: escuchar, apoyar y agradecer marcan diferencia.",
      "Si alguien decía amarte y dio un vacío — desapareció, dejó de responder, se alejó sin explicación — creé en el silencio, no en las palabras antiguas. El amor se muestra con presencia, no con promesas del pasado.",
      "No corras atrás de quien desaparece. Quien te ama de verdad no te deja en un vacío preguntándote qué hiciste mal.",
      "Palabras de amor sin actitud son solo palabras. Mirá lo que hace la persona, no solo lo que dice.",
      "Merecés a alguien que elija quedarse, que responda, que esté presente. No aceptes migajas de atención como si fuera amor.",
      "Un vacío repentino duele, pero no es reflejo de tu valor. Es una elección de la otra persona, no un juicio sobre vos."
    ],
    familia: [
      "La familia no siempre concuerda en todo, pero el respeto y la escucha pueden evitar heridas innecesarias.",
      "Si algo te molesta, tratá de hablar con calma y en el momento justo, enfocándote en lo que sentís.",
      "Valorá los momentos simples juntos. Pequeños recuerdos construyen lazos fuertes.",
      "Poner límites también es una forma de cuidado, incluso con quienes amamos.",
      "Perdoar puede aliviar, pero no significa aceptar falta de respeto. Protegé tu paz.",
      "Cuando sea posible, demostrá cariño con acciones: un llamado, un mensaje, un abrazo."
    ],
    saude: [
      "Cuidá lo básico todos los días: agua, sueño y alimentación equilibrada hacen mucha diferencia.",
      "Moviluzá el cuerpo un poco por día. Caminar ya es un gran comienzo.",
      "Escuchá las señales de tu cuerpo. El descanso también es parte de la salud.",
      "Pequeños hábitos consistentes valen más que cambios radicales que no duran.",
      "Tu salud mental importa tanto como la física. Permitite pedir ayuda cuando la necesites.",
      "Si algo persiste o te preocupa, busque un profesional de la salud. Cuidarse temprano es mejor."
    ],
    financas: [
      "Anotá tus gastos. Saber adónde va tu dinero es el primer paso para tener control.",
      "Antes de comprar por impulso, esperá un poco y preguntate: ¿realmente necesitás esto ahora?",
      "Si podés, guardá un poco cada mes, aunque sea poco. La constancia hace la diferencia.",
      "Evité deudas que no se ajusten a tu presupuesto. La paz financiera vale más que el estatus.",
      "Definí una meta simple: ahorrar para algo específico ayuda a mantener el foco.",
      "Separá lo que es una necesidad de lo que es un deseo. Eso te ayuda a tomar mejores decisiones."
    ]
  }
};

// ---------- Data: Piadas ----------
const PIADAS = {
  pt: [
    "Por que o tomate parou no sinal vermelho? Porque ele viu o ketchup passando!",
    "O que é um pássaro que não sabe voar? Um passeio.",
    "Por que a matemática está triste? Porque tem muitos problemas.",
    "O que o zero disse para o oito? 'Cinto bonito, hein!'",
    "Qual é o avião mais velho do mundo? Ptolomeu.",
    "O que é um cego no escuro? Um cego que não vê nada mesmo.",
    "Por que os peixes não usam computador? Porque eles têm medo da rede.",
    "Qual é o fim de um circo? Um palhaço no escuro.",
    "O que é uma formiga andando de aviãozinho? Uma formiga voando.",
    "Por que o pato usa óculos? Porque ele quer ver melhor."
  ],
  en: [
    "Why did the tomato turn red? Because it saw the salad dressing!",
    "What do you call a bear with no teeth? A gummy bear.",
    "Why don't scientists trust atoms? Because they make up everything.",
    "What do you call a fake noodle? An impasta.",
    "Why did the scarecrow win an award? He was outstanding in his field.",
    "What do you call cheese that isn't yours? Nacho cheese.",
    "Why can't you give Elsa a balloon? Because she will let it go.",
    "What do you call a sleeping dinosaur? A dino-snore.",
    "Why was the math book sad? It had too many problems.",
    "What do you call a fish wearing a bowtie? Sofishticated."
  ],
  es: [
    "¿Qué le dice un tomate a otro? ¡Nos estamos ketchup-ando!",
    "¿Qué hace una abeja en el gimnasio? ¡Zumba!",
    "¿Cuál es el animal más antiguo del mundo? La cebra, porque es en blanco y negro.",
    "¿Qué le dice una impresora a otra hoja de papel? '¿Qué hoja estás haciendo?'",
    "¿Por qué los pájaros no usan Facebook? Porque ya tienen Twitter.",
    "¿Qué hace un gusano en el circo? Un gusano de circo.",
    "¿Cuál es el colmo de un electricista? Que no tenga pareja.",
    "¿Qué le dice un pez a otro pez? 'Nada'",
    "¿Por qué los pájaros no usan facebook? Porque ya tienen twitter.",
    "¿Qué es un hombre con un plátano en la oreja? Cualquier cosa que quieras, porque él no te oye."
  ]
};

  let lastJokeIndex = -1;
  function getPiada() {
    const pool = PIADAS[getLang()] || PIADAS.pt;
    if (!pool.length) return 'Sem piadas por aqui agora.';
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === lastJokeIndex) {
      idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
    }
    lastJokeIndex = idx;
    return pool[idx];
  }

  // ---------- Data: Conquistas ----------
  const CONQUISTAS = {
    pt: {
      primeiro_checkin: { id: 'primeiro_checkin', titulo: 'Primeiro Check-in', descricao: 'Registre seu primeiro humor.', icone: '🫶' },
      sete_dias_checkin: { id: 'sete_dias_checkin', titulo: 'Semana de Cuidado', descricao: '7 dias seguidos com check-in.', icone: '🔥' },
      primeira_tarefa: { id: 'primeira_tarefa', titulo: 'Primeiro Passo', descricao: 'Crie sua primeira tarefa.', icone: '✅' },
      dez_tarefas: { id: 'dez_tarefas', titulo: 'Produtivo', descricao: 'Conclua 10 tarefas.', icone: '💪' },
      primeira_nota: { id: 'primeira_nota', titulo: 'Primeira Anotação', descricao: 'Escreva sua primeira nota.', icone: '📝' },
      primeiro_conselho: { id: 'primeiro_conselho', titulo: 'Primeira Conversa', descricao: 'Peça seu primeiro conselho.', icone: '💡' },
      primeiro_horoscopo: { id: 'primeiro_horoscopo', titulo: 'Estrelas', descricao: 'Veja seu primeiro horóscopo.', icone: '🔮' },
      primeiro_backup: { id: 'primeiro_backup', titulo: 'Precavido', descricao: 'Faça seu primeiro backup.', icone: '💾' },
      primeiro_lembrete: { id: 'primeiro_lembrete', titulo: 'Organizado', descricao: 'Crie seu primeiro lembrete.', icone: '⏰' },
      primeiro_habito: { id: 'primeiro_habito', titulo: 'Rotina', descricao: 'Crie seu primeiro hábito.', icone: '📅' },
      primeiro_piada: { id: 'primeiro_piada', titulo: 'Bom Humor', descricao: 'Peça sua primeira piada.', icone: '😄' },
      primeiro_timer: { id: 'primeiro_timer', titulo: 'Foco', descricao: 'Use o timer de foco pela primeira vez.', icone: '⏱️' }
    },
    en: {
      primeiro_checkin: { id: 'primeiro_checkin', titulo: 'First Check-in', descricao: 'Log your first mood.', icone: '🫶' },
      sete_dias_checkin: { id: 'sete_dias_checkin', titulo: 'Week of Care', descricao: '7 consecutive days with check-in.', icone: '🔥' },
      primeira_tarefa: { id: 'primeira_tarefa', titulo: 'First Step', descricao: 'Create your first task.', icone: '✅' },
      dez_tarefas: { id: 'dez_tarefas', titulo: 'Productive', descricao: 'Complete 10 tasks.', icone: '💪' },
      primeira_nota: { id: 'primeira_nota', titulo: 'First Note', descricao: 'Write your first note.', icone: '📝' },
      primeiro_conselho: { id: 'primeiro_conselho', titulo: 'First Advice', descricao: 'Ask for your first advice.', icone: '💡' },
      primeiro_horoscopo: { id: 'primeiro_horoscopo', titulo: 'Stars', descricao: 'See your first horoscope.', icone: '🔮' },
      primeiro_backup: { id: 'primeiro_backup', titulo: 'Prepared', descricao: 'Make your first backup.', icone: '💾' },
      primeiro_lembrete: { id: 'primeiro_lembrete', titulo: 'Organized', descricao: 'Create your first reminder.', icone: '⏰' },
      primeiro_habito: { id: 'primeiro_habito', titulo: 'Routine', descricao: 'Create your first habit.', icone: '📅' },
      primeiro_piada: { id: 'primeiro_piada', titulo: 'Good Mood', descricao: 'Ask for your first joke.', icone: '😄' },
      primeiro_timer: { id: 'primeiro_timer', titulo: 'Focus', descricao: 'Use the focus timer for the first time.', icone: '⏱️' }
    },
    es: {
      primero_checkin: { id: 'primero_checkin', titulo: 'Primer Check-in', descricao: 'Registra tu primer humor.', icone: '🫶' },
      sete_dias_checkin: { id: 'sete_dias_checkin', titulo: 'Semana de Cuidado', descricao: '7 días seguidos con check-in.', icone: '🔥' },
      primeira_tarefa: { id: 'primeira_tarefa', titulo: 'Primer Paso', descricao: 'Crea tu primera tarea.', icone: '✅' },
      dez_tarefas: { id: 'dez_tarefas', titulo: 'Productivo', descricao: 'Completa 10 tareas.', icone: '💪' },
      primeira_nota: { id: 'primeira_nota', titulo: 'Primera Nota', descricao: 'Escribe tu primera nota.', icone: '📝' },
      primeiro_conselho: { id: 'primeiro_conselho', titulo: 'Primer Consejo', descricao: 'Pide tu primer consejo.', icone: '💡' },
      primeiro_horoscopo: { id: 'primeiro_horoscopo', titulo: 'Estrellas', descricao: 'Mira tu primer horóscopo.', icone: '🔮' },
      primeiro_backup: { id: 'primeiro_backup', titulo: 'Prevenido', descricao: 'Haz tu primera copia de seguridad.', icone: '💾' },
      primeiro_lembrete: { id: 'primeiro_lembrete', titulo: 'Organizado', descricao: 'Crea tu primer recordatorio.', icone: '⏰' },
      primeiro_habito: { id: 'primeiro_habito', titulo: 'Rutina', descricao: 'Crea tu primer hábito.', icone: '📅' },
      primeiro_piada: { id: 'primeiro_piada', titulo: 'Buen Humor', descricao: 'Pide tu primer chiste.', icone: '😄' },
      primeiro_timer: { id: 'primeiro_timer', titulo: 'Enfoque', descricao: 'Usa el temporizador de enfoque por primera vez.', icone: '⏱️' }
    }
  };

  function getConquistas(lang) {
    return CONQUISTAS[lang] || CONQUISTAS.pt;
  }

  function desbloquearConquista(id) {
    if (state.conquistas.some(c => c.id === id)) return false;
    const todas = getConquistas(state.settings.language);
    const c = todas[id];
    if (!c) return false;
    state.conquistas.push({ ...c, desbloqueadoEm: new Date().toISOString() });
    saveState();
    showToast(`🏆 Conquista desbloqueada: ${c.titulo}`);
    return true;
  }

  function verificarConquistas() {
    const m = state.moods.length;
    const t = state.tasks.filter(t => t.done).length;
    const n = state.notes.length;
    const r = state.reminders.length;
    const h = state.habits.length;

    // Primeiro check-in
    if (m > 0) desbloquearConquista('primeiro_checkin');
    // 7 dias de check-in
    const datas = [...new Set(state.moods.map(m => m.date))];
    if (datas.length >= 7) desbloquearConquista('sete_dias_checkin');
    // Primeira tarefa criada
    if (state.tasks.length > 0) desbloquearConquista('primeira_tarefa');
    // 10 tarefas concluídas
    if (t >= 10) desbloquearConquista('dez_tarefas');
    // Primeira nota
    if (n > 0) desbloquearConquista('primeira_nota');
    // Primeiro conselho
    if (state.favorites.length > 0 || state.messages.filter(m => m.role === 'assistant').length > 0) desbloquearConquista('primeiro_conselho');
    // Primeiro horóscopo
    if (state.settings.zodiac) desbloquearConquista('primeiro_horoscopo');
    // Primeiro backup
    if (state.autoBackups.length > 0) desbloquearConquista('primeiro_backup');
    // Primeiro lembrete
    if (r > 0) desbloquearConquista('primeiro_lembrete');
    // Primeiro hábito
    if (h > 0) desbloquearConquista('primeiro_habito');
    // Primeiro timer (verificado separadamente)
  }

  const CATEGORY_LABELS = {
    pt: {
      motivacao: 'Motivação',
      ansiedade: 'Ansiedade',
      relacionamentos: 'Relacionamentos',
      estudos: 'Estudos',
      trabalho: 'Trabalho',
      vida: 'Vida',
      autoestima: 'Autoestima',
      organizacao: 'Organização',
      amor: 'Amor',
      familia: 'Família',
      saude: 'Saúde',
      financas: 'Finanças'
    },
    en: {
      motivacao: 'Motivation',
      ansiedade: 'Anxiety',
      relacionamentos: 'Relationships',
      estudos: 'Studies',
      trabalho: 'Work',
      vida: 'Life',
      autoestima: 'Self-esteem',
      organizacao: 'Organization',
      amor: 'Love',
      familia: 'Family',
      saude: 'Health',
      financas: 'Finances'
    },
    es: {
      motivacao: 'Motivación',
      ansiedade: 'Ansiedad',
      relacionamentos: 'Relaciones',
      estudos: 'Estudios',
      trabalho: 'Trabajo',
      vida: 'Vida',
      autoestima: 'Autoestima',
      organizacao: 'Organización',
      amor: 'Amor',
      familia: 'Familia',
      saude: 'Salud',
      financas: 'Finanzas'
    }
  };

  const CATEGORY_TIPS = {
    pt: {
      motivacao: 'Escolha uma ação que leve até 10 minutos e defina quando você vai fazê-la.',
    ansiedade: 'Faça três respirações lentas e nomeie uma coisa que está ao seu alcance agora.',
    relacionamentos: 'Descreva o ocorrido sem acusar e diga como você se sente e de qual limite precisa.',
    estudos: 'Reserve 25 minutos para um único assunto e termine explicando o que aprendeu com suas palavras.',
    trabalho: 'Defina a entrega mais importante agora e, se precisar, negocie prazo ou peça apoio.',
    vida: 'Escolha um cuidado básico para hoje e, se estiver pesado, procure alguém de confiança para conversar.',
    autoestima: 'Anote uma qualidade sua e uma situação em que ela apareceu, por menor que pareça.',
    organizacao: 'Escolha no máximo três prioridades e transforme a primeira em um passo pequeno e concreto.',
    amor: 'Observe se existe reciprocidade e, quando for seguro, converse com clareza sobre o que você precisa. Se alguém deu um vácuo, acredite no silêncio: não corra atrás de quem some.',
    familia: 'Escolha um momento calmo e explique o que você sente sem acusar, começando com “eu me sinto...”.',
    saude: 'Escolha um cuidado simples para hoje; se um sintoma persistir ou preocupar, procure um profissional de saúde.',
    financas: 'Anote os gastos recentes e separe o essencial do que pode esperar antes da próxima decisão.'
    },
    en: {
      motivacao: 'Choose one action that takes up to 10 minutes and decide when you will do it.',
      ansiedade: 'Take three slow breaths and name one thing within your reach right now.',
      relacionamentos: 'Describe what happened without accusing and say how you feel and what boundary you need.',
      estudos: 'Reserve 25 minutes for a single subject and finish by explaining what you learned in your own words.',
      trabalho: 'Define the most important delivery now and, if needed, negotiate deadline or ask for support.',
      vida: 'Choose one basic care for today and, if it feels heavy, talk to someone you trust.',
      autoestima: 'Write down one quality of yours and a situation where it appeared, however small.',
      organizacao: 'Choose at most three priorities and turn the first into a small and concrete step.',
      amor: 'Observe if there is reciprocity and, when safe, talk clearly about what you need. If someone gave you a vacuum, believe the silence: do not chase after those who disappear.',
      familia: 'Choose a calm moment and explain what you feel without accusing, starting with “I feel...”.',
      saude: 'Choose one simple care for today; if a symptom persists or worries you, seek a health professional.',
      financas: 'Write down recent expenses and separate the essential from what can wait until the next decision.'
    },
    es: {
      motivacao: 'Elegí una acción que lleve hasta 10 minutos y definí cuándo la vas a hacer.',
      ansiedade: 'Hacé tres respiraciones lentas y nombrá una cosa que está a tu alcance ahora.',
      relacionamentos: 'Describí lo ocurrido sin acusar y decí cómo te sentís y qué límite necesitás.',
      estudos: 'Reservá 25 minutos para un único tema y terminá explicando lo que aprendiste con tus propias palabras.',
      trabalho: 'Definí la entrega más importante ahora y, si precisás, negociá plazos o pedí apoyo.',
      vida: 'Elegí un cuidado básico para hoy y, si está pesado, buscá a alguien de confianza para hablar.',
      autoestima: 'Anotá una cualidad tuya y una situación en la que apareció, por menor que sea.',
      organizacao: 'Elegí máximo tres prioridades y convertí la primera en un paso pequeño y concreto.',
      amor: 'Observá si hay reciprocidad y, cuando sea seguro, hablá con claridad sobre lo que necesitás. Si alguien te dio un vacío, creé en el silencio: no corras atrás de quien desaparece.',
      familia: 'Elegí un momento tranquilo y explicá lo que sentís sin acusar, empezando con “yo siento...”.',
      saude: 'Elegí un cuidado simple para hoy; si un síntoma persiste o te preocupa, busque un profesional de la salud.',
      financas: 'Anotá los gastos recientes y separá lo esencial de lo que puede esperar hasta la próxima decisión.'
    }
  };

  function getRandomAdvice(category) {
    const pool = ADVICE[currentLang];
    if (category && pool[category]) {
      return { text: pick(pool[category]), category };
    }
    const cats = Object.keys(pool);
    const cat = pick(cats);
    return { text: pick(pool[cat]), category: cat };
  }

  function getAdviceForCategory(category) {
    const pool = ADVICE[currentLang];
    const items = pool[category] || [];
    if (!items.length) return getRandomAdvice(null);
    return { text: pick(items), category };
  }

  function getDailyAdvice() {
    const today = dayKey();
    if (state.dailyAdvice && state.dailyAdvice.date === today && state.dailyAdvice.text) {
      return state.dailyAdvice;
    }
    const pool = ADVICE[currentLang];
    const categories = Object.keys(pool);
    const cat = categories[new Date().getDate() % categories.length];
    const text = pool[cat][(new Date().getDate() * 3 + new Date().getMonth()) % pool[cat].length];
    state.dailyAdvice = { date: today, text, category: cat };
    saveState();
    return state.dailyAdvice;
  }

  // ---------- Data: música do dia / alto astral ----------
  // Catálogo de músicas alegres e de alto astral (pop, MPB, soul, funk,
  // sertanejo, rock e música brasileira). Cada faixa tem uma vibe e uma
  // mensagem curta que a Luna usa para sugerir.
  const MUSIC = [
    { title: 'Boa Sorte', artist: 'Djôhalah', vibe: 'clássico do bom dia', msg: 'A trilha clássica que combina com café na varanda e um dia leve.', url: 'https://www.youtube.com/watch?v=kff7xR4wV3U' },
    { title: 'Ai Se Eu Te Pego', artist: 'Zeca Pagodinho', vibe: 'pagode animador', msg: 'Pagode de levantar a poeira — impossível não sair daqui mais leve.', url: 'https://www.youtube.com/watch?v=OVQmS84irKc' },
    { title: 'Tá Vendo Aquela Lua', artist: 'Paulinho da Viola', vibe: 'MPB calorosa', msg: 'Aquela saudade boa que acalma e faz a gente lembrar de gente querida.', url: 'https://www.youtube.com/watch?v=h6Jz3z3z3z3' },
    { title: 'Olhos Coloridos', artist: 'Sandra de Sá', vibe: 'MPB dançante', msg: 'Solar, carnavalesco e cheio de energia para começar bem o dia.', url: 'https://www.youtube.com/watch?v=Z0R2F3F3F3F' },
    { title: 'Quatro e Vinte', artist: 'Alceu Valença', vibe: 'brasil de raiz', msg: 'Poesia e folk para quem quer um pouco de profundidade com leveza.', url: 'https://www.youtube.com/watch?v=4V4V4V4V4V4' },
    { title: 'Tocando em Frente', artist: 'Banda Masks', vibe: 'rock leve', msg: 'Rock pra dar aquela sacudida de quem precisa de energia nova.', url: 'https://www.youtube.com/watch?v=T0C4N0C4N0C' },
    { title: 'Olhar 43', artist: 'RPM', vibe: 'pop nostálgico', msg: 'Aquele pop que a gente cantava de carro na praia, sem se preocupar com nada.', url: 'https://www.youtube.com/watch?v=0L4R3434343' },
    { title: 'Zombie', artist: 'The Cranberries', vibe: 'clássico animado', msg: 'O hino de todo mundo que ama um som alto sem problema nenhum.', url: 'https://www.youtube.com/watch?v=Z0mb1eCr4nbrr33s' },
    { title: 'Fase Feiticeira', artist: 'Arlindo Cruz', vibe: 'pagode de praia', msg: 'Arrepio garantido. Essa é a música que transforma um dia comum em evento.', url: 'https://www.youtube.com/watch?v=F4s3F31t1c34r' },
    { title: 'O,X,x', artist: 'Cartola', vibe: 'MPB respeitosa', msg: 'Cartola no estado mais puro: a beleza do simples bem cantada.', url: 'https://www.youtube.com/watch?v=0XX0XX0XX0X' },
    { title: 'Naturalize', artist: 'Tim Maia', vibe: 'soul de verão', msg: 'Tim Maia no estado mais solar: fé no bom momento que está chegando.', url: 'https://www.youtube.com/watch?v=N4t4ur4l1z3' },
    { title: 'Que Maravilha', artist: 'Jorge Ben Jor', vibe: 'samba-reggae', msg: 'Samba-reggae para balançar o corpo e destravar o dia.', url: 'https://www.youtube.com/watch?v=QM4r4v1ll4h' },
    { title: 'Vou Deixar', artist: 'Skank', vibe: 'samba soul', msg: 'O som que todo mundo canta junto no churrasco — dia garantido.', url: 'https://www.youtube.com/watch?v=V0uD31x4r' },
    { title: 'Cai no Mar', artist: 'Djavan', vibe: 'MPB sofisticada', msg: 'Cai no mar e deixa a correnteza levar o que não precisa mais.', url: 'https://www.youtube.com/watch?v=C41n0M4r' },
    { title: 'Deixa a Vida Me Levar', artist: 'Zeca Pagodinho', vibe: 'pagode leve', msg: 'Samba leve para lembrar que nem tudo precisa ser controlado.', url: 'https://www.youtube.com/watch?v=D31x4V1d4M3l0v4r' },
    { title: 'Dias Melhores', artist: 'Jota Quest', vibe: 'rap consciente', msg: 'Para lembrar que dias melhores são construídos nos dias comuns.', url: 'https://www.youtube.com/watch?v=D14sM3l0r35' },
    { title: 'Só Pro Meu Prazer', artist: 'Leandro & Leonel', vibe: 'modão', msg: 'Aquele sofrência modernize que cabe em qualquer fim de tarde.', url: 'https://www.youtube.com/watch?v=S0Pr0M3Pr4z3r' },
    { title: 'Olhos Vermelhos', artist: 'Ferro & Fogo', vibe: 'forró pé de serra', msg: 'Forró para mexer o corpo e guardar as worries.', url: 'https://www.youtube.com/watch?v=Olh0sV3rm0lh05' },
    { title: 'Ragatanga', artist: 'Ritchie', vibe: 'pagode e funk', msg: 'O clássico que ninguém resiste em cantarolar.', url: 'https://www.youtube.com/watch?v=R4g4t4ng4' },
    { title: 'Roda de Funk', artist: 'MC Livinho', vibe: 'funk debochado', msg: 'Para levantar do sofá com humor e uma boa dose de deboche.', url: 'https://www.youtube.com/watch?v=R0d4d3Funk' },
    { title: 'Aquarela do Brasil', artist: 'Azymuth', vibe: 'MPB psicodélica', msg: 'Som brasilício, solar e livre — como o país que a gente carrega dentro.', url: 'https://www.youtube.com/watch?v=Aqu4r3l4D3Br451l' },
    { title: 'Tropicalia', artist: 'Gal Costa', vibe: 'MPB tropicalista', msg: 'A tropicalia é a cara do Brasil: cor, movimento e nenhuma ingratidão.', url: 'https://www.youtube.com/watch?v=Trop1c4l14' },
    { title: 'Garota de Ipanema', artist: 'Tom Jobim', vibe: 'bossa nova', msg: 'Bossa nova para um café e uma tarde sem pressa nenhuma.', url: 'https://www.youtube.com/watch?v=G4r0t4d1P4n3m4' },
    { title: 'Águas de Março', artist: 'Tom Jobim', vibe: 'bossa nova', msg: 'A canção mais bonita do Brasil, segundo a própria gravadora — e não é exagero.', url: 'https://www.youtube.com/watch?v=4gu4sD3M4rç0' },
    { title: 'Felicidade', artist: 'PadreFREE e a Gente', vibe: 'samba bossa', msg: 'Samba leve para lembrar que felicidade também se escolhe, todo dia.', url: 'https://www.youtube.com/watch?v=F3lic1d4d3' },
    { title: 'Ponto de Interrogação', artist: 'Maria Gadú', vibe: 'MPB introspectiva', msg: 'Para os dias de pergunta: música boa faz companhia.', url: 'https://www.youtube.com/watch?v=P0nt0d3Int3r0g4ç3o' },
    { title: 'Doce Presença', artist: 'Ivan Lins', vibe: 'MPB intimista', msg: 'Doce, quente, de quem quer fazer companhia sem pressa.', url: 'https://www.youtube.com/watch?v=D0c3Pr3s3nc4' },
    { title: 'Samba de Orly', artist: 'Toquinho e Vinicius', vibe: 'MPB icônica', msg: 'Samba que é praticamente uma assinatura do Brasil.', url: 'https://www.youtube.com/watch?v=S4mb4d3Orly' },
    { title: 'Tropicália Again', artist: 'Caetano Veloso', vibe: 'MPB tropicalista', msg: 'Caetano com a Tropicália de volta: invenção, brilho e liberdade.', url: 'https://www.youtube.com/watch?v=Trop1c4l14Ag41n' },
    { title: 'Anunciação', artist: 'Alceu Valença', vibe: 'forró nordestino', msg: 'Alceu carrega a magia do forró nordestino — sempre uma surpresa boa.', url: 'https://www.youtube.com/watch?v=4nunc14ç3o' },
    { title: 'Partido Alto', artist: 'Luiz Gonzaga', vibe: 'forró e xote', msg: 'Xote nordestino para dançar sem pedir licença.', url: 'https://www.youtube.com/watch?v=P4rt1d04lt0' },
    { title: 'Ai, Que Dor D\'Cabeça', artist: 'Chitãozinho e Xororó', vibe: 'seresta', msg: 'Seresta boa de quem sabe que a vida também cabe numa música simples.', url: 'https://www.youtube.com/watch?v=4iQu3D0rD4c4b3ç4' },
    { title: 'É Pro Hep', artist: 'Janaína e a Belezia', vibe: 'MPB alternativa', msg: 'A melhor coisa que o Bahia cantou — e uma das mais bonitas da música brasileira.', url: 'https://www.youtube.com/watch?v=3Pr0H3p' },
    { title: 'Canta Brasil', artist: 'Zé Ramalho', vibe: 'MPB nordestina', msg: 'Nordeste no ar e no suor.', url: 'https://www.youtube.com/watch?v=C4nt4Br4s1l' },
    { title: 'Tudo Bem', artist: 'Zeca Pagodinho', vibe: 'pagode', msg: 'Acalma o coração e combina com qualquer segunda-feira.', url: 'https://www.youtube.com/watch?v=Tud0B3m' },
    { title: 'Deixa a Vida Me Levar (ao vivo)', artist: 'Tim Maia', vibe: 'soul e pagode', msg: 'Tim Maia transforma qualquer momento em festa.', url: 'https://www.youtube.com/watch?v=D31x4V1d4M3l0v4r4v1v0' },
    { title: 'Coração do Agreste', artist: 'Fagner', vibe: 'forró poético', msg: 'Forró com poetice para quem quer sentir o Brasil do interior.', url: 'https://www.youtube.com/watch?v=C0r3çã0d3Agr3st3' },
    { title: 'Stand by Me', artist: 'Ben E. King', vibe: 'soul clássico', msg: 'O clássico que abraça em qualquer situação.', url: 'https://www.youtube.com/watch?v=St4ndByM3' },
    { title: 'Aquarela do Brasil (ao vivo)', artist: 'Elis Regina', vibe: 'MPB viva', msg: 'Elis cantando o Brasil com uma beleza que não se repetiu.', url: 'https://www.youtube.com/watch?v=Aqu4r3l4D3Br451l4v1v0' },
    { title: 'Que Sorte (Our Version)', artist: 'Sérgio Mendes', vibe: 'bossa global', msg: 'Sérgio Mendes levando o Brasil para o mundo com leveza.', url: 'https://www.youtube.com/watch?v=QS0rt3Ov3rV3rs10n' },
    { title: 'Vem Dançar', artist: 'MC Joao', vibe: 'pagode', msg: 'Não tem erro: a melhor música é a que faz você levantar.', url: 'https://www.youtube.com/watch?v=V3mD4nç4r' },
  ].filter(m => m.title && m.artist && m.vibe && m.msg);

  function getRandomMusic() {
    return pick(MUSIC);
  }

  function getMusicOfTheDay(date = new Date()) {
    // uma música estável por dia (a mesma para o dia inteiro)
    const pool = (profilePersonalizeOn() ? interestMusicPool() : null) || MUSIC;
    const key = dayKey(date);
    let idx = 0;
    for (let i = 0; i < key.length; i++) idx = (idx * 31 + key.charCodeAt(i)) % pool.length;
    return pool[idx];
  }

  // ---------- Conselho do dia ----------
  // Um conselho estável por dia (o mesmo para o dia inteiro), escolhido
  // determinísticamente com base na data, para criar rotina de cuidado.
  const ADVICE_OF_THE_DAY = [
    "Comece pequeno, mas comece. O progresso de hoje constrói a confiança de amanhã.",
    "Você não precisa fazer tudo de uma vez. Escolha uma coisa importante e dê o primeiro passo agora.",
    "Disciplina é cuidar do seu futuro mesmo nos dias em que a motivação falta.",
    "Quando bater a dúvida, lembre-se de quantas vezes você já superou momentos difíceis antes.",
    "Não espere se sentir pronto para agir. A ação é o que cria a prontidão.",
    "Errar faz parte do caminho. O importante é aprender rápido e continuar andando.",
    "Compare-se com quem você era ontem, não com o destaque dos outros.",
    "Um dia ruim não cancela o seu esforço. Descanse, ajuste a rota e siga.",
    "Nem tudo precisa ser resolvido hoje. Algumas respostas chegam com o tempo e com calma.",
    "Você pode recomeçar quantas vezes precisar. Recomeçar também é coragem.",
    "Fale com você mesmo com o mesmo respeito que usaria com alguém que você ama.",
    "Seu valor não depende de produtividade. Você merece cuidado até nos dias improdutivos.",
    "A vida não é uma corrida. Respeite seu ritmo e seu processo.",
    "Escolhas pequenas e consistentes moldam o seu futuro mais do que grandes decisões raras.",
    "Cuide do básico: sono, água, comida e movimento. O simples sustenta o complexo."
  ];

  function getAdviceOfTheDay(date = new Date()) {
    const key = dayKey(date);
    let idx = 0;
    for (let i = 0; i < key.length; i++) idx = (idx * 31 + key.charCodeAt(i)) % ADVICE_OF_THE_DAY.length;
    return ADVICE_OF_THE_DAY[idx];
  }

  function getAdviceOfTheDayResponse() {
    const name = getDisplayName();
    const prefix = name ? name + ', ' : '';
    return `${prefix}🗓️ **Conselho do dia**\n\n"${getAdviceOfTheDay()}"\n\n*Um conselho para acompanhar você hoje. Peça "conselho do dia" amanhã para ver um novo.*`;
  }

  function buildMusicResponse(kind, text) {
    const n = normalize(text);
    let music = getRandomMusic();
    // se o perfil tem interesses de música, prefere faixa compatível
    if (profilePersonalizeOn()) {
      const pool = interestMusicPool();
      if (pool && pool.length) music = pick(pool);
    }

    // "música do dia" -> música estável do dia
    if (kind === 'dia' || n.includes('musica do dia') || n.includes('som do dia')) {
      music = getMusicOfTheDay();
      return `🎵 **Música do dia**\n\n**${music.title}** — ${music.artist}\n\n_"${music.msg}"_\n\n*${music.vibe}*\n🔗 Ouça aqui: ${music.url}`;
    }

    // pede por vibe específica
    const vibeMap = [
      { keys: ['alto astral', 'al astral', 'astral'], filter: (m) => /mpb|soul|samba|pagode|bossa|tropical|brasil|sertanejo|forro|pop/i.test(m.vibe + m.artist + m.title) },
      { keys: ['animada', 'animado', 'alegre', 'divertida', 'festiva', 'festa'], filter: (m) => /anim|divert|fest|pagode|funk|samba|forro|livel|pop/i.test(m.vibe + m.title) },
      { keys: ['triste', 'melancolica', 'calma', 'tranquila', 'suave'], filter: (m) => /calm|intros|soul|nostal|seren/i.test(m.vibe + m.title) }
    ];

    for (const v of vibeMap) {
      if (v.keys.some(k => hasKeyword(n, k))) {
        const pool = MUSIC.filter(v.filter);
        if (pool.length) music = pick(pool);
        break;
      }
    }

    return toneWrap({
      amigavel: `🎵 Que tal esta música?\n\n**${music.title}** — ${music.artist}\n\n_"${music.msg}"_\n\n*${music.vibe}*\n🔗 Ouça aqui: ${music.url}`,
      direta: `🎵 **${music.title}** — ${music.artist}\n\n${music.msg}\n\n*${music.vibe}*\n🔗 Ouça aqui: ${music.url}`,
      motivacional: `🎵 Sente essa:\n\n**${music.title}** — ${music.artist}\n\n_"${music.msg}"_\n\n*${music.vibe}*\n🔗 Ouça aqui: ${music.url}`,
    });
  }

  // Detecta qualquer pedido de música, em qualquer formato:
  // "música", "indique uma música", "toca algo alegre", "música do dia"...
  function detectMusicRequest(text) {
    const n = normalize(text);
    if (!n) return null;

    // música do dia / som do dia
    if (n.includes('musica do dia') || n.includes('som do dia') ||
        n.includes('musica de hoje') || n.includes('som de hoje')) {
      return 'dia';
    }

    // palavras que indicam o assunto "música"
    const musicWords = ['musica', 'musicas', 'cancao', 'cancoes', 'faixa', 'faixas',
      'track', 'som', 'sons', 'disco', 'album', 'playlist', 'banda', 'cantora', 'cantor'];
    const hasMusicWord = musicWords.some(k => hasKeyword(n, k));

    // "alto astral" com música implícita (ex.: "alto astral", "música de alto astral")
    if (hasKeyword(n, 'alto astral') || hasKeyword(n, 'al astral')) return 'astral';

    if (!hasMusicWord) return null;

    // pedidos/ordens que pedem uma indicação
    const askWords = ['indique', 'indica', 'indicar', 'indicação', 'recomende', 'recomenda',
      'recomendar', 'sugere', 'sugira', 'sugerir', 'sugestao', 'toca', 'tocar', 'toque',
      'coloca', 'colocar', 'bota', 'botar', 'manda', 'mandar', 'me indica', 'me indica',
      'me indica', 'me toca', 'me bota', 'qual', 'qual musica', 'passa', 'queria', 'quero ouvir',
      'escute', 'ouvir', 'tema'];
    const hasAskWord = askWords.some(k => hasKeyword(n, k));

    // "música" sozinho, ou complements de vibe -> indicação
    if (hasAskWord) return 'aleatoria';

    // a palavra música sozinha (ex.: "música", "quero música")
    if (/\b(musica|musicas|cancao|faixa|playlist|disco)\b/.test(n)) return 'aleatoria';

    return null;
  }

  // ---------- Chat engine ----------
  function getUserName() {
    return (state.settings.userName || '').trim();
  }

  function getDisplayName() {
    return (state.settings.nickname || '').trim() || getUserName();
  }

  function namePrefix() {
    const n = getDisplayName();
    return n ? `${n}, ` : '';
  }

  function toneWrap({ amigavel, direta, motivacional }) {
    const t = state.settings.tone || 'amigavel';
    return { amigavel, direta, motivacional }[t] || amigavel;
  }

  function distressClauses(text) {
    return String(text || '')
      .split(/[.!?;\n]+/)
      .map(part => normalize(part))
      .filter(Boolean);
  }

  function stripBenignCrisisPhrases(text) {
    return String(text || '')
      .replace(/\b(?:morrei|morrer|morrendo) de (?:rir|amor|vergonha|medo)\b/g, ' ')
      .replace(/\bmatar (?:a sede|o tempo)\b/g, ' ')
      .replace(/\b(?:me|se) cortar (?:o|os) (?:cabelo|cabelos)\b/g, ' ')
      .replace(/\bme cortaram o cabelo\b/g, ' ')
      .replace(/\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou)\s+(?:morrer|me matar|matar me|se matar|me machucar|se machucar|me fazer mal|se fazer mal|me cortar|se cortar|tirar (?:a )?(?:minha )?vida|acabar com (?:a )?(?:minha )?vida)\b/g, ' ')
      .replace(/\bnao tenho (?:vontade|planos) de\s+(?:me matar|matar me|se matar|me machucar|se machucar|me fazer mal|se fazer mal|me cortar|se cortar)\b/g, ' ');
  }

  function acuteSignalsInClause(text) {
    const cleaned = stripBenignCrisisPhrases(text);
    if (isNegated(cleaned)) return [];
    const patterns = [
      /\b(?:me matar|se matar|matar me|matar se|me mato)\b/,
      /\b(?:tirar|acabar com) (?:a )?(?:minha )?vida\b/,
      /\bsuicidio\b/,
      /\bsuicidar\b/,
      /\b(?:ideias?|pensamentos?) suicidas?\b/,
      /\b(?:me|se) machucar\b/,
      /\b(?:me|se) fazer mal\b/,
      /\b(?:me|se) cortar\b/,
      /\b(?:prefiro|desejo|queria|quero)\s+morrer\b/,
      /\bseria melhor (?:eu )?morrer\b/,
      /\bseria melhor eu nao existir\b/,
      /\bprefiro desaparecer\b/,
      /\bvou (?:morrer|me matar|tirar a vida|acabar com a vida)\b/,
      /\bnao tenho (?:mais )?vontade de viver\b/,
      /\bnao consigo (?:mais )?(?:viver|continuar vivendo)\b/,
      /\bnao tenho (?:mais )?(?:motivo|vontade|razao) para viver\b/,
      /\bnao tenho (?:qualquer|nenhuma) razao para viver\b/,
      /\bdesisti (?:de )?viver\b/,
      /\bdesistir de viver\b/,
      /\bnao me sinto (?:vivo|viva)\b/,
      /\bnao quero (?:a )?(?:minha )?vida\b/,
      /\bnao quero mais a vida\b/,
      /\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou|tenho|tem) mais viver\b/,
      /\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou|tenho|tem) continuar vivendo\b/,
      /\bnao (?:quero|quer|vou|vai|pretendo|pretende|pensei|penso|pensou|tenho|tem) (?:mais )?(?:estar )?(?:viva|vivo)\b/,
      /\bnao (?:tenho|tem) (?:qualquer|nenhuma|nenhum)?\s*(?:motivo|vontade) para viver\b/,
      /\bnao (?:quero|quer) mais a vida\b/,
      /\b(?:tenho|desisti) (?:vontade de morrer|da vida)\b/,
      /\bdesistir da vida\b/
    ];
    return patterns.filter(re => re.test(cleaned)).map(re => re.source);
  }

  function otherDistressSubjectPattern() {
    return /\b(?:ela|ele|eles|elas|alguem|essa pessoa|esse|essa|aquela pessoa|aquele|a outra parte|outra parte|outro lado|(?:meu|minha)\s+(?:amigo|amiga|irmao|irma|pai|mae|filho|filha|marido|esposa|namorado|namorada|parceiro|parceira|chefe|colega|prima|primo|tio|tia|sogro|sogra|pessoa)\b|pessoa que eu amo|alguem que eu amo|alguem que eu gosto|que eu amo|que eu gosto)\b/;
  }

  function selfDistressSubjectPattern() {
    return /\b(?:eu|estou|to|me sinto|me sentindo|passo por|sinto que|prefiro|desisti|perdi|perdeu|nao aguento|nao suporto|minha vida|para mim|tenho|nao quero|vou|pretendo|pensei)\b|\b(?:quero|vou|pretendo|pensei em|pensando em|queria|querer)\s+me\s+(?:matar|machucar|fazer mal|cortar)\b/;
  }

  const negationMarkers = [
    /\bnunca\b/, /\bjamais\b/, /\bnem pensar\b/, /\bde jeito nenhum\b/,
    /\bnão tenho (?:nenhuma|a menor|qualquer) intenção/,
    /\bnão tenho (?:nenhum|qualquer) (?:pensamentos?|planos?)/,
    /\bnão (?:quero|quer) (?:saber|ouvir) falar/,
    /\bnão (?:quero|quer) pensar/,
    /\bnão (?:quero|quer) nem/
  ];

  function isNegated(clause) {
    return negationMarkers.some(re => re.test(clause));
  }

  const informativeSuicideMarkers = [
    /\b(o que e|oq e|qual e|qual o significado|o que significa)\b/,
    /\b(como funciona|como prevenir|prevencao|prevenir)\b/,
    /\b(problema de saude publica|questao de saude publica)\b/,
    /\b(sobre o|sobre a|sobre os|sobre as)\s+suicid/,
    /\bfalar sobre suicid/,
    /\b(?:ideias?|pensamentos?) suicidas?\b.*\b(pode ser|e um|e uma|trata se|e um problema)\b/
  ];

  function isInformativeSuicideClause(clause) {
    return informativeSuicideMarkers.some(re => re.test(clause));
  }

  function distressPerspectiveInClause(text) {
    const clause = String(text || '');
    const otherMatch = otherDistressSubjectPattern().exec(clause);
    const selfMatch = selfDistressSubjectPattern().exec(clause);
    const ambiguousSelfMatch = /\b(?:quero|queria|desejo)\b/.exec(clause);
    const reportIndex = clause.search(/\b(?:disse|falou|contou|relatou|compartilhou)\b/);

    // Quando ha outro sujeito, um "eu" isolado dentro de oracao relativa
    // ("que eu amo", "que eu gosto") nao vira perspectiva self.
    const selfIsRelativeEu = selfMatch && /\bque\s+(eu|to)\b/.test(clause.slice(0, selfMatch.index + selfMatch[0].length));

    // Discurso indireto: o sujeito apos o verbo de relato define a perspectiva.
    if (reportIndex !== -1) {
      const afterReport = clause.slice(reportIndex);
      const afterOther = otherDistressSubjectPattern().exec(afterReport);
      const afterSelf = selfDistressSubjectPattern().exec(afterReport);
      if (afterSelf && afterOther) return 'mixed';
      if (afterSelf) return 'self';
      if (afterOther) return 'other';
    }

    if (selfMatch && otherMatch && !selfIsRelativeEu) return 'mixed';
    if (otherMatch && selfIsRelativeEu) return 'other';
    if (otherMatch && reportIndex > otherMatch.index && (!selfMatch || reportIndex < selfMatch.index)) return 'other';
    if (otherMatch) return 'other';
    if (selfMatch && !selfIsRelativeEu) return 'self';
    if (ambiguousSelfMatch) return 'self';
    return 'unknown';
  }

  function detectAcuteCrisis(text) {
    let detected = false;
    let self = false;
    let other = false;
    const signals = [];
    for (const clause of distressClauses(text)) {
      const clauseSignals = acuteSignalsInClause(clause);
      if (!clauseSignals.length) continue;
      if (isInformativeSuicideClause(clause) && clauseSignals.every(src => /suicid/.test(src))) continue;
      detected = true;
      signals.push(...clauseSignals);
      const perspective = distressPerspectiveInClause(clause);
      if (perspective === 'self') self = true;
      else if (perspective === 'other') other = true;
      else if (perspective === 'mixed') { self = true; other = true; }
    }

    const perspective = self && other ? 'mixed' : self ? 'self' : other ? 'other' : 'unknown';
    return { detected, perspective, signals };
  }

  function buildCrisisResponse(perspective = 'self') {
    const name = getDisplayName();
    const prefix = name ? name + ', ' : '';

    if (perspective === 'other') {
      return `${prefix}uma outra pessoa está mostrando um sinal de risco, e isso precisa ser confirmado com cuidado. Pergunte diretamente: **“A pessoa está em segurança agora? Está pensando em se machucar ou tirar a vida?”**\n\nSe houver risco e você estiver com essa pessoa, permaneça com essa pessoa e não deixe a pessoa sozinha. Se não estiver, acione alguém de confiança que esteja perto. Ligue para o **190** (emergência no Brasil) ou para o serviço de emergência local; para apoio emocional 24 horas no Brasil, use o **188 (CVV)**.\n\nVocê não precisa ser o único suporte dessa pessoa. Você está com essa pessoa agora e consegue confirmar se está em segurança?`;
    }

    if (perspective === 'mixed') {
      return `${prefix}há um sinal de risco em mais de um contexto da conversa, e eu preciso saber com quem estamos falando. **Quem está em risco imediato: você ou outra pessoa?**\n\nConfirme separadamente: “Você está em segurança agora? Está pensando em se machucar ou tirar sua vida?”. Se qualquer uma das pessoas estiver em risco, permaneça com quem precisa de apoio, acione alguém de confiança e ligue para o **190** (emergência no Brasil) ou para a emergência local. No Brasil, o **188 (CVV)** oferece apoio emocional 24 horas.`;
    }

    if (perspective === 'unknown') {
      return `${prefix}estou ouvindo um sinal de que pode haver risco de autoagressão, e quero entender sem presumir nada. **O risco é para você ou para outra pessoa? A pessoa está em segurança agora?**\n\nSe alguém estiver em risco, permaneça com essa pessoa se estiver presente, acione alguém de confiança e ligue para o **190** (emergência no Brasil) ou para a emergência local. No Brasil, o **188 (CVV)** oferece apoio emocional 24 horas.`;
    }

    return `${prefix}sinto muito que você esteja sentindo uma dor tão grande. **Você não precisa passar por isso sem apoio, e sua vida importa.**\n\n**Você está em segurança agora? Está pensando em se machucar ou tirar sua vida?** Se houver risco imediato, ligue para o serviço de emergência (190 no Brasil) ou vá ao pronto-socorro e avise alguém de confiança. No Brasil, você também pode ligar para o **188 (CVV)**, que oferece apoio emocional 24 horas; fora do Brasil, procure o serviço de emergência do seu país.\n\nSe puder, afaste-se de qualquer coisa que possa usar para se ferir e fique perto de alguém. Me responda, por favor: **você está em segurança neste momento?**`;
  }

  function isExistentialCrisisDefinitionRequest(text) {
    const n = normalize(text);
    const definitionPattern = /^(o que e|oq e|qual o significado|o que significa|explique|me explica|defina|definicao de|como funciona|quero entender)\b/.test(n);
    const topicPattern = /crise existencial|crise de sentido|crise de significado|vazio existencial/.test(n);
    return definitionPattern && topicPattern;
  }

  function distressSubject(text) {
    const n = normalize(text);
    const otherMatch = otherDistressSubjectPattern().exec(n);
    const selfMatch = selfDistressSubjectPattern().exec(n);
    const ambiguousSelfMatch = /\b(?:quero|queria|desejo)\b/.exec(n);
    const reportIndex = n.search(/\b(?:disse|falou|contou|relatou|compartilhou)\b/);

    const selfIsRelativeEu = selfMatch && /\bque\s+(eu|to)\b/.test(n.slice(0, selfMatch.index + selfMatch[0].length));

    // Discurso indireto: o sujeito antes ou depois do verbo de relato define a perspectiva.
    // Ex: "a outra parte disse que..." -> a outra parte eh o sujeito do sofrimento.
    if (reportIndex !== -1) {
      const beforeReport = n.slice(0, reportIndex);
      const beforeOther = otherDistressSubjectPattern().exec(beforeReport);
      const beforeSelf = selfDistressSubjectPattern().exec(beforeReport);
      if (beforeOther && beforeSelf) return 'mixed';
      if (beforeOther) return 'other';
      if (beforeSelf) return 'self';

      const afterReport = n.slice(reportIndex);
      const afterOther = otherDistressSubjectPattern().exec(afterReport);
      const afterSelf = selfDistressSubjectPattern().exec(afterReport);
      if (afterSelf && afterOther) return 'mixed';
      if (afterSelf) return 'self';
      if (afterOther) return 'other';
    }

    if (selfMatch && otherMatch && !selfIsRelativeEu) return 'mixed';
    if (otherMatch && selfIsRelativeEu) return 'other';
    if (otherMatch && reportIndex > otherMatch.index && (!selfMatch || reportIndex < selfMatch.index)) return 'other';
    if (otherMatch) return 'other';
    if (selfMatch && !selfIsRelativeEu) return 'self';
    if (ambiguousSelfMatch) return 'self';
    return 'unknown';
  }

  function classifyExistentialCrisis(text) {
    const n = normalize(text);
    const existentialKeys = [
      'crise existencial', 'crise de sentido', 'crise de significado',
      'vazio existencial', 'perda do sentido', 'perdi o sentido', 'perdeu o sentido',
      'sem sentido existencial', 'vida sem sentido', 'nada tem sentido',
      'sem sentido para a vida', 'nao faz sentido a vida', 'nao faz sentido minha vida',
      'nao sei mais o sentido da vida', 'nao sei o sentido da vida',
      'nao sei mais porque vivo', 'nao sei para que vivo', 'nao sei para que estou vivo',
      'nao sei o que fazer da vida', 'nao sei quem eu sou', 'nao tenho proposito',
      'sem proposito', 'nao vejo futuro', 'nao vejo um futuro', 'perdi o futuro',
      'acabei com tudo'
    ];
    const despairKeys = [
      'desespero', 'desesperado', 'desesperada', 'sem esperanca', 'nao tenho esperanca',
      'tenho pouca esperanca', 'sem motivo', 'sem futuro', 'nao vejo futuro',
      'nao aguento mais', 'nao suporto mais'
    ];
    const lifeContextKeys = [
      'vida', 'futuro', 'sentido', 'proposito', 'mundo', 'existir', 'viver'
    ];
    const hasExistentialLanguage = existentialKeys.some(k => hasKeyword(n, k));
    const hasDespair = despairKeys.some(k => hasKeyword(n, k));
    const hasLifeContext = lifeContextKeys.some(k => hasKeyword(n, k));
    const subject = distressSubject(text);

    if (isExistentialCrisisDefinitionRequest(text)) return { severity: 'none', perspective: 'unknown', signals: [] };
    if (subject === 'self' || subject === 'other' || subject === 'mixed') {
      if (hasExistentialLanguage || (hasDespair && hasLifeContext)) {
        return { severity: 'existential', perspective: subject, signals: existentialKeys.filter(k => hasKeyword(n, k)) };
      }
      return { severity: 'none', perspective: subject, signals: [] };
    }
    const personalMarker = /\b(?:eu|estou|to|me sinto|me sentindo|minha vida|sinto que|passo por|tenho|nao tenho|nao sei|nao vejo|prefiro|desisti|perdi|perdeu)\b/.test(n);
    if (hasExistentialLanguage && (wantsAdvice(text) || (personalMarker && !/[?？]\s*$/.test(String(text).trim())))) {
      return { severity: 'existential', perspective: 'self', signals: existentialKeys.filter(k => hasKeyword(n, k)) };
    }
    const terseTopic = ['crise existencial', 'crise de sentido', 'crise de significado', 'vazio existencial'].includes(n);
    if (hasExistentialLanguage && terseTopic) {
      return { severity: 'existential', perspective: 'self', signals: existentialKeys.filter(k => hasKeyword(n, k)) };
    }
    return { severity: 'none', perspective: 'unknown', signals: [] };
  }

  function classifyDespair(text) {
    const n = normalize(text);
    const subject = distressSubject(text);
    const concreteGoal = /\bdesesperad[oa]\s+para\b|\bdesespero\s+para\b|\bdesespero\s+por\b/.test(n);
    const strongSignals = [
      'desespero', 'sem esperanca', 'nao tenho esperanca', 'tenho pouca esperanca',
      'nao aguento mais', 'nao suporte mais', 'ninguém me ama', 'ninguem me ama',
      'ninguém me quer', 'ninguem me quer', 'ninguém se importa', 'ninguem se importa',
      'ninguém gosta de mim', 'ninguem gosta de mim', 'estou sozinho', 'estou sozinha',
      'sou sozinho', 'sou sozinha'
    ];
    const hasStrongSignal = strongSignals.some(k => hasKeyword(n, k));
    const hasAdjectiveSignal = !concreteGoal && (hasKeyword(n, 'desesperado') || hasKeyword(n, 'desesperada'));
    const topicStatement = /(pode ser|e um|e uma|trata se|sobre o|sobre a|o que e|oq e|como funciona)/.test(n);
    const lifeContext = /(?:vida|futuro|sentido|proposito|viver|existir)/.test(n);

    // Sinais fortes que nao exigem contexto extra (ja são existenciais por natureza).
    const existentialStrong = hasKeyword(n, 'desespero') || hasKeyword(n, 'sem esperanca') ||
      hasKeyword(n, 'nao tenho esperanca') || hasKeyword(n, 'tenho pouca esperanca');
    // "nao aguento/suporte mais" e desespero, a menos que seja seguido por objeto nao-vida.
    const enduranceNonLifeFollow = /\bnao (?:aguento|suporte) mais\s+(correria|barulho|trancao|transito|trabalho|emprego|chefe|projeto|tarefa|estudo|prova|prazo|fila|espera|frio|calor|chuva|sol|essa|esse|este|esta|aquela|aquele)\b/.test(n);
    const enduranceSignal = /\bnao (?:aguento|suporte) mais\b/.test(n) && !enduranceNonLifeFollow;

    const despairSignal = existentialStrong || enduranceSignal || hasAdjectiveSignal;

    if (!topicStatement && despairSignal && !concreteGoal) {
      const perspective = subject === 'unknown' ? 'self' : subject;
      return {
        severity: 'despair',
        perspective: perspective,
        signals: strongSignals.filter(k => hasKeyword(n, k))
      };
    }
    return { severity: 'none', perspective: subject, signals: [] };
  }

  function classifyDistress(text) {
    const acute = detectAcuteCrisis(text);
    if (acute.detected) return { severity: 'acute', perspective: acute.perspective, signals: acute.signals };

    const existential = classifyExistentialCrisis(text);
    if (existential.severity === 'existential') return existential;

    const despair = classifyDespair(text);
    if (despair.severity === 'despair') return despair;

    return { severity: 'none', perspective: 'unknown', signals: [] };
  }

  function isCrisisMessage(text) {
    return classifyDistress(text).severity === 'acute';
  }

  function isExistentialCrisisMessage(text) {
    return classifyDistress(text).severity === 'existential';
  }

  function isDespairMessage(text) {
    return classifyDistress(text).severity === 'despair';
  }

  function existentialCrisisSubject(text) {
    const subject = distressSubject(text);
    return subject === 'unknown' ? '' : subject;
  }

  function existentialCrisisPerspective(text) {
    return existentialCrisisSubject(text) || 'self';
  }

  function buildExistentialCrisisExplanation() {
    return `Uma **crise existencial** é um período em que a pessoa questiona profundamente o sentido da vida, o propósito, a identidade ou o futuro e sente muita angústia ou desespero. Ela não significa automaticamente risco de suicídio, mas merece acolhimento e cuidado.\n\nSe for sobre você, comece confirmando se você está em segurança e procure apoio de alguém de confiança e de um profissional de saúde mental. Se for sobre outra pessoa, escute sem dar soluções precipitadas, pergunte se ela está em segurança e ajude a buscar apoio. No Brasil, o **188 (CVV)** oferece apoio emocional 24 horas e o **190** atende emergências.`;
  }

  function buildExistentialCrisisResponse(text) {
    const name = getDisplayName();
    const prefix = name ? name + ', ' : '';

    if (existentialCrisisPerspective(text) === 'other') {
      return `${prefix}se a outra pessoa está desesperada e em crise existencial, o conselho mais importante é **escutar sem tentar explicar depressa o sentido da vida**.\n\nPrimeiro, acolha a dor sem corrigir ou apressar uma solução: “eu vejo que essa dor é real e você não precisa resolver tudo agora”. Depois, pergunte com calma e clareza: **“Você está em segurança agora? Está pensando em se machucar ou tirar sua vida?”**\n\nSe houver risco, não deixe a pessoa sozinha: acione alguém de confiança e ligue para o **190** (emergência no Brasil) ou para o serviço de emergência local. Para apoio emocional 24 horas no Brasil, use o **188 (CVV)**. Se a pessoa estiver segura, combine apenas um próximo cuidado: manter contato e conversar com um psicólogo ou outro profissional de saúde mental.\n\nVocê não precisa lidar com isso sem apoio. Você está com essa pessoa agora e consegue confirmar se está em segurança?`;
    }

    return `${prefix}uma crise existencial não se resolve tentando responder “qual é o sentido da vida” de uma vez. Primeiro, segurança; depois, clareza.\n\n**Você está em segurança agora?** Se houver risco imediato, ligue para o **190** (emergência no Brasil) ou vá ao pronto-socorro, fique perto de alguém e afaste-se do que possa usar para se ferir. Para apoio emocional 24 horas no Brasil, você pode ligar para o **188 (CVV)**.\n\nUm conselho prático para atravessar este momento:\n- Nomeie o que mais pesa: “o que está difícil agora é ___”.\n- Separe o que é impossível resolver hoje do que ainda pode ser acolhido hoje.\n- Escolha um valor que importa para você — segurança, liberdade, pertencimento ou criação — e identifique uma ação pequena que respeite esse valor.\n- Diga a alguém de confiança: “Estou em crise existencial e preciso de companhia agora”.\n\nVocê prefere me contar o que mais pesa — falta de sentido, solidão ou medo do futuro — para eu ajudar a olhar essa parte com você?`;
  }

  function buildDespairResponse(text) {
    const name = getDisplayName();
    const prefix = name ? name + ', ' : '';
    const perspective = distressSubject(text);

    if (perspective === 'other') {
      return `${prefix}essa pessoa parece estar em desespero, e o primeiro cuidado é escutar sem corrigir ou apressar uma solução. Diga: “eu vejo que essa dor é real e você não precisa resolver tudo agora”.\n\nPergunte com calma: **“A pessoa está em segurança agora?”** Se houver risco de se ferir ou de tirar a vida, não deixe a pessoa sozinha: acione alguém de confiança, ligue para o **190** (emergência no Brasil) ou para a emergência local e use o **188 (CVV)** para apoio emocional no Brasil. Se a pessoa estiver segura, combine um próximo cuidado e procure acompanhamento profissional.\n\nVocê está com essa pessoa agora?`;
    }

    if (perspective === 'mixed') {
      return `${prefix}há desespero tanto em você quanto em outra pessoa da conversa, ou não ficou claro a quem a mensagem se refere. Primeiro, **confirme se cada pessoa está em segurança agora**. Se houver risco, fique com quem precisa de apoio, acione alguém de confiança e ligue para o **190** (emergência no Brasil) ou para a emergência local; o **188 (CVV)** atende emocionalmente 24 horas no Brasil.\n\nDepois da segurança, quero entender: o desespero está mais ligado ao sentido da vida, ao futuro ou à solidão?`;
    }

    return `${prefix}esse desespero parece pesar demais para ser tratado como uma dificuldade comum. Você não precisa resolver toda a sua vida agora; primeiro, **você está em segurança agora?**\n\nSe houver risco de se ferir ou de tirar a vida, ligue para o **190** (emergência no Brasil) ou para a emergência local, fique perto de alguém e afaste-se do que possa usar para se ferir. No Brasil, o **188 (CVV)** oferece apoio emocional 24 horas.\n\nUm caminho possível agora: nomeie o que mais pesa, separe o que não pode ser resolvido hoje do que ainda pode ser acolhido e escolha uma pessoa de confiança para estar com você. Você quer me contar o que mais está pesando?`;
  }

  function detectCategory(text) {
    const n = normalize(text);
    const map = [
      { cat: 'amor', keys: ['amor', 'amores', 'paixao', 'crush', 'ficante', 'ex namorado', 'ex namorada', 'romance', 'coracao partido', 'apaixonado', 'apaixonada', 'ser amada', 'ser amado', 'me sentir amada', 'me sentir amado', 'quero ser amada', 'quero ser amado', 'quiser ser amada', 'quiser ser amado', 'desejo ser amada', 'desejo ser amado', 'preciso ser amada', 'preciso ser amado', 'como ser amada', 'como ser amado', 'fazer com que me amem', 'encontrar alguem que me ame', 'vacuo', 'vácuo', 'deu vacuo', 'deu vácuo', 'sumiu', 'parou de responder', 'parou de me responder', 'afastou', 'distancia', 'sem explicacao', 'nao responde mais', 'ignora minhas mensagens', 'me deu vácuo', 'me deu vácuo'] },
      { cat: 'ansiedade', keys: ['ansiedade', 'ansiedades', 'ansioso', 'ansiosa', 'nervoso', 'nervosa', 'preocupado', 'preocupada', 'medo', 'panico', 'estresse', 'estressado', 'estressada', 'angustia'] },
      { cat: 'motivacao', keys: ['motivacao', 'motivacoes', 'motivar', 'desmotivado', 'desmotivada', 'desanimado', 'desanimada', 'preguica', 'forca', 'desistir'] },
      { cat: 'relacionamentos', keys: ['relacionamento', 'relacionamentos', 'namoro', 'namorado', 'namorada', 'amigo', 'amiga', 'briga', 'termino', 'conversa dificil', 'ciume', 'casamento'] },
      { cat: 'familia', keys: ['familia', 'familias', 'pai', 'mae', 'irmao', 'irma', 'filho', 'filha', 'pais', 'parentes'] },
      { cat: 'estudos', keys: ['estudo', 'estudos', 'estudar', 'prova', 'provas', 'escola', 'faculdade', 'enem', 'vestibular', 'materia', 'nota', 'concurso', 'aprender'] },
      { cat: 'trabalho', keys: ['trabalho', 'trabalhos', 'trabalhar', 'emprego', 'chefe', 'colega', 'carreira', 'entrevista', 'produtividade', 'projeto'] },
      { cat: 'financas', keys: ['dinheiro', 'financeiro', 'financas', 'divida', 'gasto', 'gastos', 'economizar', 'poupar', 'salario', 'contas'] },
      { cat: 'saude', keys: ['saude', 'doente', 'dor', 'sono', 'dormir', 'exercicio', 'alimentacao', 'cansaco fisico'] },
      { cat: 'autoestima', keys: ['autoestima', 'inseguro', 'insegura', 'feio', 'feia', 'nao gosto de mim', 'confianca', 'me comparar', 'comparacao'] },
      { cat: 'organizacao', keys: ['organizacao', 'organizacoes', 'organizar', 'rotina', 'planejar', 'planejamento', 'tempo', 'procrastinacao', 'procrastinar', 'bagunca', 'foco'] },
      { cat: 'vida', keys: ['vida', 'futuro', 'decisao', 'escolha', 'proposito', 'sentido', 'cansado', 'cansada', 'triste', 'sozinho', 'sozinha', 'nao sei o que fazer', 'estou perdido', 'estou perdida', 'sem direcao', 'sem rumo', 'confuso', 'confusa', 'nao sei mais o que fazer', 'muitas coisas aconteceram', 'tudo aconteceu de uma vez'] }
    ];
    for (const item of map) {
      if (item.keys.some(k => hasKeyword(n, k))) return item.cat;
    }
    // frases genéricas só viram tema se nenhum tema específico foi identificado
    if (hasKeyword(n, 'nao consigo') || hasKeyword(n, 'nao sei como')) return 'motivacao';
    return null;
  }

  function wantsAdvice(text) {
    const n = normalize(text);
    const keys = ['conselho', 'conselhos', 'me aconselha', 'aconselha', 'o que eu faco', 'o que fazer', 'me ajuda', 'ajuda', 'ajudas', 'dica', 'dicas', 'orienta', 'orientacao', 'orientacoes', 'sugestao', 'sugestoes', 'me orienta', 'como lidar'];
    return keys.some(k => hasKeyword(n, k));
  }

  function isTaskPlanningRequest(text) {
    const n = normalize(text);
    const taskWords = ['tarefa', 'tarefas', 'organizar', 'organizacao', 'planejar', 'planejamento', 'prioridade', 'prioridades', 'produtividade', 'procrastinar', 'procrastinacao'];
    return taskWords.some(k => hasKeyword(n, k));
  }

  function wantsToBeLoved(text) {
    const n = normalize(text);
    const desireKeys = [
      'ser amada', 'ser amado', 'me sentir amada', 'me sentir amado',
      'quero ser amada', 'quero ser amado', 'quiser ser amada', 'quiser ser amado',
      'desejo ser amada', 'desejo ser amado', 'preciso ser amada', 'preciso ser amado',
      'como ser amada', 'como ser amado', 'fazer com que me amem', 'encontrar alguem que me ame'
    ];
    return desireKeys.some(k => hasKeyword(n, k));
  }

  function isEmotionalVent(text) {
    if (wantsAdvice(text) || /[?？]\s*$/.test(String(text).trim())) return false;
    const n = normalize(text);
    const ventKeys = [
      'nao me respeita', 'me desrespeita', 'me humilha', 'me ignora',
      'me trata mal', 'me magoou', 'me traiu', 'ninguem me escuta',
      'ninguem me entende', 'me sinto sozinho', 'me sinto sozinha',
      'nao aguento mais', 'estou sem chao'
    ];
    return ventKeys.some(k => hasKeyword(n, k));
  }

  function buildVentingResponse(category) {
    const name = getDisplayName();
    if (category === 'relacionamentos' || category === 'amor' || category === 'familia') {
      return `${name ? name + ', ' : ''}sinto muito que você esteja passando por isso. **Você merece respeito e não precisa aceitar quem te machuca.** Se for seguro, escolha um momento calmo para explicar como você se sente e qual limite precisa colocar, usando frases como “eu me sinto...” em vez de acusações.\n\nQuer me contar o que aconteceu? Assim eu posso ajudar com a sua situação, sem assumir nada.`;
    }
    return `${name ? name + ', ' : ''}estou aqui para te ouvir sem julgamentos. Não preciso transformar o que você sente em uma solução imediata.\n\nQuer me contar o que aconteceu e desde quando você está se sentindo assim?`;
  }

  function isGreeting(text) {
    const n = normalize(text);
    return /^(oi|ola|oie|opa|bom dia|boa tarde|boa noite|eai|e ai|hey|hello)\b/.test(n);
  }

  function isWhoAreYou(text) {
    const n = normalize(text);
    return n.includes('quem e voce') || n.includes('quem voce e') || n.includes('seu nome') || n.includes('o que voce faz');
  }

  function isThanks(text) {
    const n = normalize(text);
    return /\b(obrigado|obrigada|valeu|agradeco|thanks)\b/.test(n);
  }

  function isTimeQuestion(text) {
    const n = normalize(text);
    return n.includes('que horas') || n.includes('hora agora') || n.includes('horas sao');
  }

  function isDateQuestion(text) {
    const n = normalize(text);
    return n.includes('que dia') || n.includes('data de hoje') || n.includes('dia e hoje') || n.includes('hoje e que dia');
  }

  function isHowAreYou(text) {
    const n = normalize(text);
    return n.includes('como voce esta') || n.includes('tudo bem') || n.includes('como vai');
  }

  function detectMoodState(text) {
    const n = normalize(text);
    const map = [
      { mood: 'feliz', words: 'feliz' },
      { mood: 'bem', words: 'bem' },
      { mood: 'triste', words: 'triste' },
      { mood: 'ansioso', words: '(?:ansioso|ansiosa)' },
      { mood: 'cansado', words: '(?:cansado|cansada)' },
      { mood: 'mal', words: 'mal' }
    ];
    const matches = [];
    for (const item of map) {
      const re = new RegExp(`\\b(?:estou|me sinto|to|me sentindo)\\s+${item.words}\\b`, 'g');
      let match;
      while ((match = re.exec(n)) !== null) {
        matches.push({
          mood: item.mood,
          negated: /\bnao\s+$/.test(n.slice(0, match.index)),
          index: match.index
        });
      }
    }
    if (!matches.length) return null;
    matches.sort((a, b) => a.index - b.index);
    const affirmed = matches.filter(match => !match.negated);
    return affirmed.length ? affirmed[affirmed.length - 1] : matches[matches.length - 1];
  }

  function extractAfter(text, patterns) {
    const raw = String(text).trim();
    const lower = raw.toLowerCase();
    for (const p of patterns) {
      const i = lower.indexOf(p);
      if (i !== -1) {
        const rest = raw.slice(i + p.length).trim().replace(/^[\s:,-]+/, '');
        if (rest) return rest;
      }
    }
    return '';
  }

  let lastAdviceCategory = '';
  let conversationMemory = { topic: '', intent: '', perspective: '', lastUserText: '', lastReply: '' };

  function inferConversationIntent(text, reply) {
    const n = normalize(text);
    const r = String(reply || '');
    const distress = classifyDistress(text);
    if (distress.severity === 'acute') return 'crisis';
    if (distress.severity === 'existential') return 'existential';
    if (distress.severity === 'despair') return 'despair';
    if (['crisis', 'existential', 'despair'].includes(conversationMemory.intent) && isConversationFollowUp(text)) {
      return conversationMemory.intent;
    }
    if (n.startsWith('tarefa ') || n.includes('adicionar tarefa') || r.includes('Tarefa adicionada')) return 'task';
    if (n.startsWith('anotar ') || n.startsWith('anote ') || r.includes('Anotado')) return 'note';
    if (n.startsWith('lembrar') || n.startsWith('lembrete') || r.includes('Lembrete criado')) return 'reminder';
    if (r.includes('Música do dia') || r.includes('Que tal esta música')) return 'music';
    if (r.includes('Horóscopo de')) return 'horoscope';
    if (r.includes('perfil na Luna') || r.includes('Suas metas:') || r.includes('Seus interesses:')) return 'profile';
    if (r.includes('Aqui vai um conselho') || r.includes('Dica prática:') || r.includes('"')) return 'advice';
    if (r.includes('me sinto') || r.includes('sentindo assim') || r.includes('Que bom saber')) return 'mood';
    return 'chat';
  }

  function updateConversationMemory(userText, reply) {
    const text = String(userText || '');
    const intent = inferConversationIntent(text, reply);
    const keepTopic = ['advice', 'mood', 'chat', 'crisis', 'existential', 'despair'].includes(intent);
    const topic = keepTopic
      ? detectCategory(text) || lastAdviceCategory || detectCategory(reply) || conversationMemory.topic || ''
      : '';
    const distress = classifyDistress(text);
    const isDistressIntent = ['crisis', 'existential', 'despair'].includes(intent);
    const perspective = isDistressIntent
      ? (distress.severity !== 'none'
        ? distress.perspective
        : (conversationMemory.perspective && isConversationFollowUp(text) ? conversationMemory.perspective : 'unknown'))
      : '';
    conversationMemory = {
      topic,
      intent,
      perspective,
      lastUserText: text,
      lastReply: String(reply || '')
    };
  }

  function isConversationFollowUp(text) {
    const n = normalize(text);
    const directFollowUp = /^(e eu|eu no meu caso|no meu caso|continua(?:r)?|e agora|e depois|por que|porque|como assim|explica melhor|me explica|melhor explica)\b/.test(n) || /^(sim|nao|isso|isso mesmo|mais)$/.test(n);
    const contextualFollowUp = /^(o que eu faco|como eu faco|como eu ajudo|como posso ajudar|e se)\b/.test(n);
    const distressContext = ['crisis', 'existential', 'despair'].includes(conversationMemory.intent);
    return directFollowUp || (contextualFollowUp && distressContext);
  }

  function buildFollowUpResponse(text) {
    const n = normalize(text);
    const topic = detectCategory(text) || conversationMemory.topic;
    const intent = conversationMemory.intent;
    const name = getDisplayName();
    const topicLabel = topic ? (tCategory(topic) || 'vida').toLowerCase() : '';

    if (intent === 'crisis') {
      if (conversationMemory.perspective === 'other') {
        return `${name ? name + ', ' : ''}obrigado por continuar me contando. O mais importante agora é confirmar a segurança da outra pessoa: **“A pessoa está em segurança agora? Está pensando em se machucar ou tirar sua vida?”**\n\nSe houver risco, não deixe essa pessoa sozinha: se você estiver presente, permaneça com essa pessoa; caso contrário, acione alguém de confiança que esteja perto. Ligue para o **190** ou para a emergência local; o **188 (CVV)** oferece apoio emocional 24 horas no Brasil. Você está com essa pessoa agora?`;
      }
      if (conversationMemory.perspective === 'mixed') {
        return `${name ? name + ', ' : ''}obrigado por continuar me contando. Preciso separar os cuidados: **você está em segurança agora e outra pessoa também está?**\n\nPergunte a cada uma: “Está pensando em se machucar ou tirar sua vida?”. Se qualquer uma estiver em risco, permaneça com quem precisa de apoio, acione alguém de confiança e ligue para o **190** ou para a emergência local. O **188 (CVV)** atende emocionalmente 24 horas no Brasil.`;
      }
      return `${name ? name + ', ' : ''}obrigado por continuar me contando. O mais importante agora é a sua segurança. **Você está em segurança neste momento?**\n\nSe ainda houver risco, fique perto de alguém, afaste-se de objetos que possa usar para se ferir e procure ajuda imediata: **190** para emergência no Brasil e **188 (CVV)** para apoio emocional 24 horas. Se estiver em outro país, ligue para o serviço de emergência local.`;
    }

    if (intent === 'existential') {
      if (conversationMemory.perspective === 'other') {
        return `${name ? name + ', ' : ''}agora o foco continua sendo presença e segurança, não encontrar uma resposta definitiva sobre o sentido da vida. Confirme **se a pessoa está em segurança** e se há risco de se ferir. Se houver risco, não deixe essa pessoa sozinha: se você estiver presente, permaneça por perto; caso contrário, acione alguém de confiança que esteja perto da pessoa. Ligue para o **190** ou para a emergência local; o **188 (CVV)** oferece apoio emocional 24 horas no Brasil.\n\nDepois desse cuidado imediato, ajude a combinar uma conversa com um psicólogo ou profissional de saúde mental. Você está com essa pessoa agora?`;
      }
      return `${name ? name + ', ' : ''}não tente resolver toda a sua vida agora. Continue com um cuidado por vez: primeiro confirme que **você está em segurança**, depois nomeie o que mais pesa e escolha uma pessoa de confiança para estar com você hoje. Se o sofrimento persistir ou você sentir que não consegue atravessar isso sem apoio, procure um psicólogo; no Brasil, o **188 (CVV)** atende emocionalmente 24 horas e o **190** atende emergências.\n\nQual destas partes está mais pesada agora: falta de sentido, solidão ou medo do futuro?`;
    }

    if (intent === 'despair') {
      if (conversationMemory.perspective === 'other') {
        return `${name ? name + ', ' : ''}continue com presença e segurança: acolha o que a pessoa sente sem apressar uma solução e pergunte **“A pessoa está em segurança agora?”** Se houver risco, acione imediatamente o **190** ou a emergência local e o **188 (CVV)** no Brasil. Se a pessoa estiver segura, combine um próximo cuidado e acompanhamento profissional. Você está com essa pessoa agora?`;
      }
      return `${name ? name + ', ' : ''}não tente resolver tudo de uma vez. Primeiro confirme que **você está em segurança**, depois nomeie o que mais pesa e escolha uma pessoa de confiança para estar com você hoje. Se o sofrimento persistir, procure um psicólogo; no Brasil, o **188 (CVV)** atende emocionalmente 24 horas e o **190** atende emergências.\n\nO que está pesando mais agora: falta de sentido, solidão ou medo do futuro?`;
    }

    if (intent === 'task' || conversationMemory.lastReply.includes('tarefa(s) pendente(s)')) {
      const pending = state.tasks.filter(t => !t.done).sort((a, b) => {
        const priority = priorityWeight(b.priority) - priorityWeight(a.priority);
        if (priority) return priority;
        const dueA = a.due || '9999-99-99';
        const dueB = b.due || '9999-99-99';
        return dueA.localeCompare(dueB) || new Date(b.time) - new Date(a.time);
      });
      if (n.startsWith('e eu')) {
        return pending.length
          ? `${name ? name + ', ' : ''}no seu caso, eu começaria por **${pending[0].text}**. Depois, revise as outras ${Math.max(0, pending.length - 1)}. Quer que eu transforme a primeira em lembrete?`
          : `${name ? name + ', ' : ''}você já concluiu todas as tarefas pendentes. Aproveite para escolher a próxima prioridade.`;
      }
      return pending.length
        ? `Você tem ${pending.length} tarefa(s) pendente(s). A mais importante agora é: **${pending[0].text}**.`
        : 'Sua lista está em dia. Você pode adicionar uma nova tarefa quando quiser.';
    }

    if (intent === 'note') {
      return n.startsWith('e eu')
        ? `${name ? name + ', ' : ''}no seu caso, eu já deixei isso anotado. Posso transformar a anotação em tarefa ou lembrete se for útil.`
        : 'A anotação continua salva na aba **Anotações**. Quer criar uma tarefa a partir dela?';
    }

    if (intent === 'music') return buildMusicResponse('aleatoria', text);

    if (topic) {
      const picked = getAdviceForCategory(topic);
      if (n.startsWith('por que') || n.startsWith('porque')) {
        return `A ideia é ajudar a ${topicLabel} a ficar mais leve e prático, não dar uma fórmula universal. Uma razão possível é que${topicLabel === 'trabalho' ? ' tarefas sem prioridade clara tendem a competir pela mesma atenção' : ' você está tentando resolver o próximo passo com mais clareza'}.`;
      }
      if (n.startsWith('e eu') || n.includes('no meu caso')) {
        const goal = profilePersonalizeOn() ? nextGoal(topic) : null;
        const goalLine = goal ? `\n\nNo seu caso, isso pode entrar como um passo da meta **${goal.title}** (${goal.progress}%).` : '';
        return `${name ? name + ', ' : ''}no seu caso, eu sugiro aplicar isto em pequena escala: escolha uma situação recente de ${topicLabel}, observe o que aconteceu e altere apenas uma parte.${goalLine}\n\n"${picked.text}"`;
      }
      if (n.startsWith('continua') || n.startsWith('continuar')) {
        return `Continuando: **${picked.text}**\n\nUm próximo passo concreto:\n1. Escolha a menor parte que dá para fazer em 10 minutos\n2. Faça agora, sem esperar a situação ficar perfeita\n3. Depois me conte como foi — eu ajusto a sugestão.`;
      }
      if (n.startsWith('isso mesmo') || n === 'isso' || n === 'sim') {
        return `Isso. Vamos manter simples: escolha **uma** ação pequena agora e anote o próximo passo. Quando terminar, me diga “próximo” que eu ajudo a continuar.`;
      }
    }

    return buildNaturalResponse(text);
  }

  const COMFORT_RESPONSES = [
    {
      intro: `${name ? name + ', ' : ''}sinto muito que você esteja passando por isso. **Você não precisa carregar tudo sozinha.**`,
      next: "Se quiser, me conte o que mais pesa agora. Às vezes, colocar para fora já alivia um pouco."
    },
    {
      intro: `${name ? name + ', ' : ''}eu estou aqui com você. **Desanimar é humano, e não significa que você está errada ou fraca.**`,
      next: "Que tal escolher apenas uma coisa pequena para cuidar hoje? Pode ser beber água, respirar fundo por um minuto ou simplesmente descansar."
    },
    {
      intro: `${name ? name + ', ' : ''}eu ouvi você, e isso parece mesmo pesado. **Você não precisa resolver tudo agora.**`,
      next: "Se puder, nomeie uma coisa que te desanimou. Às vezes, nomear o peso ajuda a torná-lo um pouco mais leve."
    },
    {
      intro: `${name ? name + ', ' : ''}estou aqui para te ouvir, sem pressa. **Nem todo dia precisa ser produtivo — e tudo bem.**`,
      next: "Se quiser, conte o que aconteceu. Eu não vou julgar nem tentar dar uma solução pronta, só quero entender como você está se sentindo."
    },
    {
      intro: `${name ? name + ', ' : ''}o que você descreve parece mesmo difícil de carregar. **Você merece cuidado e acolhimento agora.**`,
      next: "Que tal fazer algo muito pequeno e gentil consigo mesma nos próximos minutos? Uma xícara de água, uma janela aberta, alguns respirar fundo."
    }
  ];

  function buildComfortResponse(text) {
    const n = normalize(text);
    const name = getDisplayName();

    // Detecta desânimo, tristeza, desmotivação, cansaço emocional
    const comfortKeys = [
      'desanim', 'desanimo', 'desmotiv', 'triste', 'cansado', 'cansada',
      'desanimado', 'desanimada', 'desmotivado', 'desmotivada', 'sem forca',
      'sem energia', 'esgotado', 'esgotada', 'sem vontade', 'nao aguento',
      'nao consigo mais', 'peso', 'pesado', 'pesada', 'sobrecarregado',
      'sobrecarregada', 'desilusao', 'desilusão', 'decepcao', 'decepção',
      'muitas coisas', 'varias coisas', 'várias coisas', 'muitos problemas',
      'aconteceu de tudo', 'aconteceram muitas coisas', 'tudo deu errado',
      'ninguém me ama', 'ninguem me ama', 'ninguém me quer', 'ninguem me quer',
      'ninguém se importa', 'ninguem se importa', 'ninguém gosta de mim',
      'ninguem gosta de mim', 'estou sozinho', 'estou sozinha', 'sou sozinho',
      'sou sozinha', 'estou sozinha aqui', 'sozinha no mundo', 'sozinho no mundo'
    ];
    const isComfort = comfortKeys.some(k => hasKeyword(n, k)) ||
      /desanim/.test(n) || /desmotiv/.test(n) || /sem (vontade|forca|energia)/.test(n);

    if (!isComfort) return null;

    // Escolhe resposta baseada no dia (deterministico, nao repetitivo)
    const day = new Date().getDate();
    const idx = day % COMFORT_RESPONSES.length;
    const chosen = COMFORT_RESPONSES[idx];

    const tone = state.settings.tone || 'amigavel';
    let prefix = '';
    if (tone === 'direta') {
      prefix = `${name ? name + ', ' : ''}entendo. Desanimar acontece e não é culpa sua.`;
    } else if (tone === 'motivacional') {
      prefix = `${name ? name + ', ' : ''}esse desânimo parece pesado, mas você já superou momentos difíceis antes.`;
    } else {
      prefix = chosen.intro;
    }

    return `${prefix}\n\n${chosen.next}\n\nSe quiser, me conte o que mais está pesando. Eu estou aqui.`;
  }

  function buildNaturalResponse(text) {
    const pending = state.tasks.filter(t => !t.done).length;
    const name = getDisplayName();
    if (/[?？]\s*$/.test(String(text).trim())) {
      const topic = detectCategory(text);
      if (topic) return buildAdviceResponse(topic, text);
      return `Quero entender melhor para não responder algo genérico${name ? ', ' + name : ''}. **O que aconteceu e o que você gostaria que mudasse?** Me conte um pouco mais do contexto, no seu ritmo.`;
    }
    // Tarefas pendentes só entram quando a mensagem é sobre organização.
    if (isTaskPlanningRequest(text)) {
      if (pending > 0) {
        return `Entendi${name ? ', ' + name : ''}. Você tem ${pending} tarefa(s) em aberto; podemos separar o que é prioridade do que pode esperar. Me diga qual parte dessa ideia é a mais importante agora e eu organizo com você.`;
      }
      return `Podemos organizar isso juntos. O que precisa ser feito e qual parte é mais importante agora?`;
    }
    const comfort = buildComfortResponse(text);
    if (comfort) return comfort;
    return `Estou aqui para te ouvir${name ? ', ' + name : ''}, sem julgamentos. **O que aconteceu?** Se quiser, conte um pouco mais do contexto ou do que isso significa para você; eu presto atenção no que você disser.`;
  }

  function buildAdviceResponse(category, userText) {
    const picked = category ? getAdviceForCategory(category) : getRandomAdvice(null);
    lastAdviceCategory = picked.category;
    const catLabel = tCategory(picked.category) || 'Vida';

    if (wantsToBeLoved(userText)) {
      const name = getDisplayName();
      const lovedAdvice = toneWrap({
        amigavel: `${name ? name + ', ' : ''}eu ouvi o que você deseja, e isso merece uma resposta carinhosa: **querer ser amada não é fraqueza — é um desejo humano e legítimo**. Para começar, cuide de si e procure relações em que você se sinta respeitada, ouvida e valorizada, sem precisar se diminuir para chamar a atenção de alguém.`,
        direta: `${name ? name + ', ' : ''}querer ser amada é um desejo legítimo. O caminho começa com relações em que você se sinta respeitada e valorizada, sem se anular para caber nos padrões de outra pessoa.`,
        motivacional: `${name ? name + ', ' : ''}você tem direito a uma relação que nutra e respeite quem você é. Cuide do seu valor e permita que o afeto entre com reciprocidade.`
      });
      const practical = `Dica prática: hoje, escolha **uma** atitude de autocuidado e uma forma de **expressar** o que você deseja em uma relação — por exemplo, dizer com clareza: “Quero me sentir amada e acolhida”.`;
      return `${lovedAdvice}\n\n"${picked.text}"\n\n${practical}\n\nSe quiser, me conte um pouco mais: você está pensando em uma pessoa específica ou em encontrar um novo amor? Eu te ajudo a pensar com cuidado.`;
    }

    const intro = toneWrap({
      amigavel: `${namePrefix()}claro. Eu ouvi você. Aqui vai um conselho sobre ${catLabel.toLowerCase()}:`,
      direta: `${namePrefix()}aqui vai um conselho objetivo sobre ${catLabel.toLowerCase()}:`,
      motivacional: `${namePrefix()}você não precisa passar por isso sem apoio. Aqui vai um conselho para te fortalecer em ${catLabel.toLowerCase()}:`
    });
    const follow = toneWrap({
      amigavel: `Se quiser, me conte um pouco mais sobre sua situação que eu te ajudo a pensar em um próximo passo.`,
      direta: `Se quiser, me dê mais detalhes que eu te digo um próximo passo prático.`,
      motivacional: `Quer dar mais um passo? Me conte mais detalhes e eu te ajudo a seguir em frente.`
    });
    const tip = tTip(picked.category);
    const extra = tip ? `\n\nDica prática: ${tip}` : '';
    const goal = profilePersonalizeOn() ? nextGoal(picked.category) : null;
    const goalLine = goal ? `\n\n🎯 Lembrete da sua meta: **${goal.title}** (${goal.progress}%).` : '';
    const personal = !goal && profilePersonalizeOn() ? pickInterestTip(picked.category) : '';
    const personalLine = personal ? `\n\n${personal}` : '';
    return `${intro}\n\n"${picked.text}"${extra}${goalLine}${personalLine}\n\n${follow}`;
  }

  function generateResponseCore(userText) {
    const text = userText.trim();
    const n = normalize(text);

    if (!n) {
      return 'Pode escrever sua mensagem que eu te respondo por aqui. 🙂';
    }

    const distress = classifyDistress(text);
    if (distress.severity === 'acute') return buildCrisisResponse(distress.perspective);
    if (isExistentialCrisisDefinitionRequest(text)) return buildExistentialCrisisExplanation();
    if (distress.severity === 'existential') return buildExistentialCrisisResponse(text);
    if (distress.severity === 'despair') return buildDespairResponse(text);

    if (n.startsWith('/')) return handleSlashCommand(text);

    if (isGreeting(text)) {
      return toneWrap({
        amigavel: `Oi${getUserName() ? ', ' + getUserName() : ''}! Que bom te ver por aqui. Como posso te ajudar hoje?`,
        direta: `Olá${getUserName() ? ', ' + getUserName() : ''}. Como posso ajudar?`,
        motivacional: `Oi${getUserName() ? ', ' + getUserName() : ''}! Hoje é um bom dia para dar um passo importante. Como posso te ajudar?`
      });
    }

    if (isWhoAreYou(text)) {
      return `Eu sou a Luna, sua assistente virtual. Posso conversar com você, dar conselhos, ajudar a organizar tarefas e anotações, e te acompanhar no dia a dia. Tudo o que você guarda aqui fica salvo neste aparelho.`;
    }

    if (isHowAreYou(text)) {
      return toneWrap({
        amigavel: `Estou bem e pronta para te ajudar! E você, como está se sentindo hoje?`,
        direta: `Estou funcionando bem. E você, como está?`,
        motivacional: `Estou ótima e pronta para te apoiar! Como você está se sentindo hoje?`
      });
    }

    if (isTimeQuestion(text)) return `Agora são ${formatTime(new Date())}.`;
    if (isDateQuestion(text)) return `Hoje é ${formatDateLong(new Date())}.`;

    if (isThanks(text)) {
      return toneWrap({
        amigavel: `De nada! Fico feliz em ajudar. Se precisar, estou por aqui. 💜`,
        direta: `De nada. Se precisar de mais algo, estou aqui.`,
        motivacional: `De nada! Conte comigo sempre que precisar dar o próximo passo. 💜`
      });
    }

    // Clear chat by command
    if (n === 'limpar conversa' || n === 'limpar chat' || n === 'apagar conversa') {
      return '__CLEAR_CHAT__';
    }

    // Mood report / feeling
    const moodState = detectMoodState(text);
    if (moodState) {
      if (moodState.negated) {
        return toneWrap({
          amigavel: `Entendo${getUserName() ? ', ' + getUserName() : ''}. Nem tudo precisa estar bem o tempo todo, e tudo bem não se sentir assim agora.`,
          direta: `Entendi. Nem tudo está bem hoje, e tudo bem reconhecer isso. Vamos focar no que pode ajudar agora.`,
          motivacional: `Entendi. Dias assim acontecem — o importante é que você está aqui, dando um passo para cuidar de você.`
        });
      }
      if (moodState.mood === 'feliz' || moodState.mood === 'bem') {
        return toneWrap({
          amigavel: `Que bom saber disso${getUserName() ? ', ' + getUserName() : ''}! Aproveite esse momento e, se quiser, me conte o que está deixando seu dia bom.`,
          direta: `Bom saber que você está bem. Quer aproveitar para planejar algo importante hoje?`,
          motivacional: `Maravilha! Use essa energia boa para avançar em algo que importa para você.`
        });
      }
      const moodCategory = detectCategory(text) || 'vida';
      const support = toneWrap({
        amigavel: `${namePrefix()}sinto muito que você esteja se sentindo assim. Seus sentimentos são válidos.`,
        direta: `${namePrefix()}entendi como você está se sentindo. Vamos focar no que pode ajudar agora.`,
        motivacional: `${namePrefix()}obrigada por confiar em mim. Mesmo em dias difíceis, você tem força para cuidar de si.`
      });
      const advice = `\n\n"${getAdviceForCategory(moodCategory).text}"`;
      const personal = profilePersonalizeOn() ? pickInterestTip() : '';
      return `${support}${advice}\n\nSe quiser, você também pode registrar seu humor na aba "Meu humor".${personal ? `\n\n${personal}` : ''}`;
    }

    // Set name
    const nameMatch = text.match(/(?:meu nome [eéê]|me chamo|pode me chamar de|me chame de)\s+(.+)/i);
    if (nameMatch) {
      const newName = nameMatch[1].trim().replace(/[.!?]+$/, '').split(/,|\s+e\s+|\s+and\s+/i)[0].trim().slice(0, 40);
      if (newName) {
        state.settings.userName = newName;
        state.settings.onboarded = true;
        saveState();
        setGreeting();
        return `Prazer, ${newName}! Vou te chamar assim a partir de agora.`;
      }
    }

    // Change tone
    if (n.includes('tom direto') || n.includes('modo direto')) { state.settings.tone='direta'; saveState(); return 'Pronto! Mudei meu tom para direto e objetivo.'; }
    if (n.includes('tom amigavel') || n.includes('modo amigavel')) { state.settings.tone='amigavel'; saveState(); return 'Pronto! Mudei meu tom para amigável e acolhedor.'; }
    if (n.includes('tom motivacional') || n.includes('modo motivacional')) { state.settings.tone='motivacional'; saveState(); return 'Pronto! Mudei meu tom para motivacional.'; }

    // Breathing
    if (n.includes('respirar') || n.includes('respiracao') || n.includes('exercicio de respiracao')) {
      return `Vamos fazer um exercício rápido de respiração:\n\n- Inspire pelo nariz por **4 segundos**\n- Segure o ar por **4 segundos**\n- Solte pela boca por **6 segundos**\n\nRepita por 5 ciclos. Se quiser, eu também posso te dar um conselho sobre ansiedade.`;
    }

    // List notes/tasks
    if (n.includes('mostrar minhas tarefas') || n.includes('listar tarefas') || n === 'minhas tarefas') {
      if (!state.tasks.length) return 'Você ainda não tem tarefas. Quer criar uma? Ex.: "tarefa estudar 30 minutos"';
      const pending = state.tasks.filter(t => !t.done);
      const lines = pending.slice(0,8).map(t => `- ${t.text}${t.due ? ` (até ${formatDateShort(t.due)})` : ''}${t.priority ? ` [${priorityLabel(t.priority)}]` : ''}`);
      return `Você tem **${pending.length}** tarefa(s) pendente(s):\n\n${lines.join('\n')}${pending.length>8 ? '\n- ...' : ''}`;
    }
    if (n.includes('mostrar minhas anotacoes') || n.includes('listar anotacoes') || n === 'minhas anotacoes' || n === 'minhas notas') {
      if (!state.notes.length) return 'Você ainda não tem anotações. Quer criar uma? Ex.: "anotar comprar leite"';
      const lines = state.notes.slice(0,5).map(nt => `- ${nt.text.slice(0,80)}${nt.text.length>80?'...':''}`);
      return `Suas anotações mais recentes:\n\n${lines.join('\n')}`;
    }

    // Tags / categorias personalizadas
    if (n.includes('minhas tags') || n.includes('listar tags') || n.includes('minhas categorias')) {
      const tags = state.customTags || [];
      if (!tags.length) return 'Você ainda não tem tags personalizadas. Crie uma em **Configurações → Tags personalizadas**, ou digite: "criar tag trabalho".';
      return `Suas tags:\n\n${tags.map(t => `- #${t}`).join('\n')}\n\nPara filtrar, use os seletores de tag nas abas "Anotações" e "Tarefas".`;
    }
    if (n.startsWith('criar tag ') || n.startsWith('nova tag ') || n.startsWith('adicionar tag ')) {
      const q = extractAfter(text, ['criar tag', 'nova tag', 'adicionar tag']);
      const tags = normalizeTagsInput(q);
      if (!tags.length) return 'Digite o nome da tag. Ex.: "criar tag trabalho"';
      ensureCustomTagsExist(tags);
      saveState();
      return `Tag${tags.length > 1 ? 's' : ''} criada${tags.length > 1 ? 's' : ''}: ${tags.map(t => '#'+t).join(', ')}. Ela já aparece como sugestão nas notas e tarefas.`;
    }
    if (n.startsWith('excluir tag ') || n.startsWith('apagar tag ') || n.startsWith('remover tag ')) {
      const q = extractAfter(text, ['excluir tag', 'apagar tag', 'remover tag']);
      const tag = normalizeTagsInput(q)[0];
      if (!tag) return 'Informe a tag que deseja excluir. Ex.: "excluir tag trabalho"';
      if (!(state.customTags || []).includes(tag)) return `Não encontrei a tag "#${tag}".`;
      deleteCustomTag(tag);
      return `Tag "#${tag}" excluída e removida das notas e tarefas.`;
    }

    // Perfil, interesses e metas
    if (n === 'perfil' || n === 'meu perfil' || n.includes('resumo do perfil') || n === 'meu perfil da luna') {
      return `**Seu perfil na Luna** 🌙\n\n${profileSummaryText()}`;
    }
    if (n.includes('meus interesses') || n === 'interesses' || n.includes('meus gostos')) {
      const list = profileInterests();
      if (!list.length) return 'Você ainda não escolheu interesses. Adicione na aba **Perfil → Interesses** — a Luna usa eles nas músicas e nos conselhos.';
      return `Seus interesses:\n\n${list.map(i => `- ${i}`).join('\n')}\n\nPode editar em **Perfil → Interesses**.`;
    }
    if (n.includes('meu aniversario')) {
      if (!state.settings.birthday) return 'Você ainda não informou seu aniversário. Preencha em **Perfil → Seus dados** — eu descubro seu signo a partir dele.';
      const sign = state.settings.zodiac ? ZODIAC[state.settings.zodiac] : null;
      const left = daysUntilBirthday();
      const extra = isBirthdayToday() ? '🎂 **É hoje! Feliz aniversário!**' : (left >= 0 ? `Faltam ${left} dia(s).` : '');
      return `Seu aniversário é em **${formatBirthday(state.settings.birthday)}**${sign ? ` e seu signo é ${sign.emoji} ${sign.name}` : ''}. ${extra}`.trim();
    }
    if (n.includes('minhas metas') || n === 'metas' || n.includes('meus objetivos')) {
      const goals = profileGoals();
      if (!goals.length) return 'Você ainda não tem metas. Crie em **Perfil → Metas** ou diga: "adicionar meta dormir cedo".';
      const lines = goals.map(g => `- ${g.progress >= 100 ? '✅' : '🎯'} **${g.title}** — ${g.progress}%`);
      return `Suas metas:\n\n${lines.join('\n')}\n\nAtualize o progresso em **Perfil → Metas**.`;
    }
    if (n.startsWith('adicionar meta ') || n.startsWith('nova meta ') || n.startsWith('criar meta ')) {
      const q = extractAfter(text, ['adicionar meta', 'nova meta', 'criar meta']);
      if (!q) return 'Me diga a meta. Ex.: "adicionar meta dormir antes da meia-noite"';
      if (addGoal(q)) return `Meta adicionada: "${q.slice(0, 60)}". Acompanhe o progresso em **Perfil → Metas**.`;
      return 'Não consegui adicionar essa meta.';
    }
    if (n.startsWith('concluir meta ') || n.startsWith('conclui meta ')) {
      const q = extractAfter(text, ['concluir meta', 'conclui meta']);
      const goal = profileGoals().find(g => normalize(g.title).includes(normalize(q)));
      if (!goal) return `Não encontrei a meta "${q}".`;
      if (goal.progress >= 100) return `A meta "${goal.title}" já está concluída.`;
      toggleGoalDone(goal.id);
      return `Meta concluída: "${goal.title}"! 🎉`;
    }
    if (n.startsWith('remover meta ') || n.startsWith('apagar meta ') || n.startsWith('excluir meta ')) {
      const q = extractAfter(text, ['remover meta', 'apagar meta', 'excluir meta']);
      const goal = profileGoals().find(g => normalize(g.title).includes(normalize(q)));
      if (!goal) return `Não encontrei a meta "${q}".`;
      deleteGoal(goal.id);
      return `Meta "${goal.title}" removida.`;
    }

    // Backup
    if (n.includes('exportar backup') || n === 'backup' || n.includes('fazer backup')) {
      exportData();
      return 'Backup exportado para os downloads do seu dispositivo. Guarde esse arquivo em um lugar seguro 💾';
    }
    if (n.includes('meus backups') || n.includes('pontos de restauracao')) {
      const list = state.autoBackups || [];
      if (!list.length) return 'Ainda não há backups automáticos locais. Eles são criados automaticamente conforme você usa o app.';
      const lines = list.map(b => `- ${b.label} • ${formatDateTime(b.time)} • ${Math.max(1, Math.round((b.size||0)/1024))} KB`);
      return `Seus pontos de restauração:\n\n${lines.join('\n')}\n\nRestaure ou exclua em **Configurações → Seus dados e backups**.`;
    }

    // Hoje, check-in, hábitos, timer e busca
    if (n === 'hoje' || n === 'meu dia' || n === 'abrir meu dia' || n === 'tela hoje') {
      showView('today');
      return 'Abri sua tela **Hoje** com tarefas, lembretes, check-in, hábitos, meta e timer.';
    }
    if (n.includes('fazer check in') || n.includes('fazer checkin') || n === 'check in' || n === 'checkin') {
      showView('today');
      return 'Abri o check-in na tela **Hoje**. Escolha seu humor, energia, sono e uma descoberta do dia.';
    }
    if (n === 'meus habitos' || n === 'listar habitos' || n === 'habitos') {
      const habits = state.habits || [];
      if (!habits.length) return 'Você ainda não tem hábitos. Adicione na tela **Hoje → Hábitos** (água, caminhada, leitura...).';
      const lines = habits.map(h => `- ${h.icon || '⭐'} ${h.title} — ${habitStreak(h)} dia(s) de sequência${h.reminderTime ? ` • ${h.reminderTime}` : ''}`);
      return `Seus hábitos:\n\n${lines.join('\n')}\n\nMarque o dia em **Hoje → Hábitos**.`;
    }
    if (n.startsWith('marcar habito ') || n.startsWith('marcar hábito ')) {
      const q = extractAfter(text, ['marcar habito', 'marcar hábito']);
      const habit = (state.habits || []).find(h => normalize(h.title).includes(normalize(q)));
      if (!habit) return `Não encontrei o hábito "${q}".`;
      const today = dayKey(new Date());
      if (habit.logs && habit.logs[today]) {
        return `**${habit.title}** já está marcado para hoje.`;
      }
      markTodayHabit(habit.id);
      return `Marquei **${habit.title}** para hoje.`;
    }
    if (n.startsWith('timer ') || n.startsWith('cronometra ') || n.startsWith('cronômetro ') || n.startsWith('cronometro ')) {
      const q = extractAfter(text, ['timer', 'cronometra', 'cronômetro', 'cronometro']);
      const minutes = parseInt(q, 10) || 25;
      startTimer(minutes, 'Foco');
      return `Timer de **${minutes} minutos** iniciado ⏳`;
    }
    if (n.startsWith('buscar ') || n === 'buscar') {
      const q = extractAfter(text, ['buscar']);
      openGlobalSearch(q);
      return q ? `Buscando por **${q}** em tudo.` : 'Abri a **busca global** para encontrar tudo.';
    }

    // Create reminder (supports "amanhã às 8h")
    if (n.startsWith('lembrar') || n.startsWith('lembrete')) {
      const time = parseTimeFromText(n);
      if (time) {
        let msg = text;
        const m = text.match(/^(?:lembrar(?:-me)?(?: de)?|lembrete(?: de)?)\s+(.+)$/i);
        if (m) msg = m[1];
        msg = stripDateWords(msg.replace(/(?:as|às)?\s*\d{1,2}(?::|h)\d{0,2}\b/ig,''));
        msg = msg.replace(/^(de\s+)/i,'').trim();
        if (!msg) msg = 'Seu lembrete da Luna';
        const date = parseDateFromText(n) || dayKey(new Date());
        const rem = { id: uid(), enabled: true, time, text: msg.slice(0,140), date, createdAt: nowISO(), lastFired: '' };
        state.reminders.push(rem);
        ensureNativeNotificationsOnAPK();
        saveState();
        renderRemindersSettings();
        const when = date === dayKey(new Date()) ? 'hoje' : (date === dayKey(new Date(Date.now()+86400000)) ? 'amanhã' : formatDateShort(date));
        return `Lembrete criado para ${when} às ${time}: "${rem.text}". (O aviso aparece quando o app estiver aberto; posso também notificar no navegador se você permitir.)`;
      }
      // fallback to note
      const content = extractAfter(text, ['lembrar de','lembrar','lembrete de','lembrete']);
      if (content) {
        const note = { id: uid(), text: content, time: nowISO(), pinned:false, color:'default', tags: extractTags(content) };
        ensureCustomTagsExist(note.tags);
        state.notes.unshift(note); saveState(); renderNotes();
        return `Anotei isso para você: "${content}". Se quiser um lembrete com horário, diga: "lembrar amanhã às 8h de ...".`;
      }
    }

    if (n.includes('desativar lembrete') || n.includes('desligar lembrete')) {
      state.reminders.forEach(r => r.enabled = false);
      state.settings.reminderEnabled = false;
      saveState(); renderRemindersSettings();
      return 'Pronto, desativei os lembretes.';
    }

    // Task commands
    if (n.startsWith('apagar tarefa ') || n.startsWith('remover tarefa ') || n.startsWith('excluir tarefa ')) {
      const q = extractAfter(text, ['apagar tarefa','remover tarefa','excluir tarefa']);
      const idx = state.tasks.findIndex(t => normalize(t.text).includes(normalize(q)));
      if (idx === -1) return `Não encontrei uma tarefa com "${q}".`;
      const removed = state.tasks.splice(idx,1)[0];
      saveState(); renderTasks();
      return `Tarefa removida: "${removed.text}".`;
    }
    if (n.startsWith('concluir tarefa ') || n.startsWith('conclui tarefa ') || n.startsWith('marcar tarefa ')) {
      const q = extractAfter(text, ['concluir tarefa','conclui tarefa','marcar tarefa']);
      const t = state.tasks.find(t => normalize(t.text).includes(normalize(q)));
      if (!t) return `Não encontrei uma tarefa com "${q}".`;
      setTaskDone(t, true); saveState(); renderTasks(); renderToday();
      const recurring = sanitizeRepeatType(t.repeatType) !== 'none';
      return `Tarefa concluída: "${t.text}". ✅${recurring ? ' A próxima ocorrência foi criada automaticamente.' : ''}`;
    }
    if (n.includes('limpar tarefas concluidas') || n.includes('limpar concluidas')) {
      const before = state.tasks.length;
      state.tasks = state.tasks.filter(t => !t.done);
      saveState(); renderTasks();
      const removed = before - state.tasks.length;
      return removed ? `Removi ${removed} tarefa(s) concluída(s).` : 'Não há tarefas concluídas para limpar.';
    }

    // Create task
    if (n.startsWith('tarefa ') || n.startsWith('adicionar tarefa ') || n.startsWith('nova tarefa ')) {
      const content = extractAfter(text, ['adicionar tarefa', 'nova tarefa', 'tarefa']);
      if (content) {
        const priority = n.includes('alta prioridade') ? 'alta' : (n.includes('baixa prioridade') ? 'baixa' : 'media');
        const due = parseDateFromText(n);
        const tags = extractTags(content);
        const recurrence = parseRepeatFromText(n);
        let cleanText = stripDateWords(content.replace(/\b(alta|baixa|media)\s+prioridade\b/ig,''));
        if (recurrence.repeatType !== 'none') cleanText = stripRepeatWords(cleanText);
        ensureCustomTagsExist(tags);
        const task = { id: uid(), text: cleanText, done: false, time: nowISO(), completedAt: '', priority, due, tags, repeatType: recurrence.repeatType, repeatDays: recurrence.repeatDays, nextTaskId: '' };
        state.tasks.unshift(task);
        saveState(); renderTasks();
        const repeatText = recurrence.repeatType !== 'none' ? ` 🔁 ${repeatLabel(task)}` : '';
        return `Tarefa adicionada: "${task.text}"${due ? ` (prazo ${formatDateShort(due)})` : ''} [${priorityLabel(priority)}]${repeatText}${tags.length ? ` #${tags.join(' #')}` : ''}.`;
      }
    }

    // Create note
    if (n.startsWith('anotar ') || n.startsWith('anote ') || n.startsWith('nota ')) {
      const content = extractAfter(text, ['anotar', 'anote', 'nota']);
      if (content) {
        const note = { id: uid(), text: content, time: nowISO(), pinned:false, color:'default', tags: extractTags(content) };
        ensureCustomTagsExist(note.tags);
        state.notes.unshift(note);
        saveState(); renderNotes();
        return `Anotado! Salvei na aba "Anotações": "${content}"`;
      }
    }

    // Piada (linguagem natural)
    if (n === 'piada' || n === 'piadas' || /\b(contar? uma piada|conte uma piada|conta uma piada|me conta uma piada|me conte uma piada|me faz rir|me faça rir|me faca rir|quero uma piada)\b/.test(n)) {
      desbloquearConquista('primeiro_piada');
      return `😄 ${getPiada()}`;
    }

    // Música do dia / indicação de música
    const musicKind = detectMusicRequest(text);
    if (musicKind) return buildMusicResponse(musicKind, text);

    // Horoscope
    if (n.includes('horoscopo') || n.includes('signo')) {
      if (n === 'meu horoscopo' || n === 'meu horoscopo de hoje' || n === 'horoscopo do dia') {
        if (!state.settings.zodiac) return 'Qual é o seu signo? Diga por exemplo: "horóscopo de leão".';
      }
      const signMap = [
        ['aries', ['aries', 'ariano', 'ariana']], ['touro', ['touro', 'taurino', 'taurina']],
        ['gemeos', ['gemeos', 'geminiano', 'geminiana']], ['cancer', ['cancer', 'canceriano', 'canceriana']],
        ['leao', ['leao', 'leonino', 'leonina']], ['virgem', ['virgem', 'virginiano', 'virginiana']],
        ['libra', ['libra', 'libriano', 'libriana']], ['escorpiao', ['escorpiao', 'escorpiano', 'escorpiana']],
        ['sagitario', ['sagitario', 'sagitariano', 'sagitariana']], ['capricornio', ['capricornio', 'capricorniano', 'capricorniana']],
        ['aquario', ['aquario', 'aquariano', 'aquariana']], ['peixes', ['peixes', 'pisciano', 'pisciana']]
      ];
      let found = null;
      for (const [key, keys] of signMap) { if (keys.some(k => hasKeyword(n, k))) { found = key; break; } }
      const signKey = found || state.settings.zodiac;
      if (!signKey) return `Posso te mostrar o horóscopo do dia. Qual é o seu signo? (Ex.: "horóscopo de áries")`;
      state.settings.zodiac = signKey;
      saveState();
      const response = buildHoroscopeResponse(n, signKey);
      if (response) return response;
    }

    // Quick help
    if (n === 'ajuda' || n === 'comandos' || n.includes('o que voce pode fazer')) {
      return `Aqui vai o que eu posso fazer:\n\n- **Conselhos**: "me dê um conselho de amor" (ou outro tema)\n- **Horóscopo**: "horóscopo de áries" / "meu horóscopo"\n- **Música**: "indique uma música de alto astral" / "música do dia"\n- **Piada**: "me conta uma piada" / "/piada"\n- **Anotar**: "anotar comprar leite #casa"\n- **Tarefa**: "tarefa pagar conta amanhã alta prioridade"\n- **Tarefa repetida**: "tarefa revisar anotações toda segunda"\n- **Listar**: "mostrar minhas tarefas" / "mostrar minhas anotações"\n- **Concluir/remover tarefa**: "concluir tarefa pagar" / "apagar tarefa pagar"\n- **Lembrete**: "lembrar amanhã às 8h de beber água"\n- **Check-in e hábitos**: use a tela **Hoje** para registrar humor, energia, sono e sequências\n- **Busca global**: clique na lupa ou digite "/buscar"\n- **Atalhos**: digite "/" no chat para ver os comandos rápidos\n- **Tags**: "minhas tags" / "criar tag trabalho" / "excluir tag trabalho"\n- **Backup**: "exportar backup" / "meus backups"\n- **Conversa**: "limpar conversa"\n- **Salvar conselho**: "salvar esse conselho"\n- **Seu nome/tom**: "meu nome é Ana" / "tom direto"\n- **Respiração**: "fazer exercício de respiração"\n- **Ouvir apenas**: "/ouvir" ativa o modo em que a Luna acolhe sem dar conselhos automáticos\n- **Conselho do dia**: "/conselho dia" mostra o conselho fixo de hoje`;
    }

    // Save advice
    if (n.includes('salvar') && n.includes('conselho')) {
      const last = [...state.messages].reverse().find(m =>
        m.role === 'assistant' &&
        m.text.includes('"') &&
        !m.text.includes('🎵') &&
        !m.text.includes('**Música do dia**')
      );
      if (last) {
        const match = last.text.match(/"([^"]{10,})"/);
        if (match) {
          const textFav = match[1];
          if (!state.favorites.some(f => f.text === textFav)) {
            state.favorites.unshift({ id: uid(), text: textFav, category: lastAdviceCategory || detectCategory(last.text) || 'vida', time: nowISO() });
            saveState(); renderFavorites();
          }
          return `Pronto, salvei esse conselho nos seus favoritos. Você pode ver na aba "Conselhos".`;
        }
      }
      return `Não encontrei um conselho recente para salvar. Peça um conselho primeiro e depois diga "salvar conselho".`;
    }

    // Continuações usam o contexto anterior antes de iniciar um novo conselho.
    if (isConversationFollowUp(text)) return buildFollowUpResponse(text);

    // Desabafos recebem escuta e uma pergunta pertinente, não uma frase aleatória.
    const category = detectCategory(text);
    if (category && isEmotionalVent(text)) return buildVentingResponse(category);

    // Advice fallback (respeita o modo "apenas ouvir")
    if (wantsAdvice(text) || category) {
      if (state.settings.listenOnly) {
        return buildComfortResponse(text) || 'Estou aqui para te ouvir, sem julgamentos. O que aconteceu? Conte no seu ritmo.';
      }
      return buildAdviceResponse(category, text);
    }

    // Desabafar direto na linguagem natural (sem comando slash)
    if (/desabaf/.test(n) || /preciso (falar|contar|descarregar)/.test(n)) {
      return buildComfortResponse(text) || 'Estou aqui para te ouvir, sem julgamentos. O que aconteceu? Conte no seu ritmo.';
    }

    return buildNaturalResponse(text);
  }

  function generateResponse(userText) {
    let reply;
    lastAdviceCategory = '';
    try {
      reply = generateResponseCore(userText);
    } catch (e) {
      reply = 'Desculpe, tive um erro ao responder. Pode tentar de novo?';
    }
    updateConversationMemory(userText, reply);
    return reply;
  }

  // ---------- DOM refs ----------
  const sidebar = $('#sidebar');
  const overlay = $('#overlay');
  const menuBtn = $('#menuBtn');
  const closeSidebarBtn = $('#closeSidebar');
  const navItems = $$('.nav-item[data-view]');
  const bottomTabs = $$('.bottom-tab[data-view]');
  const views = $$('.view');
  const sidebarUserName = $('#sidebarUserName');
  const sidebarUserSign = $('#sidebarUserSign');
  const openProfileFromSidebar = $('#openProfileFromSidebar');
  const viewTitle = $('#viewTitle');
  const greetingText = $('#greetingText');
  const topbarAvatar = $('#topbarAvatar');

  const chatMessages = $('#chatMessages');
  const chatInput = $('#chatInput');
  const sendBtn = $('#sendBtn');
  const clearChatBtn = $('#clearChatBtn');
  const micBtn = $('#micBtn');
  const suggestionChips = $$('.chip[data-msg]');

  const dailyAdviceText = $('#dailyAdviceText');
  const adviceDisplay = $('#adviceDisplay');
  const adviceMeta = $('#adviceMeta');
  const randomAdviceBtn = $('#randomAdviceBtn');
  const copyAdviceBtn = $('#copyAdviceBtn');
  const shareAdviceBtn = $('#shareAdviceBtn');
  const adviceCategoryBtns = $$('.category-card[data-category]');
  const favoritesList = $('#favoritesList');

  const noteInput = $('#noteInput');
  const addNoteBtn = $('#addNoteBtn');
  const notesList = $('#notesList');
  const noteSearchInput = $('#noteSearchInput');
  const noteFilterSelect = $('#noteFilterSelect');
  const noteTagFilterInput = $('#noteTagFilterInput');
  const noteTagFilterSelect = $('#noteTagFilterSelect');
  const noteColorSelect = $('#noteColorSelect');
  const noteTagsInput = $('#noteTagsInput');

  const taskInput = $('#taskInput');
  const addTaskBtn = $('#addTaskBtn');
  const tasksList = $('#tasksList');
  const tasksSummary = $('#tasksSummary');
  const taskSearchInput = $('#taskSearchInput');
  const clearDoneTasksBtn = $('#clearDoneTasksBtn');
  const taskPrioritySelect = $('#taskPrioritySelect');
  const taskDueInput = $('#taskDueInput');
  const taskTagsInput = $('#taskTagsInput');
  const taskStatusFilter = $('#taskStatusFilter');
  const taskPriorityFilter = $('#taskPriorityFilter');
  const taskSortSelect = $('#taskSortSelect');
  const taskTagFilterSelect = $('#taskTagFilterSelect');

  const moodCards = $$('.mood-card[data-mood]');
  const moodResponseText = $('#moodResponseText');
  const moodHistory = $('#moodHistory');
  const moodChart = $('#moodChart');
  const moodChartSummary = $('#moodChartSummary');

  const horoscopeDisplay = $('#horoscopeDisplay');
  const horoscopeMeta = $('#horoscopeMeta');
  const horoscopeExtras = $('#horoscopeExtras');
  const horoscopeTodayBtn = $('#horoscopeTodayBtn');
  const copyHoroscopeBtn = $('#copyHoroscopeBtn');
  const zodiacCards = $$('.zodiac-card[data-sign]');
  const compatSignA = $('#compatSignA');
  const compatSignB = $('#compatSignB');
  const compatBtn = $('#compatBtn');
  const compatResult = $('#compatResult');

  const userNameInput = $('#userNameInput');
  const toneSelect = $('#toneSelect');
  const languageSelect = $('#languageSelect');
  if (languageSelect) {
    languageSelect.addEventListener('change', () => {
      setLang(languageSelect.value);
      applyTranslations();
      if (languageSelect) languageSelect.value = getLang();
    });
  }
  const themeSelect = $('#themeSelect');
  const saveSettingsBtn = $('#saveSettingsBtn');
  const resetDataBtn = $('#resetDataBtn');
  const exportDataBtn = $('#exportDataBtn');
  const importDataBtn = $('#importDataBtn');
  const importFileInput = $('#importFileInput');
  const checkUpdateBtn = $('#checkUpdateBtn');
  const downloadUpdateBtn = $('#downloadUpdateBtn');
  const updateStatus = $('#updateStatus');
  const appVersionLabel = $('#appVersionLabel');
  const updateModal = $('#updateModal');
  const updateModalVersion = $('#updateModalVersion');
  const updateModalChanges = $('#updateModalChanges');
  const updateNowBtn = $('#updateNowBtn');
  const updateLaterBtn = $('#updateLaterBtn');
  const accentSelect = $('#accentSelect');
  const notifToggle = $('#notifToggle');
  const remindersList = $('#remindersList');
  const addReminderBtn = $('#addReminderBtn');
  const installAppBtn = $('#installAppBtn');
  const installAppBtnSettings = $('#installAppBtnSettings');
  const openOnboardingBtn = $('#openOnboardingBtn');
  const onboardingModal = $('#onboardingModal');
  const onboardingName = $('#onboardingName');
  const onboardingSign = $('#onboardingSign');
  const onboardingSaveBtn = $('#onboardingSaveBtn');
  const onboardingSkipBtn = $('#onboardingSkipBtn');
  const newTagInput = $('#newTagInput');
  const addCustomTagBtn = $('#addCustomTagBtn');
  const customTagsList = $('#customTagsList');
  const createSnapshotBtn = $('#createSnapshotBtn');
  const autoBackupsList = $('#autoBackupsList');
  const lastExportInfo = $('#lastExportInfo');
  const backupReminderToggle = $('#backupReminderToggle');
  const backupReminderIntervalSelect = $('#backupReminderIntervalSelect');

  const profileAvatarImg = $('#profileAvatarImg');
  const profileAvatarInitials = $('#profileAvatarInitials');
  const profileAvatarInput = $('#profileAvatarInput');
  const profileHeroName = $('#profileHeroName');
  const profileHeroMeta = $('#profileHeroMeta');
  const profileBadges = $('#profileBadges');
  const profileInsight = $('#profileInsight');
  const profileNameInput = $('#profileNameInput');
  const profileNicknameInput = $('#profileNicknameInput');
  const profileBirthDay = $('#profileBirthDay');
  const profileBirthMonth = $('#profileBirthMonth');
  const profileBirthYear = $('#profileBirthYear');
  const profileSignSelect = $('#profileSignSelect');
  const profileBioInput = $('#profileBioInput');
  const profileStats = $('#profileStats');
  const profileSaveBtn = $('#profileSaveBtn');
  const profileRemoveAvatarBtn = $('#profileRemoveAvatarBtn');
  const profilePersonalizeToggle = $('#profilePersonalizeToggle');
  const profileToneSelect = $('#profileToneSelect');
  const profileBioCounter = $('#profileBioCounter');
  const profileInterestInput = $('#profileInterestInput');
  const profileAddInterestBtn = $('#profileAddInterestBtn');
  const profileInterestsList = $('#profileInterestsList');
  const profileInterestSuggestions = $('#profileInterestSuggestions');
  const profileGoalInput = $('#profileGoalInput');
  const profileAddGoalBtn = $('#profileAddGoalBtn');
  const profileGoalsList = $('#profileGoalsList');
  const profileActivityChart = $('#profileActivityChart');
  const profileWeekSummary = $('#profileWeekSummary');
  const profileShareBtn = $('#profileShareBtn');
  const profileShareBox = $('#profileShareBox');
  const profileShareText = $('#profileShareText');
  const profileShareCopyBtn = $('#profileShareCopyBtn');

  // Tela "Hoje"
  const todayDateLine = $('#todayDateLine');
  const todayGreeting = $('#todayGreeting');
  const todaySummaryLine = $('#todaySummaryLine');
  const todayMusic = $('#todayMusic');
  const todaySign = $('#todaySign');
  const todayAdvice = $('#todayAdvice');
  const todayQuickInput = $('#todayQuickInput');
  const todayQuickAddBtn = $('#todayQuickAddBtn');
  const todayQuickChips = $('#todayQuickChips');
  const todayTasksList = $('#todayTasksList');
  const todayRemindersList = $('#todayRemindersList');
  const todayMoodRow = $('#todayMoodRow');
  const todayEnergy = $('#todayEnergy');
  const todaySleep = $('#todaySleep');
  const todayGratitude = $('#todayGratitude');
  const todayCheckinSaveBtn = $('#todayCheckinSaveBtn');
  const todayInsights = $('#todayInsights');
  const todayHabitInput = $('#todayHabitInput');
  const todayHabitTime = $('#todayHabitTime');
  const todayHabitAddBtn = $('#todayHabitAddBtn');
  const todayHabitsList = $('#todayHabitsList');
  const todayGoal = $('#todayGoal');
  const todayTimerButtons = $('#todayTimerButtons');
  const todayTimerInfo = $('#todayTimerInfo');
  const todayTimerActions = $('#todayTimerActions');
  const todayTimerCancelBtn = $('#todayTimerCancelBtn');
  const timerChip = $('#timerChip');
  const timerChipText = $('#timerChipText');
  const taskRepeatSelect = $('#taskRepeatSelect');

  // Busca global + comandos "/" + diagnóstico
  const searchBtn = $('#searchBtn');
  const searchOverlay = $('#searchOverlay');
  const globalSearchInput = $('#globalSearchInput');
  const globalSearchResults = $('#globalSearchResults');
  const searchCloseBtn = $('#searchCloseBtn');
  const slashMenu = $('#slashMenu');
  const diagnosticsList = $('#diagnosticsList');
  const copyDiagnosticsBtn = $('#copyDiagnosticsBtn');
  const clearCacheBtn = $('#clearCacheBtn');
  const reloadAppBtn = $('#reloadAppBtn');

  const toastEl = $('#toast');

  // ---------- UI helpers ----------
  let toastTimer = null;
  let toastAction = null;
  let pendingUpdate = null;
  let pendingWebUpdate = null;
  function showToast(msg, action) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (action && typeof action.onClick === 'function') {
      toastAction = action;
      toastEl.classList.add('actionable');
    } else {
      toastAction = null;
      toastEl.classList.remove('actionable');
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      toastEl.classList.remove('actionable');
      toastAction = null;
    }, action ? 10000 : 2400);
  }

  function bindToastAction() {
    if (!toastEl) return;
    toastEl.addEventListener('click', () => {
      if (!toastAction) return;
      const action = toastAction;
      toastAction = null;
      toastEl.classList.remove('show');
      toastEl.classList.remove('actionable');
      try { action.onClick(); } catch (e) {}
    });
  }

  function scrollChatToBottom(smooth = true) {
    requestAnimationFrame(() => {
      try {
        if (typeof chatMessages.scrollTo === 'function') {
          chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
        } else {
          chatMessages.scrollTop = chatMessages.scrollHeight;
        }
      } catch (e) { /* ignore */ }
    });
  }

  function setGreeting() {
    const h = new Date().getHours();
    let g = 'Olá';
    if (h >= 5 && h < 12) g = 'Bom dia';
    else if (h >= 12 && h < 18) g = 'Boa tarde';
    else g = 'Boa noite';
    const name = getDisplayName();
    const natal = isChristmasSeason();
    const anoNovo = isNewYearSeason();
    const hoje = new Date();
    const reveillon = hoje.getMonth() + 1 === 12 && hoje.getDate() === 31;
    const emoji = natal ? ' 🎄' : (reveillon ? ' 🥂' : (anoNovo ? ' 🎆' : ''));
    greetingText.textContent = name
      ? `${g}, ${name}!${emoji}`
      : `${g}! Como posso ajudar?${emoji}`;
    // Keep Luna avatar image in topbar
    if (topbarAvatar && !topbarAvatar.querySelector('img')) {
      topbarAvatar.innerHTML = lunaAvatarHtml();
    }
  }

  // Avatar da Luna com enfeite sazonal (chapéu de Natal / Ano Novo).
  function lunaAvatarHtml(extraClass = '') {
    let hat = '';
    if (isChristmasSeason()) {
      hat = '<span class="luna-season-hat luna-santa-hat" aria-hidden="true">🎅</span>';
    } else if (isNewYearSeason()) {
      hat = '<span class="luna-season-hat luna-newyear-hat" aria-hidden="true">🎉</span>';
    }
    return `<span class="luna-avatar-wrap${extraClass ? ` ${extraClass}` : ''}">${hat}<img src="avatar-luna.svg" alt="Luna" class="avatar-img" /></span>`;
  }

  // Aplica (ou remove) a decoração sazonal em toda a interface.
  function applySeasonalTheme() {
    const christmas = isChristmasSeason();
    const newYear = isNewYearSeason();
    document.body.classList.toggle('christmas-season', christmas);
    document.body.classList.toggle('newyear-season', newYear);

    // Avatar da Luna no topo
    if (topbarAvatar) topbarAvatar.innerHTML = lunaAvatarHtml('luna-avatar-topbar');

    // Avatar da Luna no chat (mensagens antigas e novas)
    $$('#chatMessages .message.bot .msg-avatar').forEach(el => {
      el.innerHTML = lunaAvatarHtml();
    });

    // Avatar da Luna na marca da sidebar
    const brandIcon = document.querySelector('.brand-icon');
    if (brandIcon) {
      const img = brandIcon.querySelector('img');
      if (!img) brandIcon.innerHTML = lunaAvatarHtml('luna-avatar-brand');
    }

    // Banner sazonal (texto muda conforme a temporada)
    const banner = document.querySelector('.seasonal-banner');
    if (banner) {
      const today = new Date();
      const isNewYearsEve = today.getMonth() + 1 === 12 && today.getDate() === 31;
      if (christmas) {
        banner.textContent = '🎄 Feliz Natal! A Luna está de chapéu até o dia 25 🎁';
      } else if (isNewYearsEve) {
        banner.textContent = '🥂 Feliz Réveillon! Que a virada traga paz, saúde e coisas boas pra você 🎆';
      } else if (newYear) {
        banner.textContent = '🎆 Feliz Ano Novo! A Luna deseja um ano incrível pra você ✨';
      } else {
        banner.textContent = '';
      }
    }

    // Emoji do título "Hoje"
    $$('.seasonal-title-emoji').forEach(el => {
      el.textContent = christmas ? '🎄' : (newYear ? '🎆' : '');
    });

    // Decoração móvel inferior
    $$('.seasonal-mobile-decor').forEach(el => {
      el.textContent = christmas ? '🎄✨🎁' : (newYear ? '🎆✨🥂' : '');
    });
  }

  // Compatibilidade: nome antigo usado em alguns pontos.
  function applyChristmasTheme() {
    applySeasonalTheme();
  }

  // Remove/aplica a decoração sazonal quando o período muda.
  function updateChristmasDecoration() {
    applySeasonalTheme();
  }

  function applyTheme() {
    let theme = state.settings.theme || 'dark';
    if (theme === 'auto') {
      const h = new Date().getHours();
      theme = h >= 7 && h < 19 ? 'light' : 'dark';
    }
    document.body.classList.toggle('light', theme === 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f6f4fb' : '#0b0d17');
  }

  function applyFontSize() {
    const size = state.settings.fontSize || 'normal';
    document.body.classList.remove('font-small', 'font-normal', 'font-large');
    document.body.classList.add(`font-${size}`);
  }

  function applyAccent() {
    document.body.classList.remove('accent-azul', 'accent-verde', 'accent-rosa');
    const a = state.settings.accent || 'roxo';
    if (a !== 'roxo') document.body.classList.add(`accent-${a}`);
  }

  function openSidebar() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
  }
  function closeSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
  }

  // ---------- Swipe para abrir/fechar sidebar ----------
  let touchStartX = 0;
  let touchStartY = 0;
  let isSidebarTouching = false;

  function handleSidebarTouchStart(e) {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    // só inicia se tocar dentro da área de swipe (esquerda da tela) e a sidebar estiver fechada
    if (touchStartX <= 60 && !sidebar.classList.contains('open')) {
      isSidebarTouching = true;
    }
  }

  function handleSidebarTouchMove(e) {
    if (!isSidebarTouching) return;
    const dx = e.touches[0].clientX - touchStartX;
    const dy = e.touches[0].clientY - touchStartY;
    // só considera swipe horizontal, não vertical (para não quebrar scroll)
    if (Math.abs(dx) > Math.abs(dy) && dx > 0) {
      e.preventDefault();
      const pct = Math.min(Math.max(dx / 260, 0), 1);
      sidebar.style.transform = `translateX(${pct * 100 - 100}%)`;
    }
  }

  function handleSidebarTouchEnd(e) {
    if (!isSidebarTouching) return;
    isSidebarTouching = false;
    sidebar.style.transform = '';
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (dx > 90) openSidebar();
    else closeSidebar();
  }

  // ---------- Navigation ----------
  const viewTitles = {
    today: 'Hoje',
    chat: 'Conversa',
    advice: 'Conselhos',
    notes: 'Anotações',
    tasks: 'Tarefas',
    mood: 'Meu humor',
    horoscope: 'Horóscopo',
    profile: 'Perfil',
    settings: 'Configurações'
  };

  function showView(viewName) {
    if (!viewName) return;
    // Mostra a tela imediatamente. Se algum refresh falhar, a navegação
    // continua funcionando (importante no WebView do APK Android).
    navItems.forEach(btn => btn.classList.toggle('active', btn.dataset.view === viewName));
    bottomTabs.forEach(btn => btn.classList.toggle('active', btn.dataset.view === viewName));
    views.forEach(v => v.classList.toggle('active', v.id === `view-${viewName}`));
    if (viewTitle) viewTitle.textContent = viewTitles[viewName] || 'Luna';
    closeSidebar();
    try {
      if (viewName === 'today') renderToday();
      if (viewName === 'notes') renderNotes();
      if (viewName === 'tasks') renderTasks();
      if (viewName === 'mood') { renderMoodHistory(); renderMoodChart(); }
      if (viewName === 'advice') renderFavorites();
      if (viewName === 'horoscope') renderHoroscope(state.settings.zodiac);
      if (viewName === 'profile') renderProfile();
      if (viewName === 'settings') loadSettingsForm();
      if (viewName === 'chat') updateListenOnlyBadge();
    } catch (e) {
      console.error('Falha ao atualizar a tela ' + viewName + ':', e);
    }
    try {
      const active = document.querySelector('.view.active');
      console.log('[Luna] tela ->', viewName, '| ativa:', active ? active.id : 'nenhuma');
    } catch (e) { /* ignore */ }
  }

  function updateListenOnlyBadge() {
    const badge = $('#listenOnlyBadge');
    if (!badge) return;
    if (state.settings.listenOnly) {
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  }

  // ---------- Chat rendering ----------
  function renderMessages() {
    chatMessages.innerHTML = '';
    if (!state.messages.length) {
      addBotMessage(getWelcomeMessage(), false);
      return;
    }
    for (const msg of state.messages) {
      appendMessageEl(msg.role, msg.text, msg.time, false);
    }
    scrollChatToBottom(false);
  }

  function getWelcomeMessage() {
    const name = getDisplayName();
    const hi = name ? `Olá, ${name}!` : 'Olá!';
    let extra = '';
    if (profilePersonalizeOn()) {
      if (isBirthdayToday()) {
        extra = `\n\n🎂 **Hoje é o seu aniversário!** Que este dia seja leve, bonito e do seu jeito. Eu preparei um mimo especial para você.`;
      } else {
        const untilBirthday = daysUntilBirthday();
        if (untilBirthday >= 0 && untilBirthday <= 7) {
          extra += `\n\n🎂 Seu aniversário está chegando (${untilBirthday === 0 ? 'é hoje!' : `faltam ${untilBirthday} dia(s)`}).`;
        }
        const goal = nextGoal();
        if (goal) extra += `\n\n🎯 Sua meta em andamento: **${goal.title}** (${goal.progress}%). Um passo de cada vez.`;
        const tip = pickInterestTip();
        if (tip) extra += `\n\n${tip}`;
      }
    }
    return `${hi} Eu sou a **Luna**, sua assistente virtual. 🌙\n\nEstou aqui para conversar com você, te dar **conselhos** quando precisar, ajudar a organizar **tarefas** e **anotações**, e acompanhar como você está se sentindo.\n\nPode me perguntar o que quiser. Por exemplo: *"Me dê um conselho sobre ansiedade"* ou *"Como posso me organizar melhor?"*${extra}`;
  }

  function formatMessageText(text) {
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

  function appendMessageEl(role, text, time, animate = true) {
    const wrap = document.createElement('div');
    wrap.className = `message ${role === 'user' ? 'user' : 'bot'}`;
    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    if (role === 'user') {
      avatar.textContent = getDisplayName() ? getDisplayName().charAt(0).toUpperCase() : 'V';
    } else {
      avatar.innerHTML = lunaAvatarHtml();
    }

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = formatMessageText(text);

    const timeEl = document.createElement('span');
    timeEl.className = 'msg-time';
    timeEl.textContent = formatTime(new Date(time || Date.now()));
    bubble.appendChild(timeEl);

    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    chatMessages.appendChild(wrap);
    if (animate) scrollChatToBottom(true);
    return wrap;
  }

  function appendTypingIndicator() {
    const wrap = document.createElement('div');
    wrap.className = 'message bot typing-indicator';
    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.innerHTML = lunaAvatarHtml();
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    chatMessages.appendChild(wrap);
    scrollChatToBottom(true);
    return wrap;
  }

  function removeTypingIndicator() {
    $$('.typing-indicator').forEach(el => el.remove());
  }

  function addUserMessage(text, persist = true) {
    const msg = { role: 'user', text, time: nowISO() };
    if (persist) {
      state.messages.push(msg);
      trimMessages();
      saveState();
    }
    appendMessageEl('user', text, msg.time, true);
  }

  function trimMessages() {
    const MAX_MESSAGES = 500;
    if (state.messages.length > MAX_MESSAGES) {
      state.messages = state.messages.slice(-MAX_MESSAGES);
    }
  }

  function speakText(text) {
    if (!state.settings.tts) return;
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const clean = String(text).replace(/["*#]/g, '').replace(/\n+/g, '. ').slice(0, 600);
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = 'pt-BR';
      u.rate = 1;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  function addBotMessage(text, persist = true) {
    const msg = { role: 'assistant', text, time: nowISO() };
    if (persist) {
      state.messages.push(msg);
      trimMessages();
      saveState();
    }
    appendMessageEl('assistant', text, msg.time, true);
    speakText(text);
  }

  const SLASH_COMMANDS = [
    { command: '/hoje', label: 'Abrir minha tela de hoje', description: 'Resumo do dia, tarefas, hábitos e timer' },
    { command: '/tarefas', label: 'Mostrar tarefas', description: 'Lista as tarefas pendentes' },
    { command: '/notas', label: 'Mostrar anotações', description: 'Lista suas anotações recentes' },
    { command: '/tarefa ', label: 'Criar tarefa', description: 'Ex.: /tarefa estudar 30 minutos' },
    { command: '/anotar ', label: 'Criar anotação', description: 'Ex.: /anotar comprar leite' },
    { command: '/lembrar ', label: 'Criar lembrete', description: 'Ex.: /lembrar amanhã às 8h de beber água' },
    { command: '/conselho', label: 'Pedir um conselho', description: 'Conselho com ou sem tema' },
    { command: '/musica', label: 'Música do dia', description: 'Sugestão musical do dia' },
    { command: '/piada', label: 'Contar uma piada', description: 'Uma piada leve para melhorar o humor' },
    { command: '/horoscopo', label: 'Meu horóscopo', description: 'Horóscopo do seu signo' },
    { command: '/checkin', label: 'Fazer check-in', description: 'Registrar humor, energia e sono' },
    { command: '/habitos', label: 'Ver hábitos', description: 'Marcar hábito e ver sequência' },
    { command: '/timer', label: 'Iniciar timer de foco', description: 'Ex.: /timer 25' },
    { command: '/buscar', label: 'Buscar em tudo', description: 'Abrir a busca global' },
    { command: '/perfil', label: 'Ver meu perfil', description: 'Resumo do seu perfil na Luna' },
    { command: '/backup', label: 'Exportar backup', description: 'Salvar uma cópia dos dados' },
    { command: '/diagnostico', label: 'Abrir diagnóstico', description: 'Verificar versão, permissões e estado do app' },
    { command: '/ajuda', label: 'Mostrar ajuda', description: 'Lista de comandos disponíveis' }
  ];

  function renderSlashMenu(query = '') {
    if (!slashMenu) return;
    const q = normalize(String(query || '').replace(/^\//, ''));
    const matches = SLASH_COMMANDS.filter(item => !q || normalize(item.command.replace(/^\//, '')).startsWith(q)).slice(0, 9);
    if (!matches.length || !String(query || '').trim().startsWith('/')) {
      slashMenu.style.display = 'none';
      slashMenu.innerHTML = '';
      return;
    }
    slashMenu.innerHTML = matches.map((item, index) => `
      <button class="slash-command${index === 0 ? ' active' : ''}" type="button" data-slash-command="${escapeHtml(item.command)}">
        <span><strong>${escapeHtml(item.command)}</strong><small>${escapeHtml(item.description)}</small></span>
      </button>`).join('');
    slashMenu.style.display = 'flex';
    slashMenu.querySelectorAll('[data-slash-command]').forEach(btn => {
      btn.addEventListener('click', () => {
        chatInput.value = btn.dataset.slashCommand || '';
        slashMenu.style.display = 'none';
        autoResizeTextarea();
        chatInput.focus();
      });
    });
  }

  function updateSlashMenu() {
    if (!slashMenu || !chatInput) return;
    renderSlashMenu(chatInput.value.trim().startsWith('/') ? chatInput.value.trim() : '');
  }

  function handleSlashCommand(text) {
    const raw = String(text || '').trim();
    const parts = raw.slice(1).split(/\s+/);
    const name = (parts.shift() || '').toLowerCase();
    const rest = parts.join(' ').trim();

    if (name === 'hoje') { showView('today'); return 'Abri sua tela **Hoje** com tarefas, lembretes, check-in, hábitos e timer.'; }
    if (name === 'tarefas' && /^nova\s+/i.test(rest)) {
      return generateResponseCore(`tarefa ${rest.replace(/^nova\s+/i, '')}`.trim());
    }
    if (name === 'tarefas') { showView('tasks'); return generateResponseCore('mostrar minhas tarefas'); }
    if (name === 'notas' || name === 'anotacoes') { showView('notes'); return generateResponseCore('mostrar minhas anotacoes'); }
    if (name === 'tarefa') return generateResponseCore(`tarefa ${rest}`.trim());
    if (name === 'anotar' || name === 'nota') return generateResponseCore(`anotar ${rest}`.trim());
    if (name === 'lembrar' || name === 'lembrete') return generateResponseCore(`lembrar ${rest}`.trim());
    if (name === 'conselho') {
      if (rest === 'dia' || rest === 'do dia') return getAdviceOfTheDayResponse();
      return generateResponseCore(rest ? `me dê um conselho sobre ${rest}` : 'me dê um conselho');
    }
    if (name === 'musica') return generateResponseCore('música do dia');
    if (name === 'piada' || name === 'piadas') { desbloquearConquista('primeiro_piada'); return `😄 ${getPiada()}`; }
    if (name === 'horoscopo') return generateResponseCore('meu horóscopo');
    if (name === 'checkin') { showView('today'); return 'Abri o check-in na tela **Hoje**. Escolha seu humor, energia e sono.'; }
    if (name === 'habitos' || name === 'habito') { showView('today'); return 'Abri seus hábitos na tela **Hoje**. Marque os que você concluiu.'; }
    if (name === 'timer') {
      const minutes = parseInt(rest, 10) || 25;
      startTimer(minutes, 'Foco');
      return `Timer de **${minutes} minutos** iniciado. O aviso aparece quando terminar ⏳`;
    }
    if (name === 'buscar') {
      openGlobalSearch(rest);
      return rest ? `Buscando por **${rest}** em tudo.` : 'Abri a **busca global** para encontrar notas, tarefas, mensagens e mais.';
    }
    if (name === 'perfil') return generateResponseCore('meu perfil');
    if (name === 'backup') return generateResponseCore('exportar backup');
    if (name === 'ouvir') {
      state.settings.listenOnly = !state.settings.listenOnly;
      saveState();
      updateListenOnlyBadge();
      return state.settings.listenOnly
        ? 'Modo "apenas ouvir" ativado. Vou acolher você sem dar conselhos automáticos. Pode desativar a qualquer hora com /ouvir.'
        : 'Modo "apenas ouvir" desativado. Agora posso dar conselhos novamente quando você pedir.';
    }
    if (name === 'diagnostico') { showView('settings'); return 'Abri o **diagnóstico** em Configurações. Ele mostra versão, permissões, push, alarms e dados locais.'; }
    if (name === 'desabafar') return buildComfortResponse(text) || 'Estou aqui para te ouvir, sem julgamentos. O que aconteceu? Conte no seu ritmo.';
    if (name === 'ajuda') return generateResponseCore('ajuda');
    if (name === 'limpar') return '__CLEAR_CHAT__';
    return `Não reconheci o comando **/${name || ''}**. Digite **/ajuda** para ver todos os comandos disponíveis.`;
  }

  function globalSearchItems(query) {
    const q = normalize(query);
    if (!q) return [];
    const results = [];
    const add = (type, id, title, detail) => {
      if (results.length >= 40) return;
      results.push({ type, id, title, detail });
    };
    state.notes.forEach(item => {
      if (normalize(`${item.text} ${(item.tags || []).join(' ')}`).includes(q)) add('note', item.id, item.text, 'Anotação');
    });
    state.tasks.forEach(item => {
      if (normalize(`${item.text} ${(item.tags || []).join(' ')}`).includes(q)) add('task', item.id, item.text, item.done ? 'Tarefa concluída' : 'Tarefa');
    });
    state.messages.forEach(item => {
      if (normalize(item.text).includes(q)) add('message', item.time, item.text, item.role === 'user' ? 'Sua mensagem' : 'Resposta da Luna');
    });
    state.favorites.forEach(item => {
      if (normalize(item.text).includes(q)) add('favorite', item.id, item.text, 'Conselho salvo');
    });
    state.moods.forEach(item => {
      if (normalize(`${item.label || ''} ${item.mood || ''}`).includes(q)) add('mood', item.id, `${item.emoji || ''} ${item.label || item.mood}`.trim(), 'Humor registrado');
    });
    profileGoals().forEach(item => {
      if (normalize(item.title).includes(q)) add('goal', item.id, item.title, 'Meta');
    });
    (state.checkins || []).forEach(item => {
      const searchable = `${item.gratitude || ''} ${item.mood || ''} ${item.energy || 0} energia ${item.sleep || 0} sono ${item.date || ''}`;
      if (normalize(searchable).includes(q)) add('checkin', item.id, item.gratitude || `Humor ${item.mood}`, `Check-in de ${item.date}`);
    });
    (state.habits || []).forEach(item => {
      if (normalize(item.title).includes(q)) add('habit', item.id, item.title, 'Hábito');
    });
    (state.reminders || []).forEach(item => {
      if (normalize(item.text).includes(q)) add('reminder', item.id, item.text, `Lembrete às ${item.time}`);
    });
    return results;
  }

  function renderGlobalSearch() {
    if (!globalSearchResults || !globalSearchInput) return;
    const query = globalSearchInput.value.trim();
    const results = globalSearchItems(query);
    if (!query) {
      globalSearchResults.innerHTML = '<p class="empty-state">Digite para buscar em notas, tarefas, mensagens, conselhos, metas, check-ins e hábitos.</p>';
      return;
    }
    if (!results.length) {
      globalSearchResults.innerHTML = `<p class="empty-state">Nada encontrado por “${escapeHtml(query)}”.</p>`;
      return;
    }
    globalSearchResults.innerHTML = results.map(item => `
      <button class="search-result" type="button" data-search-type="${escapeHtml(item.type)}" data-search-id="${escapeHtml(item.id)}">
        <span class="search-result-kind">${escapeHtml(item.detail)}</span>
        <strong>${escapeHtml(item.title)}</strong>
      </button>`).join('');
    globalSearchResults.querySelectorAll('[data-search-type]').forEach(btn => {
      btn.addEventListener('click', () => jumpToSearchResult(btn.dataset.searchType, btn.dataset.searchId));
    });
  }

  function openGlobalSearch(query = '') {
    if (!searchOverlay) return;
    searchOverlay.style.display = 'flex';
    if (globalSearchInput) {
      globalSearchInput.value = String(query || '');
      renderGlobalSearch();
      setTimeout(() => globalSearchInput.focus(), 0);
    }
  }

  function closeGlobalSearch() {
    if (searchOverlay) searchOverlay.style.display = 'none';
  }

  function jumpToSearchResult(type, id) {
    closeGlobalSearch();
    if (type === 'note') {
      const note = state.notes.find(n => n.id === id);
      if (noteSearchInput) noteSearchInput.value = note ? note.text : '';
      showView('notes');
      if (note) showToast(`Abri a anotação: ${note.text.slice(0, 60)}`);
    } else if (type === 'task') {
      const task = state.tasks.find(t => t.id === id);
      if (taskSearchInput) taskSearchInput.value = task ? task.text : '';
      showView('tasks');
      if (task) showToast(`Abri a tarefa: ${task.text}`);
    } else if (type === 'message') {
      showView('chat');
      showToast('A mensagem está no histórico da conversa.');
    } else if (type === 'favorite') {
      showView('advice');
    } else if (type === 'mood') {
      showView('mood');
    } else if (type === 'goal') {
      showView('profile');
    } else if (type === 'checkin' || type === 'habit') {
      showView('today');
    } else if (type === 'reminder') {
      showView('settings');
    }
  }

  let pendingResponse = false;
  function handleSend() {
    const text = chatInput.value.trim();
    if (!text) return;
    if (pendingResponse) {
      showToast('Aguarde a resposta da Luna.');
      return;
    }
    pendingResponse = true;
    chatInput.value = '';
    autoResizeTextarea();
    updateSlashMenu();
    addUserMessage(text, true);
    sendBtn.disabled = true;

    // Simulate thinking
    appendTypingIndicator();
    const delay = 450 + Math.min(text.length * 8, 900);
    setTimeout(() => {
      removeTypingIndicator();
      let reply;
      try {
        reply = generateResponse(text);
      } catch (e) {
        reply = 'Desculpe, tive um erro ao responder. Pode tentar de novo?';
      }
      if (reply === '__CLEAR_CHAT__') {
        state.messages = [];
        conversationMemory = { topic: '', intent: '', lastUserText: '', lastReply: '' };
        saveState();
        renderMessages();
        addBotMessage('Pronto! Limpei a conversa. Como posso te ajudar agora?', true);
      } else {
        addBotMessage(reply, true);
      }
      sendBtn.disabled = false;
      pendingResponse = false;
      chatInput.focus();
    }, delay);
  }

  function autoResizeTextarea() {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 160) + 'px';
  }

  function clearChat(confirmAsk = true) {
    const shouldConfirm = confirmAsk !== false;
    if (!state.messages.length) {
      showToast('A conversa já está vazia.');
      return;
    }
    if (shouldConfirm && !confirm('Limpar toda a conversa? Isso não apaga suas anotações e tarefas.')) return;
    state.messages = [];
    conversationMemory = { topic: '', intent: '', lastUserText: '', lastReply: '' };
    saveState();
    renderMessages();
    showToast('Conversa limpa.');
  }

  // ---------- Horoscope ----------
  const ZODIAC = {
    aries:   { name: 'Áries', emoji: '♈', element: 'fogo', planet: 'Marte', stone: 'Água-marinha', quality: 'cardinal', dates: '21/03 - 19/04' },
    touro:   { name: 'Touro', emoji: '♉', element: 'terra', planet: 'Vênus', stone: 'Esmeralda', quality: 'fixo', dates: '20/04 - 20/05' },
    gemeos:  { name: 'Gêmeos', emoji: '♊', element: 'ar', planet: 'Mercúrio', stone: 'Ágata', quality: 'mutável', dates: '21/05 - 20/06' },
    cancer:  { name: 'Câncer', emoji: '♋', element: 'água', planet: 'Lua', stone: 'Pérola', quality: 'cardinal', dates: '21/06 - 22/07' },
    leao:    { name: 'Leão', emoji: '♌', element: 'fogo', planet: 'Sol', stone: 'Rubi', quality: 'fixo', dates: '23/07 - 22/08' },
    virgem:  { name: 'Virgem', emoji: '♍', element: 'terra', planet: 'Mercúrio', stone: 'Ágata', quality: 'mutável', dates: '23/08 - 22/09' },
    libra:   { name: 'Libra', emoji: '♎', element: 'ar', planet: 'Vênus', stone: 'Ópala', quality: 'cardinal', dates: '23/09 - 22/10' },
    escorpiao: { name: 'Escorpião', emoji: '♏', element: 'água', planet: 'Plutão', stone: 'Turmalina', quality: 'fixo', dates: '23/10 - 21/11' },
    sagitario: { name: 'Sagitário', emoji: '♐', element: 'fogo', planet: 'Júpiter', stone: 'Topázio', quality: 'mutável', dates: '22/11 - 21/12' },
    capricornio: { name: 'Capricórnio', emoji: '♑', element: 'terra', planet: 'Saturno', stone: 'Ônix', quality: 'cardinal', dates: '22/12 - 19/01' },
    aquario: { name: 'Aquário', emoji: '♒', element: 'ar', planet: 'Urano', stone: 'Ametista', quality: 'fixo', dates: '20/01 - 18/02' },
    peixes:  { name: 'Peixes', emoji: '♓', element: 'água', planet: 'Netuno', stone: 'Água-marinha', quality: 'mutável', dates: '19/02 - 20/03' }
  };

  const ELEMENT_LABELS = {
    fogo: 'Fogo',
    terra: 'Terra',
    ar: 'Ar',
    agua: 'Água'
  };

  const QUALITY_LABELS = {
    cardinal: 'Cardinal',
    fixo: 'Fixo',
    mutável: 'Mutável'
  };

  const MOON_PHASES = [
    { name: 'Lua Nova', emoji: '🌑', meaning: 'Momento de plantar sementes, começar ciclos e definir intenções.' },
    { name: 'Lua Crescente', emoji: '🌒', meaning: 'Fase de ação, crescimento e construção do que foi semeado.' },
    { name: 'Lua Cheia', emoji: '🌕', meaning: 'Momento de colher, celebrar, iluminar e encerrar ciclos.' },
    { name: 'Lua Minguante', emoji: '🌗', meaning: 'Fase de liberação, limpeza, descanso e preparo para recomeçar.' }
  ];

  function getMoonPhase(date = new Date()) {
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

  function getWeeklyHoroscope(sign) {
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

  const HOROSCOPE_MESSAGES = {
    aries: [
      "Hoje sua energia está forte. Use essa coragem para começar algo que você vem adiando, mas sem agir por impulso.",
      "Um desafio pode surgir, e você terá disposição para resolver. Conte até dez antes de responder no calor do momento.",
      "Bom dia para tomar iniciativa. Só lembre de ouvir os outros para evitar atritos desnecessários.",
      "Sua determinação está em alta. Foque em uma coisa por vez para não se dispersar.",
      "Uma conversa sincera pode desbloquear uma situação que estava travada.",
      "O ritmo está acelerado, mas reserve um momento para respirar antes de decidir.",
      "Sua liderança natural aparece hoje. Use-a para somar, não para impor.",
      "Um pequeno risco calculado pode trazer um grande ganho. Avalie e vá."
    ],
    touro: [
      "A estabilidade que você busca vem com paciência. Um passo firme hoje vale mais que pressa.",
      "Dia favorável para cuidar do que te traz conforto e segurança. Evite teimosia em conversas importantes.",
      "Seu foco e constância trazem resultados. Valorize também os pequenos prazeres do dia.",
      "Boa fase para organizar o que é seu: finanças, casa, rotina. Comece por algo pequeno.",
      "Seu corpo pede atenção. Alimento bom, sono de qualidade e movimento fazem diferença.",
      "Não tenha medo de mudar de ideia se algo não estiver fazendo sentido para você.",
      "Conforto não significa estagnação. Você pode crescer no seu próprio ritmo.",
      "Um gesto simples de carinho fortalece laços importantes hoje."
    ],
    gemeos: [
      "Sua comunicação está em destaque. Uma boa conversa pode abrir portas e esclarecer mal-entendidos.",
      "A curiosidade te ajuda a aprender algo novo hoje. Só cuidado para não começar mil coisas e terminar nenhuma.",
      "Dia leve para trocar ideias e fazer contatos. Escolha bem onde colocar sua atenção.",
      "Sua mente está rápida. Use essa clareza para resolver pendências que você estava evitando.",
      "Escutar pode ser tão poderoso quanto falar hoje. Dê espaço para o outro se expressar.",
      "Uma ideia que surgiu do nada pode se tornar algo maior. Anote-a.",
      "Evite se sobrecarregar com compromissos. Menos é mais hoje.",
      "Sua versatilidade é um presente. Aproveite para se adaptar com leveza."
    ],
    cancer: [
      "A sensibilidade está alta e pode ser um guia. Cuide do seu coração, mas não se feche para quem quer bem.",
      "Bom momento para fortalecer laços com pessoas próximas. Um gesto de carinho fará diferença.",
      "Ouça suas emoções com gentileza. Colocar limites também é uma forma de se proteger.",
      "Seu lar precisa de atenção hoje. Um ambiente acolhedor renova sua energia.",
      "Confie na sua intuição em assuntos pessoais. Ela costuma estar certa.",
      "Não se sinta obrigada a resolver o problema de todo mundo. Cuide primeiro de você.",
      "Uma memória do passado pode trazer uma lição valiosa para hoje.",
      "Se você se sentir sobrecarregada, procure o colo de alguém de confiança."
    ],
    leao: [
      "Seu brilho natural aparece hoje. Confie em si, mas lembre que dividir espaço também é sinal de força.",
      "Dia bom para se destacar e mostrar seu talento. Elogie alguém — isso volta em boa energia.",
      "A autoconfiança te favorece. Use-a para liderar com generosidade, não com orgulho.",
      "Sua criatividade está em alta. Dedique um tempo a algo que te dá prazer fazer.",
      "Receber elogios é bom, mas não dependa deles para se sentir valiosa.",
      "Um projeto que você ama pode ganhar um novo impulso hoje. Dê o primeiro passo.",
      "Generosidade com você mesma é tão importante quanto com os outros.",
      "Não tenha medo de ocupar seu espaço. Você merece estar onde está."
    ],
    virgem: [
      "A organização será sua aliada. Arrumar pendências pequenas vai trazer alívio mental.",
      "Seu olhar atento percebe detalhes importantes hoje. Só não cobre perfeição de você nem dos outros.",
      "Dia produtivo para planejar e cuidar da rotina. Reserve um tempo para descansar a mente.",
      "Sua análise aponta para uma solução simples. Não complique o que já está claro.",
      "Cuidar da sua saúde hoje é um investimento no seu futuro próximo.",
      "Deixar ir o que não serve mais cria espaço para o que realmente importa.",
      "Seu cuidado com os outros é lindo, mas não se esqueça de cuidar de si.",
      "Um plano bem estruturado hoje evita dores de cabeça amanhã."
    ],
    libra: [
      "Buscar equilíbrio será essencial hoje. Decisões ficam mais fáceis quando você escuta o que realmente quer.",
      "Boas conversas podem trazer harmonia. Evite dizer sim só para agradar.",
      "Seu senso de justiça ajuda a resolver situações delicadas. Cuide também das suas próprias necessidades.",
      "A beleza ao seu redor pode te inspirar hoje. Pare para apreciar algo simples.",
      "Uma parceria pode florescer se você for honesta sobre o que espera dela.",
      "Não deixe a indecisão te paralisar. Escolha um caminho e ajuste se necessário.",
      "Sua diplomacia abre portas. Use-a para construir pontes, não para evitar conflitos.",
      "Harmonia começa dentro de você. Cuide da sua paz antes de tentar agradar todos."
    ],
    escorpiao: [
      "Sua intuição está afiada. Confie no que você percebe, mas evite tirar conclusões sem conversar.",
      "Dia de transformação interna. Soltar o que pesa abre espaço para o novo.",
      "Intensidade pode ser força quando bem direcionada. Escolha batalhas que realmente valem a pena.",
      "Uma verdade que você evitava olhar pode vir à tona. Encare com coragem.",
      "Sua profundidade emocional é uma força, não uma fraqueza. Abrace-a.",
      "Nem tudo precisa ser resolvido hoje. Algumas coisas precisam só de tempo.",
      "Confie no seu processo. Você sabe mais do que acha que sabe.",
      "Deixar ir pode ser o ato mais poderoso que você faz hoje."
    ],
    sagitario: [
      "Vontade de explorar e aprender marca o dia. Um novo ponto de vista pode renovar seu ânimo.",
      "O otimismo te ajuda, mas mantenha os pés no chão nas promessas que fizer.",
      "Bom dia para expandir horizontes. Uma conversa sincera pode trazer inspiração.",
      "Sua liberdade é importante, mas compromissos assumidos merecem respeito.",
      "Uma oportunidade de viagem ou estudo pode aparecer. Esteja aberta a ela.",
      "Não force respostas para perguntas que ainda não têm hora de ser feitas.",
      "Sua honestidade é rara. Use-a com gentileza, não como arma.",
      "O caminho nem sempre é reto, e tudo bem. Aventure-se com confiança."
    ],
    capricornio: [
      "Disciplina e foco trazem progresso hoje. Valorize cada avanço, mesmo os pequenos.",
      "Responsabilidades pedem atenção, mas não carregue tudo sozinho. Pedir ajuda é sabedoria.",
      "Dia bom para planejar o futuro com realismo. Lembre de cuidar também do seu descanso.",
      "Sua ambição é válida, mas não esqueça de celebrar o que já conquistou.",
      "Estabelecer limites no trabalho é um ato de cuidado com você mesma.",
      "Um passo concreto vale mais que mil planos perfeitos. Comece por algo hoje.",
      "Sua paciência está sendo testada. Respire e siga no seu ritmo.",
      "O sucesso que você constrói com integridade dura mais tempo."
    ],
    aquario: [
      "Ideias diferentes podem surgir e trazer soluções criativas. Compartilhe, mas seja clara.",
      "Seu jeito original é um ponto forte hoje. Conecte-se com pessoas que te inspiram.",
      "Dia favorável para inovar na rotina. Só não se desligue do que precisa de atenção prática.",
      "Sua visão de futuro pode ajudar alguém hoje. Compartilhe sua perspectiva.",
      "Não se sinta obrigada a seguir o grupo. Seu caminho é único e está bem.",
      "Uma amizade pode trazer uma surpresa agradável hoje.",
      "Inovar não significa descartar o que funciona. Equilibre tradição e novidade.",
      "Sua independência é sua aliada. Use-a para criar, não para se isolar."
    ],
    peixes: [
      "A imaginação e a sensibilidade estão em alta. Use isso para criar, mas mantenha um pé na realidade.",
      "Um momento de silêncio pode te trazer a resposta que você procura. Confie na sua intuição.",
      "Dia bom para cuidar da espiritualidade e das emoções. Proteja sua energia de ambientes pesados.",
      "Sua arte ou expressão criativa pode tocar alguém hoje. Não tenha medo de mostrar.",
      "Nem todo problema precisa de solução imediata. Às vezes, apenas acolher é suficiente.",
      "Seus sonhos podem trazer pistas importantes. Preste atenção a eles.",
      "Compaixão com os outros é linda, mas não se abandone no processo.",
      "A sua sensibilidade é um presente. Use-a para enxergar além do óbvio."
    ]
  };

  // Mensagens por área da vida (amor, trabalho, saúde, dinheiro, família)
  const HOROSCOPE_BY_AREA = {
    aries: {
      amor: ["Paixão em alta hoje. Se estiver sem companhia, sua autoconfiança atrai olhares.", "No amor, seja direta sobre o que sente. Jogos não combinam com você agora."],
      trabalho: ["Iniciativa no trabalho é bem vista hoje. Apresente sua ideia com confiança.", "Sua liderança brilha em equipe. Use-a para motivar, não para comandar."],
      saúde: ["Movimente o corpo hoje. Uma caminhada rápida renova sua disposição.", "Cuidado com a pressa. Respire fundo antes de qualquer esforço físico."],
      dinheiro: ["Bom dia para revisar gastos. Uma economia pequena faz diferença no fim do mês.", "Evite compras por impulso. Pergunte se realmente precisa agora."],
      familia: ["Um telefonema para um parente distante pode aquecer o coração de ambos.", "Seja a ponte que une, não a parede que separa, na família hoje."]
    },
    touro: {
      amor: ["Segurança emocional é sua prioridade. Busque quem te acolhe, não quem te instabiliza.", "No amor, a paciência de hoje constrói confiança para amanhã."],
      trabalho: ["Seu trabalho constante é notado. Continue firme, os resultados virão.", "Dia bom para finalizar tarefas pendentes. A conclusão traz alívio."],
      saúde: ["O corpo pede rotina. Sono e comida em horários certos te deixam mais leve.", "Um alongamento pela manhã melhora seu humor o dia todo."],
      dinheiro: ["Invista em qualidade, não em quantidade. O durável vale mais que o barato.", "Guarde uma parte do que entrou. Seu futuro agradece."],
      familia: ["O lar precisa do seu toque hoje. Um ambiente arrumado acalma a mente.", "Presença vale mais que presente. Esteja com quem você ama."]
    },
    gemeos: {
      amor: ["Conversas profundas fortalecem laços. Pergunte como o outro realmente está.", "Seu charme está em alta. Use-o para criar conexões reais, não superficiais."],
      trabalho: ["Sua capacidade de multitarefa ajuda, mas foque em entregar uma coisa bem feita.", "Uma mensagem inesperada pode abrir uma oportunidade profissional."],
      saúde: ["Desligue as telas por um tempo. Sua mente precisa de silêncio.", "Respire fundo quando a cabeça começar a correr demais."],
      dinheiro: ["Planejamento financeiro hoje evita surpresas amanhã. Anote seus gastos.", "Uma entrada extra pode surgir por um caminho criativo."],
      familia: ["Um bate-papo leve com parentes distantes renova laços afetivos.", "Seja ouvinte hoje. Às vezes, apenas estar presente já ajuda muito."]
    },
    cancer: {
      amor: ["Seu coração está em sintonia com quem te ama. Deixe a vulnerabilidade falar.", "No amor, o acolhimento mútuo é a cura de hoje."],
      trabalho: ["Sua intuição profissional aponta para o caminho certo. Confie nela.", "Cuidar do ambiente de trabalho melhora seu rendimento hoje."],
      saúde: ["Emotions afetam o corpo. Reserve um momento só para sentir e soltar.", "Água, chá quente e um abraço são o remédio que você precisa hoje."],
      dinheiro: ["Gastos com casa e família estão favorecidos. Invista no seu conforto.", "Evite compras por impulso emocional. Espere 24 horas antes de decidir."],
      familia: ["O lar precisa do seu cuidado hoje. Um gesto simples aquece a todos.", "Perdoar um desentendimento antigo traz paz para a família."]
    },
    leao: {
      amor: ["Seu brilho atrai, mas a generosidade é que mantém. Dê atenção sincera.", "No amor, espelhe o cuidado que você recebe. Reciprocidade é fundamental."],
      trabalho: ["Sua criatividade é seu trunfo hoje. Apresente sua ideia com orgulho.", "Reconhecimento profissional pode chegar. Esteja aberta a recebê-lo."],
      saúde: ["Sua energia pede movimento. Dançar, caminhar ou qualquer coisa que te anime.", "O sol faz bem. Alguns minutos ao ar livre renovam seu espírito."],
      dinheiro: ["Gaste em algo que traga alegria real, não apenas status.", "Uma compra planejada hoje pode ser um investimento em bem-estar."],
      familia: ["Sua presença ilumina o ambiente familiar. Esteja por perto hoje.", "Um elogio sincero a um parente pode mudar o dia de alguém."]
    },
    virgem: {
      amor: ["No amor, os detalhes importam. Lembre de algo pequeno que o outro gosta.", "Sua dedicação é visível. Deixe o outro cuidar de você também."],
      trabalho: ["Seu método é eficiente hoje. Organize o caos e traga clareza.", "Uma tarefa detalhada pede sua atenção total. Foque nela."],
      saúde: ["Rotina de cuidados pessoais é sua medicina. Não pule essa etapa.", "Alimentação consciente hoje faz diferença na sua disposição."],
      dinheiro: ["Orçamento bem feito te dá paz. Revise suas contas com calma.", "Investir em sua saúde ou aprendizado é gasto que se paga sozinho."],
      familia: ["Sua organização em casa ajuda todos. Crie um sistema simples.", "Ouça um familiar com atenção plena hoje. Sem distrações."]
    },
    libra: {
      amor: ["O equilíbrio no relacionamento pede que você expresse suas necessidades.", "No amor, a harmonia começa com você ser fiel a si mesma."],
      trabalho: ["Sua habilidade de mediar conflitos é valiosa hoje. Use-a com sabedoria.", "Uma parceria profissional pode florescer com conversa aberta."],
      saúde: ["Caminhar ao ar livre equilibra sua mente e seu corpo.", "Beber mais água hoje é um ato simples de amor próprio."],
      dinheiro: ["Compras em conjunto podem ser vantajosas. Conversem antes de decidir.", "Invista em algo que traga beleza e equilíbrio para sua vida."],
      familia: ["Promova a paz em casa hoje. Seja a voz que acalma, não a que acende.", "Um jantar em família, mesmo simples, fortalece laços."]
    },
    escorpiao: {
      amor: ["Sua intensidade atrai. Deixe a vulnerabilidade mostrar quem você é de verdade.", "No amor, confiança se constrói com conversas honestas, não com mistérios."],
      trabalho: ["Sua percepção identifica o que não está sendo dito. Use com ética.", "Transforme uma situação difícil em uma oportunidade de crescimento."],
      saúde: ["Liberar emoções acumuladas faz bem. Chore, grite, escreva, dance.", "Sono reparador é essencial para sua intensidade emocional."],
      dinheiro: ["Uma entrada inesperada pode chegar. Use-a com sabedoria.", "Evite decisões financeiras baseadas apenas em emoção agora."],
      familia: ["Conversas profundas com a família podem curar antigas feridas.", "Proteja quem você ama, mas não controle demais. Solte um pouco."]
    },
    sagitario: {
      amor: ["A aventura no amor começa com sinceridade. Diga o que você busca.", "Alguém do passado pode reaparecer. Avalie se vale a pena reabrir."],
      trabalho: ["Sua visão ampla ajuda a encontrar soluções que outros não veem.", "Uma oportunidade de aprendizado profissional aparece. Abrace-a."],
      saúde: ["Atividade ao ar livre é seu melhor remédio hoje.", "Não ignore sinais de cansaço. Descanso também é progresso."],
      dinheiro: ["Gastos com viagem ou estudo podem valer a pena. Planeje com calma.", "Evite promessas financeiras que você não tem certeza de cumprir."],
      familia: ["Uma viagem ou passeio em família cria boas memórias hoje.", "Respeite o espaço de cada um. A liberdade une mais que a obrigação."]
    },
    capricornio: {
      amor: ["No amor, a consistência é mais importante que grandiosos gestos.", "Alguém valoriza sua lealdade hoje. Mostre que está presente."],
      trabalho: ["Sua disciplina é vista. Continue entregando com excelência.", "Planejar a longo prazo hoje traz segurança para o futuro próximo."],
      saúde: ["Cuidar do corpo é cuidar do seu patrimônio. Agende aquele check-up.", "Um descanso de qualidade rende mais que horas extras no trabalho."],
      dinheiro: ["Investimento de longo prazo está favorecido. Estude as opções.", "Evite dívidas desnecessárias. Sua paz financeira não tem preço."],
      familia: ["Sua estabilidade é um porto seguro para quem você ama.", "Planeje algo simples para fazer com a família neste fim de semana."]
    },
    aquario: {
      amor: ["No amor, a liberdade de ambos é o que mantém a conexão viva.", "Sua originalidade atrai. Seja você mesma, sem medo de ser diferente."],
      trabalho: ["Sua ideia inovadora pode resolver um problema antigo na equipe.", "Colabore com quem pensa diferente. A diversidade de pensamento ajuda."],
      saúde: ["Uma rotina diferente de exercícios pode te surpreender positivamente.", "Desligue do mundo por um tempo. Sua mente precisa de espaço."],
      dinheiro: ["Invista em tecnologia ou aprendizado. Seu futuro eu agradece.", "Gastos com causas que você acredita trazem satisfação real."],
      familia: ["Sua visão de futuro pode inspirar a família a sonhar junto.", "Aceite cada membro da família como ele é, não como você quer que seja."]
    },
    peixes: {
      amor: ["No amor, sua empatia cura. Deixe o outro se sentir visto e compreendido.", "Um sonho pode trazer uma mensagem sobre sua vida afetiva. Anote."],
      trabalho: ["Sua criatividade é seu diferencial. Aplique-a em algo hoje.", "Trabalhar em um ambiente tranquilo melhora seu foco agora."],
      saúde: ["Meditação ou música suave acalma sua sensibilidade hoje.", "Proteja sua energia. Nem todo ambiente merece a sua presença."],
      dinheiro: ["Gastos com arte, música ou espiritualidade nutrem sua alma.", "Evite decisões financeiras quando estiver muito emotiva. Espere."],
      familia: ["Sua presença silenciosa acalma a família. Esteja por perto hoje.", "Perdoar um desentendimento familiar traz alívio para você também."]
    }
  };

  // Desafio e oportunidade do dia por signo
  const HOROSCOPE_DAILY_EXTRA = {
    aries: { desafio: "Não reagir por impulso.", oportunidade: "Começar algo novo com coragem." },
    touro: { desafio: "Sair da zona de conforto.", oportunidade: "Cuidar do seu conforto com consciência." },
    gemeos: { desafio: "Terminar o que começou.", oportunidade: "Fazer uma boa conversa." },
    cancer: { desafio: "Não se fechar para os outros.", oportunidade: "Fortalecer laços afetivos." },
    leao: { desafio: "Compartilhar o protagonismo.", oportunidade: "Mostrar seu talento com generosidade." },
    virgem: { desafio: "Não cobrar perfeição.", oportunidade: "Organizar algo pequeno da rotina." },
    libra: { desafio: "Não dizer sim só para agradar.", oportunidade: "Buscar equilíbrio nas decisões." },
    escorpiao: { desafio: "Não tirar conclusões precipitadas.", oportunidade: "Soltar o que pesa." },
    sagitario: { desafio: "Manter os pés no chão.", oportunidade: "Expandir horizontes." },
    capricornio: { desafio: "Não carregar tudo sozinho.", oportunidade: "Planejar o futuro com realismo." },
    aquario: { desafio: "Não se isolar.", oportunidade: "Inovar na rotina." },
    peixes: { desafio: "Não se perder nas emoções alheias.", oportunidade: "Cuidar da intuição e da criatividade." }
  };

  function getDailyHoroscope(sign, date = new Date()) {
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

  function getHoroscopeExtras(sign, date = new Date()) {
    const colors = ['Violeta','Azul','Verde','Rosa','Amarelo','Dourado','Branco','Laranja','Vermelho','Prata','Turquesa','Lilás'];
    const moods = ['Calmo','Focado','Inspirado','Confiante','Sensível','Corajoso','Leve','Determinado'];
    const seed = date.getFullYear()*10000 + (date.getMonth()+1)*100 + date.getDate() + sign.length*13;
    const color = colors[seed % colors.length];
    const number = (seed % 9) + 1;
    const mood = moods[(seed + 3) % moods.length];
    return { color, number, mood };
  }

  function getHoroscopeByArea(sign, area) {
    const byArea = HOROSCOPE_BY_AREA[sign];
    if (!byArea) return null;
    const msgs = byArea[area];
    if (!msgs || msgs.length === 0) return null;
    const seed = new Date().getFullYear() * 10000 + (new Date().getMonth() + 1) * 100 + new Date().getDate();
    const idx = (seed + area.length * 5) % msgs.length;
    return msgs[idx];
  }

  function getHoroscopeDailyExtra(sign) {
    const extra = HOROSCOPE_DAILY_EXTRA[sign];
    if (!extra) return null;
    return extra;
  }

  function buildHoroscopeResponse(text, signKey) {
    const h = getDailyHoroscope(signKey, new Date());
    if (!h) return null;
    const name = getDisplayName();
    const prefix = name ? name + ', ' : '';
    const extras = getHoroscopeExtras(signKey, new Date());
    const dailyExtra = getHoroscopeDailyExtra(signKey);

    let areaMsg = '';
    const areaMap = [
      ['amor', ['amor', 'relacionamento', 'namorado', 'namorada', 'parceiro', 'parceira', 'crush', 'paixao']],
      ['trabalho', ['trabalho', 'emprego', 'carreira', 'profissao', 'trabalhar']],
      ['saude', ['saude', 'saúde', 'corpo', 'disposicao', 'energia', 'cansaço', 'cansaço']],
      ['dinheiro', ['dinheiro', 'financeiro', 'financas', 'gasto', 'economizar', 'salario', 'contas']],
      ['familia', ['familia', 'familia', 'pai', 'mae', 'irmao', 'irma', 'filho', 'filha']]
    ];
    let foundArea = null;
    for (const [area, keys] of areaMap) {
      if (keys.some(k => hasKeyword(text, k))) { foundArea = area; break; }
    }
    if (foundArea) {
      const areaText = getHoroscopeByArea(signKey, foundArea);
      if (areaText) {
        const areaLabels = { amor: 'Amor', trabalho: 'Trabalho', saude: 'Saúde', dinheiro: 'Dinheiro', familia: 'Família' };
        areaMsg = `\n\n🔸 ${areaLabels[foundArea]}: ${areaText}`;
      }
    }

    let extraLine = '';
    if (dailyExtra) {
      extraLine = `\n\n🔸 Desafio: ${dailyExtra.desafio}\n🔸 Oportunidade: ${dailyExtra.oportunidade}`;
    }

    return `${prefix}${h.emoji} **Horóscopo de ${h.name} (${h.date})**\n\n"${h.text}"\n\nCor: **${extras.color}** • Número: **${extras.number}** • Clima: **${extras.mood}**${areaMsg}${extraLine}\n\n_Para entretenimento e reflexão leve._`;
  }

  function renderHoroscope(sign) {
    const chosen = sign || state.settings.zodiac || '';
    if (chosen && chosen !== state.settings.zodiac) {
      state.settings.zodiac = chosen;
      saveState();
    }

    const zodiacCardsEls = $$('.zodiac-card[data-sign]');
    zodiacCardsEls.forEach(c => c.classList.toggle('active', c.dataset.sign === chosen));

    if (!chosen) {
      $('#horoscopeDisplay').textContent = 'Selecione seu signo para ver o horóscopo de hoje.';
      $('#horoscopeMeta').textContent = 'Signo: — • Data: —';
      const ex = $('#horoscopeExtras');
      if (ex) ex.innerHTML = '<span class="pill">Cor: —</span><span class="pill">Número: —</span><span class="pill">Clima: —</span>';
      $('#horoscopeInfo').innerHTML = '';
      $('#horoscopeWeekly').innerHTML = '';
      return;
    }

    const info = ZODIAC[chosen];
    const h = getDailyHoroscope(chosen, new Date());
    if (!h) return;
    $('#horoscopeDisplay').textContent = `"${h.text}"`;
    $('#horoscopeMeta').textContent = `${h.emoji} ${h.name} • ${h.date}`;
    const extras = getHoroscopeExtras(chosen, new Date());
    const ex = $('#horoscopeExtras');
    if (ex) ex.innerHTML = `<span class="pill">Cor: ${escapeHtml(extras.color)}</span><span class="pill">Número: ${extras.number}</span><span class="pill">Clima: ${escapeHtml(extras.mood)}</span>`;

    // Info do signo (planeta, elemento, pedra, qualidade, fase da lua)
    const moon = getMoonPhase(new Date());
    const infoHtml = `
      <div class="horoscope-info-card">
        <div class="info-row"><span class="info-label">Planeta regente:</span> <span class="info-value">${info.planet}</span></div>
        <div class="info-row"><span class="info-label">Elemento:</span> <span class="info-value">${ELEMENT_LABELS[info.element]}</span></div>
        <div class="info-row"><span class="info-label">Pedra/cristal:</span> <span class="info-value">${info.stone}</span></div>
        <div class="info-row"><span class="info-label">Qualidade:</span> <span class="info-value">${QUALITY_LABELS[info.quality]}</span></div>
        <div class="info-row moon-row"><span class="info-label">Fase da lua:</span> <span class="info-value">${moon.emoji} ${moon.name}</span></div>
      </div>
      <p class="moon-meaning">${moon.meaning}</p>
    `;
    $('#horoscopeInfo').innerHTML = infoHtml;

    // Previsão semanal
    const week = getWeeklyHoroscope(chosen);
    const weekHtml = week.map(d => `
      <div class="week-day">
        <div class="week-day-name">${d.day}</div>
        <div class="week-day-date">${d.date}</div>
        <div class="week-day-text">${escapeHtml(d.text)}</div>
        ${d.area ? `<div class="week-day-area">${escapeHtml(d.area)}</div>` : ''}
      </div>
    `).join('');
    $('#horoscopeWeekly').innerHTML = `
      <h3 class="section-title" style="margin-top:24px;">Previsão da semana</h3>
      <div class="week-grid">${weekHtml}</div>
    `;

    if (compatSignA && !compatSignA.value) compatSignA.value = chosen;
  }

  function copyHoroscope() {
    const chosen = state.settings.zodiac;
    const h = chosen ? getDailyHoroscope(chosen, new Date()) : null;
    if (!h) { showToast('Selecione um signo primeiro.'); return; }
    const extras = getHoroscopeExtras(chosen, new Date());
    const text = `${h.emoji} ${h.name} (${h.date}) - "${h.text}" Cor: ${extras.color}. Número: ${extras.number}. Clima: ${extras.mood}. — Luna`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Horóscopo copiado!')).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function calcCompatibility(a, b) {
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

  function showCompatibility() {
    const a = compatSignA ? compatSignA.value : '';
    const b = compatSignB ? compatSignB.value : '';
    if (!a || !b) { showToast('Escolha os dois signos.'); return; }
    const r = calcCompatibility(a,b);
    if (compatResult) compatResult.textContent = r.text;
  }

  // ---------- Advice view ----------
  let currentAdvice = { text: '', category: '' };

  function showAdvice(category) {
    const picked = category ? getAdviceForCategory(category) : getRandomAdvice(null);
    currentAdvice = picked;
    lastAdviceCategory = picked.category;
    adviceDisplay.textContent = `"${picked.text}"`;
    adviceMeta.textContent = `Tema: ${tCategory(picked.category) || 'Geral'}`;
    adviceCategoryBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.category === picked.category));
  }

  function copyCurrentAdvice() {
    const text = currentAdvice.text ? `"${currentAdvice.text}" — Luna` : '';
    if (!text) { showToast('Nenhum conselho para copiar.'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Conselho copiado!')).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function loadImageForShare(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
      setTimeout(() => resolve(null), 2500);
    });
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  async function buildAdviceShareCard(adviceText, category) {
    const width = 1080;
    const height = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponível');

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0b0820');
    bg.addColorStop(0.45, '#1a1140');
    bg.addColorStop(1, '#2a1458');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow1 = ctx.createRadialGradient(180, 180, 20, 180, 180, 360);
    glow1.addColorStop(0, 'rgba(168,85,247,0.35)');
    glow1.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, width, height);
    const glow2 = ctx.createRadialGradient(900, 860, 20, 900, 860, 420);
    glow2.addColorStop(0, 'rgba(34,211,238,0.20)');
    glow2.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 90; i++) {
      const x = (i * 137) % width;
      const y = (i * 89) % height;
      const r = ((i % 3) + 1) * 0.7;
      ctx.fillStyle = i % 7 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const cardX = 72, cardY = 72, cardW = width - 144, cardH = height - 144, radius = 44;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cardX + radius, cardY);
    ctx.arcTo(cardX + cardW, cardY, cardX + cardW, cardY + cardH, radius);
    ctx.arcTo(cardX + cardW, cardY + cardH, cardX, cardY + cardH, radius);
    ctx.arcTo(cardX, cardY + cardH, cardX, cardY, radius);
    ctx.arcTo(cardX, cardY, cardX + cardW, cardY, radius);
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 16, 45, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(168,85,247,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const avatarSize = 112;
    const avatarX = 130;
    const avatarY = 140;
    const avatar = await loadImageForShare('avatar-luna.svg');
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#2a1a55';
    ctx.fill();
    ctx.clip();
    if (avatar) {
      ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
    } else {
      ctx.fillStyle = '#c084fc';
      ctx.font = 'bold 56px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('L', avatarX + avatarSize / 2, avatarY + avatarSize / 2 + 2);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(192,132,252,0.9)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#f5f3ff';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Luna', avatarX + avatarSize + 28, avatarY + 52);
    ctx.fillStyle = '#c4b5fd';
    ctx.font = '30px sans-serif';
    ctx.fillText('Conselho da Luna', avatarX + avatarSize + 28, avatarY + 96);

    ctx.fillStyle = 'rgba(168,85,247,0.25)';
    ctx.font = 'bold 140px Georgia, serif';
    ctx.fillText('“', 120, 360);

    const text = String(adviceText || '').trim();
    ctx.fillStyle = '#f8f7ff';
    ctx.font = '42px sans-serif';
    const maxWidth = cardW - 140;
    const lines = wrapCanvasText(ctx, text, maxWidth);
    const lineHeight = 62;
    const maxLines = 9;
    const visible = lines.slice(0, maxLines);
    if (lines.length > maxLines) {
      const last = visible[maxLines - 1];
      visible[maxLines - 1] = (last.length > 60 ? last.slice(0, 57) + '...' : last + '...');
    }
    let y = 430;
    for (const line of visible) {
      ctx.fillText(line, 140, y);
      y += lineHeight;
    }

    const cat = tCategory(category) || (category ? String(category) : 'Conselho');
    ctx.fillStyle = 'rgba(34,211,238,0.18)';
    const pillText = `Tema: ${cat}`;
    ctx.font = '28px sans-serif';
    const pillW = Math.min(maxWidth, ctx.measureText(pillText).width + 48);
    const pillX = 140;
    const pillY = 885;
    ctx.beginPath();
    const pr = 24;
    ctx.moveTo(pillX + pr, pillY);
    ctx.arcTo(pillX + pillW, pillY, pillX + pillW, pillY + 48, pr);
    ctx.arcTo(pillX + pillW, pillY + 48, pillX, pillY + 48, pr);
    ctx.arcTo(pillX, pillY + 48, pillX, pillY, pr);
    ctx.arcTo(pillX, pillY, pillX + pillW, pillY, pr);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a5f3fc';
    ctx.fillText(pillText, pillX + 24, pillY + 33);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '24px sans-serif';
    ctx.fillText('assistente-luna', 140, 985);

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Falha ao gerar imagem'));
      }, 'image/png');
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = String(reader.result || '');
        const comma = dataUrl.indexOf(',');
        resolve(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl);
      };
      reader.onerror = () => reject(reader.error || new Error('Falha ao ler a imagem'));
      reader.readAsDataURL(blob);
    });
  }

  // Ponte nativa do APK (Android) para abrir o menu de compartilhar de verdade.
  function nativeShareBridge() {
    try {
      if (typeof window === 'undefined') return null;
      const b = window.LunaNative;
      return b && typeof b.shareImage === 'function' ? b : null;
    } catch (e) { return null; }
  }

  async function shareAdviceCard(adviceText, category) {
    const text = String(adviceText || '').trim();
    if (!text) { showToast('Nenhum conselho para compartilhar.'); return; }
    const shareText = `"${text}" — Luna`;

    let blob = null;
    try {
      blob = await buildAdviceShareCard(text, category);
    } catch (e) {
      blob = null;
    }

    // 1) APK (WebView): abre o menu nativo do Android (WhatsApp, Instagram, etc.)
    const bridge = nativeShareBridge();
    if (blob && bridge) {
      try {
        const b64 = await blobToBase64(blob);
        const ok = bridge.shareImage(b64, 'image/png', shareText);
        if (ok) { showToast('Escolha um app para compartilhar.'); return; }
      } catch (e) { /* segue para os fallbacks abaixo */ }
    }

    if (blob && typeof navigator.share === 'function') {
      const file = new File([blob], 'conselho-luna.png', { type: 'image/png' });
      const shareData = { title: 'Conselho da Luna', text: shareText, files: [file] };
      const canShareFiles = typeof navigator.canShare === 'function' ? navigator.canShare(shareData) : true;
      if (canShareFiles) {
        try {
          await navigator.share(shareData);
          showToast('Conselho compartilhado!');
          return;
        } catch (e) {
          if (e && e.name === 'AbortError') return;
          // continua para fallbacks
        }
      }
      // sem suporte a arquivos: tenta compartilhar só texto
      try {
        await navigator.share({ title: 'Conselho da Luna', text: shareText });
        showToast('Conselho compartilhado!');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }

    if (blob) {
      downloadBlob(blob, 'conselho-luna.png');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareText).catch(() => {});
      }
      showToast('Imagem do conselho salva. Agora você pode compartilhar!');
      return;
    }

    // fallback final sem imagem
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Conselho da Luna', text: shareText });
        showToast('Conselho compartilhado!');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareText).then(() => showToast('Conselho copiado!')).catch(() => fallbackCopy(shareText));
    } else {
      fallbackCopy(shareText);
    }
  }

  async function shareCurrentAdvice() {
    const text = currentAdvice.text ? String(currentAdvice.text) : '';
    if (!text) { showToast('Nenhum conselho para compartilhar.'); return; }
    await shareAdviceCard(text, currentAdvice.category);
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('Conselho copiado!'); }
    catch (e) { showToast('Não foi possível copiar.'); }
    document.body.removeChild(ta);
  }

  function saveFavorite() {
    if (!currentAdvice.text) { showToast('Escolha um conselho primeiro.'); return; }
    const exists = state.favorites.some(f => f.text === currentAdvice.text);
    if (exists) { showToast('Esse conselho já está nos favoritos.'); return; }
    state.favorites.unshift({
      id: uid(),
      text: currentAdvice.text,
      category: currentAdvice.category,
      time: nowISO()
    });
    saveState();
    renderFavorites();
    showToast('Conselho salvo nos favoritos.');
  }

  function removeFavorite(id) {
    state.favorites = state.favorites.filter(f => f.id !== id);
    saveState();
    renderFavorites();
  }

  function renderFavorites() {
    favoritesList.innerHTML = '';
    if (!state.favorites.length) {
      favoritesList.innerHTML = '<p class="empty-state" id="favoritesEmpty">Nenhum conselho salvo ainda. Ao gostar de um conselho, peça no chat "salve esse conselho" ou use o botão abaixo.</p>';
      // add save button hint area
      const wrap = document.createElement('div');
      wrap.style.marginTop = '10px';
      wrap.innerHTML = '<button class="btn ghost" id="saveFavBtn">Salvar conselho atual</button>';
      favoritesList.appendChild(wrap);
      $('#saveFavBtn').addEventListener('click', saveFavorite);
      return;
    }

    // action row
    const actionRow = document.createElement('div');
    actionRow.style.marginBottom = '10px';
    actionRow.innerHTML = '<button class="btn ghost small" id="saveFavBtn">Salvar conselho atual</button>';
    favoritesList.appendChild(actionRow);
    actionRow.querySelector('#saveFavBtn').addEventListener('click', saveFavorite);

    state.favorites.forEach(fav => {
      const item = document.createElement('div');
      item.className = 'favorite-item';
      const cat = tCategory(fav.category) || 'Geral';
      item.innerHTML = `
        <div>
          <p class="favorite-text">"${escapeHtml(fav.text)}"</p>
          <span class="favorite-meta">${escapeHtml(cat)} • ${escapeHtml(formatDateTime(fav.time))}</span>
        </div>
        <div class="favorite-actions">
          <button class="favorite-share" data-id="${escapeHtml(fav.id)}" aria-label="Compartilhar favorito" title="Compartilhar">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>
          </button>
          <button class="favorite-remove" data-id="${escapeHtml(fav.id)}" aria-label="Remover favorito" title="Remover">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </div>
      `;
      item.querySelector('.favorite-share').addEventListener('click', async () => {
        await shareAdviceCard(fav.text, fav.category);
      });
      item.querySelector('.favorite-remove').addEventListener('click', () => removeFavorite(fav.id));
      favoritesList.appendChild(item);
    });
  }

  // ---------- Notes ----------
  function renderNotes() {
    notesList.innerHTML = '';
    const q = normalize(noteSearchInput ? noteSearchInput.value : '');
    const filter = noteFilterSelect ? noteFilterSelect.value : 'all';
    const tagFilter = normalize(noteTagFilterInput ? noteTagFilterInput.value : '').replace(/^#/, '');
    const tagSelect = noteTagFilterSelect ? noteTagFilterSelect.value : '';
    let list = state.notes.slice();
    if (filter === 'pinned') list = list.filter(n => n.pinned);
    if (tagSelect) list = list.filter(n => (n.tags||[]).includes(tagSelect));
    if (tagFilter) list = list.filter(n => (n.tags||[]).some(t => normalize(t).includes(tagFilter)) || normalize(n.text).includes(tagFilter));
    if (q) list = list.filter(n => normalize(n.text).includes(q) || (n.tags||[]).some(t => normalize(t).includes(q)));
    list.sort((a,b) => (b.pinned?1:0)-(a.pinned?1:0) || new Date(b.time)-new Date(a.time));

    if (!list.length) {
      notesList.innerHTML = `<p class="empty-state">${state.notes.length ? 'Nenhuma anotação encontrada com esses filtros.' : 'Nenhuma anotação ainda. Escreva algo acima para guardar.'}</p>`;
      return;
    }
    list.forEach(note => {
      note.tags = Array.isArray(note.tags) ? note.tags : extractTags(note.text);
      const card = document.createElement('div');
      card.className = `note-card note-color-${note.color || 'default'} ${note.pinned ? 'pinned' : ''}`;
      const tagsHtml = (note.tags && note.tags.length) ? `<div class="note-tags">${note.tags.map(t => `<button class="note-tag" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join('')}</div>` : '';
      card.innerHTML = `
        <div class="note-top">
          <p class="note-text">${escapeHtml(note.text)}</p>
          ${note.pinned ? '<span class="note-pin" title="Fixada">📌</span>' : ''}
        </div>
        <div class="note-footer">
          <span class="note-date">${formatDateTime(note.time)}</span>
          <div class="note-actions">
            <button class="small-icon-btn" data-action="pin" title="${note.pinned ? 'Desafixar' : 'Fixar'}" aria-label="Fixar">${note.pinned ? '📌' : '📍'}</button>
            <button class="small-icon-btn" data-action="edit" title="Editar" aria-label="Editar anotação">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
            </button>
            <button class="small-icon-btn" data-action="copy" title="Copiar" aria-label="Copiar anotação">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            </button>
            <button class="small-icon-btn danger" data-action="delete" title="Excluir" aria-label="Excluir anotação">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2M7 6l1 13h8l1-13"/></svg>
            </button>
          </div>
        </div>
        ${tagsHtml}
      `;
      card.querySelector('[data-action="pin"]').addEventListener('click', () => {
        note.pinned = !note.pinned; saveState(); renderNotes();
      });
      card.querySelector('[data-action="edit"]').addEventListener('click', () => {
        const next = prompt('Editar anotação:', note.text);
        if (next === null) return;
        const trimmed = next.trim();
        if (!trimmed) { showToast('A anotação não pode ficar vazia.'); return; }
        note.text = trimmed;
        note.tags = Array.from(new Set([...(note.tags||[]), ...extractTags(trimmed)])).slice(0,8);
        note.time = nowISO();
        saveState(); renderNotes(); showToast('Anotação atualizada.');
      });
      card.querySelector('[data-action="copy"]').addEventListener('click', () => {
        const text = note.text;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast('Anotação copiada!')).catch(() => fallbackCopy(text));
        } else { fallbackCopy(text); }
      });
      card.querySelector('[data-action="delete"]').addEventListener('click', () => {
        if (!confirm('Excluir esta anotação?')) return;
        state.notes = state.notes.filter(n => n.id !== note.id);
        saveState(); renderNotes(); showToast('Anotação excluída.');
      });
      card.querySelectorAll('.note-tag').forEach(btn => {
        btn.addEventListener('click', () => {
          if (noteTagFilterInput) { noteTagFilterInput.value = btn.dataset.tag || ''; }
          renderNotes();
        });
      });
      notesList.appendChild(card);
    });
  }

  function addNote() {
    const text = noteInput.value.trim();
    if (!text) { showToast('Escreva uma anotação primeiro.'); return; }
    const tags = normalizeTagsInput(noteTagsInput ? noteTagsInput.value : '');
    const color = noteColorSelect ? noteColorSelect.value : 'default';
    const mergedTags = Array.from(new Set([...tags, ...extractTags(text)])).slice(0,8);
    ensureCustomTagsExist(mergedTags);
    const note = { id: uid(), text, time: nowISO(), pinned:false, color: color || 'default', tags: mergedTags };
    state.notes.unshift(note);
    saveState();
    noteInput.value = '';
    if (noteTagsInput) noteTagsInput.value = '';
    if (noteColorSelect) noteColorSelect.value = 'default';
    renderNotes();
    showToast('Anotação salva!');
  }

  // ---------- Tasks ----------
  function setTaskDone(task, done) {
    if (!task) return false;
    task.done = !!done;
    task.completedAt = done ? nowISO() : '';

    if (done && sanitizeRepeatType(task.repeatType) !== 'none') {
      const alreadyCreated = task.nextTaskId && state.tasks.some(t => t.id === task.nextTaskId);
      if (!alreadyCreated) {
        const completedOn = dayKey(new Date());
        const nextDate = nextRecurringDate(task, completedOn);
        if (nextDate) {
          // `recurrenceFrom` guarda o dia-âncora original (por exemplo, dia 31)
          // para que as próximas ocorrências mensais não derivem para dia 28.
          const recurrenceFrom = isValidDateStr(task.recurrenceFrom)
            ? task.recurrenceFrom
            : (isValidDateStr(task.due) ? task.due : completedOn);
          const nextTask = {
            id: uid(),
            text: task.text,
            done: false,
            time: nowISO(),
            completedAt: '',
            priority: task.priority || 'media',
            due: nextDate,
            tags: Array.isArray(task.tags) ? task.tags.slice() : [],
            repeatType: task.repeatType,
            repeatDays: Array.isArray(task.repeatDays) ? task.repeatDays.slice() : [],
            recurrenceFrom,
            nextTaskId: ''
          };
          task.nextTaskId = nextTask.id;
          state.tasks.unshift(nextTask);
        }
      }
    }
    return true;
  }

  function renderTasks() {
    tasksList.innerHTML = '';
    const total = state.tasks.length;
    const doneCount = state.tasks.filter(t => t.done).length;
    tasksSummary.textContent = total ? `${doneCount} de ${total} tarefa(s) concluída(s)` : '';

    const q = normalize(taskSearchInput ? taskSearchInput.value : '');
    const status = taskStatusFilter ? taskStatusFilter.value : 'all';
    const prioFilter = taskPriorityFilter ? taskPriorityFilter.value : 'all';
    const sort = taskSortSelect ? taskSortSelect.value : 'created';
    const tagFilter = taskTagFilterSelect ? taskTagFilterSelect.value : '';

    let list = state.tasks.filter(t => {
      if (q && !normalize(t.text).includes(q) && !(t.tags || []).some(tag => normalize(tag).includes(q))) return false;
      if (status === 'pending' && t.done) return false;
      if (status === 'done' && !t.done) return false;
      if (prioFilter !== 'all' && (t.priority || 'media') !== prioFilter) return false;
      if (tagFilter && !(t.tags || []).includes(tagFilter)) return false;
      return true;
    });

    list.sort((a,b) => {
      if (sort === 'priority') return (priorityWeight(b.priority)-priorityWeight(a.priority)) || (a.done===b.done?0:(a.done?1:-1)) || new Date(b.time)-new Date(a.time);
      if (sort === 'due') {
        const ad = a.due || '9999-99-99'; const bd = b.due || '9999-99-99';
        return (a.done===b.done?0:(a.done?1:-1)) || ad.localeCompare(bd) || new Date(b.time)-new Date(a.time);
      }
      return (a.done===b.done?0:(a.done?1:-1)) || new Date(b.time)-new Date(a.time);
    });

    if (!list.length) {
      tasksList.innerHTML = `<p class="empty-state">${state.tasks.length ? 'Nenhuma tarefa encontrada com esses filtros.' : 'Nenhuma tarefa ainda. Adicione algo que você quer fazer.'}</p>`;
      return;
    }

    list.forEach(task => {
      const item = document.createElement('div');
      item.className = `task-item ${task.done ? 'done' : ''}`;
      const prio = task.priority || 'media';
      const dueBadge = task.due ? `<span class="badge ${isOverdue(task.due, task.done) ? 'overdue' : (isDueSoon(task.due, task.done) ? 'due-soon' : '')}">📅 ${escapeHtml(formatDateShort(task.due))}${isOverdue(task.due, task.done) ? ' (atrasada)' : ''}</span>` : '';
      const repeat = repeatLabel(task);
      const repeatBadge = repeat ? `<span class="badge repeat-badge" title="Repetição">🔁 ${escapeHtml(repeat)}</span>` : '';
      const tags = Array.isArray(task.tags) ? task.tags : [];
      const tagsHtml = tags.length ? `<div class="task-tags">${tags.map(t => `<button class="note-tag task-tag" data-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join('')}</div>` : '';
      item.innerHTML = `
        <input class="task-check" type="checkbox" ${task.done ? 'checked' : ''} aria-label="Marcar tarefa">
        <div class="task-main">
          <span class="task-text">${escapeHtml(task.text)}</span>
          <div class="task-meta">
            <span class="badge priority-${escapeHtml(prio)}">${priorityLabel(prio)}</span>
            ${dueBadge}
            ${repeatBadge}
          </div>
          ${tagsHtml}
        </div>
        <div class="task-actions">
          <button class="small-icon-btn" data-action="edit" title="Editar" aria-label="Editar tarefa">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
          </button>
          <button class="task-delete" aria-label="Excluir tarefa" title="Excluir">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </div>
      `;
      item.querySelector('.task-check').addEventListener('change', (e) => {
        setTaskDone(task, e.target.checked);
        saveState(); renderTasks();
        if (task.done && sanitizeRepeatType(task.repeatType) !== 'none') {
          showToast(`Tarefa concluída. A próxima ocorrência foi criada para ${formatDateShort(nextRecurringDate(task, dayKey(new Date())))}.`);
        }
      });
      item.querySelector('[data-action="edit"]').addEventListener('click', () => {
        const next = prompt('Editar tarefa:', task.text);
        if (next === null) return;
        const trimmed = next.trim();
        if (!trimmed) { showToast('A tarefa não pode ficar vazia.'); return; }
        task.text = trimmed;
        // quick due/priority edit
        const p = prompt('Prioridade (alta, media, baixa):', task.priority || 'media');
        if (p !== null) {
          const pn = normalize(p);
          if (['alta','media','baixa'].includes(pn)) task.priority = pn;
        }
        const d = prompt('Prazo (AAAA-MM-DD) ou vazio para remover:', task.due || '');
        if (d !== null) {
          const nd = d.trim();
          if (!nd) { task.due = ''; task.recurrenceFrom = ''; }
          else if (isValidDateStr(nd)) { task.due = nd; task.recurrenceFrom = nd; }
          else showToast('Prazo inválido. Use o formato AAAA-MM-DD.');
        }
        const tg = prompt('Tags (separadas por vírgula):', (task.tags||[]).join(', '));
        if (tg !== null) { task.tags = normalizeTagsInput(tg); ensureCustomTagsExist(task.tags); }
        const rp = prompt('Repetição (Não repetir, Todo dia, Dias úteis, Toda semana, Todo mês):', repeatPromptLabel(task.repeatType));
        if (rp !== null) task.repeatType = repeatTypeFromPrompt(rp);
        saveState(); renderTasks(); showToast('Tarefa atualizada.');
      });
      item.querySelector('.task-delete').addEventListener('click', () => {
        state.tasks = state.tasks.filter(t => t.id !== task.id);
        saveState(); renderTasks();
      });
      item.querySelectorAll('.task-tag').forEach(btn => {
        btn.addEventListener('click', () => { if (taskSearchInput) taskSearchInput.value = btn.dataset.tag || ''; renderTasks(); });
      });
      tasksList.appendChild(item);
    });
  }

  function clearDoneTasks() {
    const doneCount = state.tasks.filter(t => t.done).length;
    if (!doneCount) { showToast('Não há tarefas concluídas para limpar.'); return; }
    if (!confirm(`Remover ${doneCount} tarefa(s) concluída(s)?`)) return;
    state.tasks = state.tasks.filter(t => !t.done);
    saveState(); renderTasks(); showToast('Tarefas concluídas removidas.');
  }

  function addTask() {
    const text = taskInput.value.trim();
    if (!text) { showToast('Escreva uma tarefa primeiro.'); return; }
    const priority = taskPrioritySelect ? taskPrioritySelect.value : 'media';
    const due = taskDueInput ? taskDueInput.value : '';
    const tags = normalizeTagsInput(taskTagsInput ? taskTagsInput.value : '');
    const repeatType = sanitizeRepeatType(taskRepeatSelect ? taskRepeatSelect.value : 'none');
    ensureCustomTagsExist(tags);
    state.tasks.unshift({ id: uid(), text, done: false, time: nowISO(), completedAt: '', priority: priority || 'media', due: due || '', tags, repeatType, repeatDays: [], nextTaskId: '' });
    saveState();
    taskInput.value = '';
    if (taskDueInput) taskDueInput.value = '';
    if (taskPrioritySelect) taskPrioritySelect.value = 'media';
    if (taskTagsInput) taskTagsInput.value = '';
    if (taskRepeatSelect) taskRepeatSelect.value = 'none';
    renderTasks();
    showToast('Tarefa adicionada.');
  }

  // ---------- Tela "Hoje", check-in e hábitos ----------
  const TODAY_MOOD_OPTIONS = [
    { mood: 'otimo', label: 'Ótimo', emoji: '😄' },
    { mood: 'bem', label: 'Bem', emoji: '🙂' },
    { mood: 'ok', label: 'Mais ou menos', emoji: '😐' },
    { mood: 'triste', label: 'Triste', emoji: '😔' },
    { mood: 'ansioso', label: 'Ansioso(a)', emoji: '😰' },
    { mood: 'cansado', label: 'Cansado(a)', emoji: '😴' }
  ];

  let todaySelectedMood = '';

  function getTodayCheckin() {
    const today = dayKey(new Date());
    return (state.checkins || []).find(c => c.date === today) || null;
  }

  function checkinMoodScore(mood) {
    return ({ otimo: 5, bem: 4, ok: 3, cansado: 2, ansioso: 2, triste: 1 }[mood] || 0);
  }

  function renderTodayCheckin() {
    if (!todayMoodRow) return;
    const checkin = getTodayCheckin();
    todaySelectedMood = checkin ? checkin.mood : '';
    todayMoodRow.innerHTML = TODAY_MOOD_OPTIONS.map(option => `
      <button class="today-mood-option${todaySelectedMood === option.mood ? ' selected' : ''}" type="button" data-mood="${option.mood}">
        <span>${option.emoji}</span><small>${option.label}</small>
      </button>`).join('');
    todayMoodRow.querySelectorAll('[data-mood]').forEach(btn => {
      btn.addEventListener('click', () => {
        todaySelectedMood = btn.dataset.mood || '';
        todayMoodRow.querySelectorAll('[data-mood]').forEach(item => item.classList.toggle('selected', item.dataset.mood === todaySelectedMood));
      });
    });
    if (todayEnergy) todayEnergy.value = checkin ? checkin.energy : '';
    if (todaySleep) todaySleep.value = checkin && checkin.sleep ? checkin.sleep : '';
    if (todayGratitude) todayGratitude.value = checkin ? checkin.gratitude : '';
    renderCheckinInsights();
  }

  function renderCheckinInsights() {
    if (!todayInsights) return;
    const list = (state.checkins || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (list.length < 2) {
      todayInsights.textContent = 'Registre mais alguns dias para eu encontrar padrões de energia, sono e humor.';
      return;
    }
    const average = (items, getter) => items.length ? items.reduce((sum, item) => sum + getter(item), 0) / items.length : 0;
    const latest = list.slice(0, 7);
    const previous = list.slice(7, 14);
    const energyNow = average(latest, c => c.energy || 0);
    const energyBefore = average(previous, c => c.energy || 0);
    const moodNow = average(latest, c => checkinMoodScore(c.mood));
    const moodBefore = average(previous, c => checkinMoodScore(c.mood));
    const sleepAvg = average(latest.filter(c => c.sleep > 0), c => c.sleep);
    const parts = [];

    if (previous.length) {
      const energyDelta = energyNow - energyBefore;
      const moodDelta = moodNow - moodBefore;
      if (Math.abs(energyDelta) >= 0.4 || Math.abs(moodDelta) >= 0.4) {
        const direction = energyDelta + moodDelta >= 0 ? 'tá um pouco melhor' : 'pode estar mais pesado';
        parts.push(`Sua energia e seu humor ${direction} nesta semana.`);
      }
    }
    if (sleepAvg) parts.push(`Você tem dormido ${sleepAvg.toFixed(1).replace('.', ',')} h por dia, em média.`);

    const byWeekday = {};
    list.forEach(c => {
      const date = new Date(`${c.date}T12:00:00`);
      if (Number.isNaN(date.getTime())) return;
      const day = date.getDay();
      if (!byWeekday[day]) byWeekday[day] = [];
      byWeekday[day].push(c);
    });
    const patterns = Object.keys(byWeekday)
      .map(day => ({ day: Number(day), items: byWeekday[day] }))
      .filter(entry => entry.items.length >= 2)
      .map(entry => ({
        ...entry,
        score: average(entry.items, c => (c.energy || 0) + checkinMoodScore(c.mood))
      }))
      .sort((a, b) => a.score - b.score);
    if (patterns.length) {
      const pattern = patterns[0];
      parts.push(`Seus dias de ${WEEKDAY_NAMES[pattern.day]} tendem a ser os mais pesados — talvez valha reduzir a carga nesse dia.`);
    }

    todayInsights.textContent = parts.length ? parts.join(' ') : 'Continue registrando: com alguns dias, os padrões ficam mais claros.';
  }

  function saveTodayCheckin() {
    if (!todaySelectedMood) {
      showToast('Escolha como você está se sentindo.');
      return;
    }
    const energy = Math.max(1, Math.min(5, parseInt(todayEnergy && todayEnergy.value, 10) || 3));
    const sleep = Math.max(0, Math.min(24, parseFloat(todaySleep && todaySleep.value) || 0));
    const gratitude = String(todayGratitude && todayGratitude.value || '').trim().slice(0, 240);
    const today = dayKey(new Date());
    const entry = { id: uid(), date: today, mood: todaySelectedMood, energy, sleep, gratitude, time: nowISO() };
    const existing = (state.checkins || []).findIndex(c => c.date === today);
    if (existing >= 0) state.checkins[existing] = entry;
    else state.checkins.unshift(entry);
    state.checkins = sanitizeCheckins(state.checkins);
    saveState();
    renderTodayCheckin();
    renderToday();
    showToast('Check-in salvo. Obrigada por cuidar de você 🌙');
  }

  function habitIconForTitle(title) {
    const n = normalize(title);
    if (n.includes('agua') || n.includes('beber')) return '💧';
    if (n.includes('leitura') || n.includes('ler') || n.includes('estudar') || n.includes('estudo')) return '📚';
    if (n.includes('caminhada') || n.includes('caminhar') || n.includes('exercicio')) return '🚶';
    if (n.includes('meditar') || n.includes('meditacao') || n.includes('yoga')) return '🧘';
    if (n.includes('sono') || n.includes('dormir')) return '🌙';
    if (n.includes('comida') || n.includes('alimentacao') || n.includes('almocar')) return '🥗';
    return '⭐';
  }

  function habitStreak(habit) {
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

  function renderTodayHabits() {
    if (!todayHabitsList) return;
    const habits = state.habits || [];
    if (!habits.length) {
      todayHabitsList.innerHTML = '<p class="empty-state">Nenhum hábito ainda. Comece com algo pequeno e fácil de repetir.</p>';
      return;
    }
    const today = dayKey(new Date());
    todayHabitsList.innerHTML = habits.map(habit => {
      const done = !!habit.logs[today];
      const streak = habitStreak(habit);
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const key = dayKey(date);
        days.push(`<span class="habit-day${habit.logs[key] ? ' done' : ''}" title="${key}"></span>`);
      }
      return `
        <div class="habit-item${done ? ' done' : ''}">
          <div class="habit-icon">${escapeHtml(habit.icon || '⭐')}</div>
          <div class="habit-main">
            <div class="habit-title">${escapeHtml(habit.title)}</div>
            <div class="habit-meta">${streak} dia(s) de sequência${habit.reminderTime ? ` • lembrete às ${escapeHtml(habit.reminderTime)}` : ''}</div>
            <div class="habit-week">${days.join('')}</div>
          </div>
          <button class="btn ${done ? 'ghost' : 'primary'} small" type="button" data-habit-toggle="${escapeHtml(habit.id)}">${done ? 'Feito ✓' : 'Marcar'}</button>
          <button class="small-icon-btn danger" type="button" data-habit-delete="${escapeHtml(habit.id)}" aria-label="Excluir hábito" title="Excluir">×</button>
        </div>`;
    }).join('');

    todayHabitsList.querySelectorAll('[data-habit-toggle]').forEach(btn => {
      btn.addEventListener('click', () => toggleTodayHabit(btn.dataset.habitToggle));
    });
    todayHabitsList.querySelectorAll('[data-habit-delete]').forEach(btn => {
      btn.addEventListener('click', () => deleteTodayHabit(btn.dataset.habitDelete));
    });
  }

  function addTodayHabit() {
    if (!todayHabitInput) return;
    const title = todayHabitInput.value.trim().slice(0, 40);
    if (!title) { showToast('Escreva o nome do hábito.'); return; }
    if ((state.habits || []).some(h => normalize(h.title) === normalize(title))) {
      showToast('Esse hábito já está na lista.');
      return;
    }
    const reminderTime = normalizeTimeStr(todayHabitTime ? todayHabitTime.value : '');
    state.habits.push({
      id: uid(),
      title,
      icon: habitIconForTitle(title),
      reminderTime,
      createdAt: nowISO(),
      logs: {}
    });
    state.habits = sanitizeHabits(state.habits);
    saveState();
    todayHabitInput.value = '';
    if (todayHabitTime) todayHabitTime.value = '';
    renderTodayHabits();
    renderToday();
    syncRemindersToServer();
    showToast('Hábito adicionado.');
  }

  function markTodayHabit(id) {
    const habit = (state.habits || []).find(h => h.id === id);
    if (!habit) return false;
    if (!habit.logs) habit.logs = {};
    const today = dayKey(new Date());
    if (habit.logs[today]) return true;
    habit.logs[today] = true;
    saveState();
    renderTodayHabits();
    renderToday();
    syncRemindersToServer();
    return true;
  }

  function toggleTodayHabit(id) {
    const habit = (state.habits || []).find(h => h.id === id);
    if (!habit) return;
    const today = dayKey(new Date());
    if (!habit.logs) habit.logs = {};
    if (habit.logs[today]) delete habit.logs[today];
    else habit.logs[today] = true;
    saveState();
    renderTodayHabits();
    renderToday();
    syncRemindersToServer();
  }

  function deleteTodayHabit(id) {
    const habit = (state.habits || []).find(h => h.id === id);
    if (!habit) return;
    if (!confirm(`Excluir o hábito "${habit.title}"?`)) return;
    state.habits = state.habits.filter(h => h.id !== id);
    saveState();
    renderTodayHabits();
    renderToday();
    syncRemindersToServer();
  }

  function renderTodayGoal() {
    if (!todayGoal) return;
    const goal = nextGoal();
    if (!goal) {
      todayGoal.innerHTML = '<p class="empty-state">Nenhuma meta em andamento. Crie uma em <strong>Perfil → Metas</strong>.</p>';
      return;
    }
    todayGoal.innerHTML = `
      <div class="today-goal">
        <div class="today-goal-head"><strong>${escapeHtml(goal.title)}</strong><span>${goal.progress}%</span></div>
        <div class="profile-goal-bar"><span style="width:${goal.progress}%"></span></div>
        <div class="profile-goal-actions">
          <button class="btn ghost small" type="button" data-today-goal="-10">−10%</button>
          <button class="btn ghost small" type="button" data-today-goal="10">+10%</button>
          <button class="btn ghost small" type="button" data-today-goal="done">Concluir</button>
        </div>
      </div>`;
    todayGoal.querySelectorAll('[data-today-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.todayGoal;
        if (action === 'done') toggleGoalDone(goal.id);
        else updateGoalProgress(goal.id, parseInt(action, 10) || 0);
        renderTodayGoal();
        renderToday();
      });
    });
  }

  function addTodayQuickTask(text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    state.tasks.unshift({
      id: uid(),
      text: clean,
      done: false,
      time: nowISO(),
      completedAt: '',
      priority: 'media',
      due: normalize(clean).includes('amanha') ? dayKey(tomorrow) : dayKey(new Date()),
      tags: [],
      repeatType: 'none',
      repeatDays: [],
      nextTaskId: ''
    });
    saveState();
    renderTasks();
    renderToday();
    showToast('Tarefa adicionada para hoje.');
  }

  function renderToday() {
    if (!todayDateLine) return;
    const today = dayKey(new Date());
    const dateText = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    todayDateLine.textContent = dateText.charAt(0).toUpperCase() + dateText.slice(1);
    if (todayGreeting) {
      const hour = new Date().getHours();
      const hello = hour < 12 ? 'Bom dia' : (hour < 18 ? 'Boa tarde' : 'Boa noite');
      const name = getDisplayName();
      todayGreeting.textContent = name ? `${hello}, ${name}!` : `${hello}!`;
    }

    const dueTasks = state.tasks.filter(t => !t.done && t.due && t.due <= today);
    const reminders = (state.reminders || []).filter(r => r.enabled && (!r.date || r.date === today));
    const pendingHabits = (state.habits || []).filter(h => !(h.logs && h.logs[today])).length;
    if (todaySummaryLine) {
      const bits = [];
      if (dueTasks.length) bits.push(`${dueTasks.length} tarefa(s)`);
      if (reminders.length) bits.push(`${reminders.length} lembrete(s)`);
      if (pendingHabits) bits.push(`${pendingHabits} hábito(s)`);
      todaySummaryLine.textContent = bits.length ? `Hoje: ${bits.join(' • ')}.` : 'Nada pendente por aqui. Aproveite o dia 🌙';
    }
    if (todayMusic) {
      const music = getMusicOfTheDay();
      todayMusic.textContent = `${music.title} — ${music.artist}`;
    }
    if (todaySign) {
      const sign = state.settings.zodiac && ZODIAC[state.settings.zodiac];
      todaySign.textContent = sign ? `${sign.emoji} ${sign.name}` : 'Escolha no Perfil';
    }
    if (todayAdvice) {
      const advice = getDailyAdvice();
      todayAdvice.textContent = advice && advice.text ? advice.text : 'Peça um conselho para começar.';
    }

    if (todayQuickChips) {
      const chips = ['Revisar anotações', 'Beber água', 'Ler 10 minutos', 'Planejar amanhã'];
      todayQuickChips.innerHTML = chips.map(text => `<button class="profile-chip" type="button" data-quick-task="${escapeHtml(text)}">+ ${escapeHtml(text)}</button>`).join('');
      todayQuickChips.querySelectorAll('[data-quick-task]').forEach(btn => {
        btn.addEventListener('click', () => addTodayQuickTask(btn.dataset.quickTask));
      });
    }

    if (todayTasksList) {
      todayTasksList.innerHTML = dueTasks.length ? dueTasks.map(task => `
        <label class="today-task-row${isOverdue(task.due, false) ? ' overdue' : ''}">
          <input class="task-check" type="checkbox" data-today-task="${escapeHtml(task.id)}" />
          <span><strong>${escapeHtml(task.text)}</strong><small>${escapeHtml(formatDateShort(task.due))}${isOverdue(task.due, false) ? ' • atrasada' : ''} • ${priorityLabel(task.priority)}</small></span>
        </label>`).join('') : '<p class="empty-state">Nenhuma tarefa com prazo para hoje.</p>';
      todayTasksList.querySelectorAll('[data-today-task]').forEach(input => {
        input.addEventListener('change', () => {
          const task = state.tasks.find(t => t.id === input.dataset.todayTask);
          if (!task) return;
          setTaskDone(task, input.checked);
          saveState();
          renderTasks();
          renderToday();
        });
      });
    }

    if (todayRemindersList) {
      todayRemindersList.innerHTML = reminders.length ? reminders.map(rem => `
        <div class="today-reminder-row"><span>⏰ ${escapeHtml(rem.time)}</span><strong>${escapeHtml(rem.text)}</strong></div>`).join('') : '<p class="empty-state">Nenhum lembrete para hoje.</p>';
    }

    renderTodayCheckin();
    renderTodayHabits();
    renderTodayGoal();
    updateTimerUI();
  }

  // ---------- Timer de foco ----------
  let timerIntervalId = null;
  let timerTimeoutId = null;

  function timerRemaining() {
    const endsAt = Number(state.timer && state.timer.endsAt) || 0;
    return Math.max(0, endsAt - Date.now());
  }

  function formatTimer(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function updateTimerUI() {
    const remaining = timerRemaining();
    const running = remaining > 0;
    if (timerChip) {
      timerChip.style.display = running ? '' : 'none';
      if (timerChipText) timerChipText.textContent = formatTimer(remaining);
    }
    if (todayTimerInfo) {
      if (running) {
        const label = state.timer.label || 'Foco';
        todayTimerInfo.textContent = `${label}: ${formatTimer(remaining)} restantes.`;
      } else {
        todayTimerInfo.textContent = 'Nenhum timer rodando.';
      }
    }
    if (todayTimerActions) todayTimerActions.style.display = running ? '' : 'none';
  }

  function scheduleTimerCompletion() {
    if (timerTimeoutId) clearTimeout(timerTimeoutId);
    timerTimeoutId = null;
    const remaining = timerRemaining();
    if (remaining <= 0) return;
    timerTimeoutId = setTimeout(finishTimer, Math.min(remaining, 2147483647));
  }

  function startTimer(minutes, label) {
    const mins = Math.max(1, Math.min(180, parseInt(minutes, 10) || 25));
    state.timer = { endsAt: Date.now() + mins * 60000, label: String(label || 'Foco').slice(0, 40), notified: false };
    desbloquearConquista('primeiro_timer');
    saveState();
    scheduleTimerCompletion();
    updateTimerUI();
    showToast(`Timer de ${mins} minutos iniciado.`);
  }

  function stopTimer() {
    state.timer = { endsAt: 0, label: '', notified: false };
    if (timerTimeoutId) clearTimeout(timerTimeoutId);
    timerTimeoutId = null;
    saveState();
    updateTimerUI();
    showToast('Timer parado.');
  }

  function finishTimer() {
    if (!state.timer || !state.timer.endsAt || state.timer.notified) return;
    state.timer.notified = true;
    state.timer.endsAt = 0;
    const label = state.timer.label || 'Foco';
    saveState();
    updateTimerUI();
    notifyReminder(`⏰ ${label} concluído! Você fez uma pausa para recuperar o foco.`);
  }

  function initTimer() {
    if (timerIntervalId) clearInterval(timerIntervalId);
    timerIntervalId = setInterval(updateTimerUI, 1000);
    if (timerRemaining() > 0) scheduleTimerCompletion();
    else if (state.timer && state.timer.endsAt && !state.timer.notified) finishTimer();
  }

  // ---------- Mood ----------
  const MOOD_MESSAGES = {
    otimo: {
      amigavel: "Que maravilha! Fico muito feliz por você estar se sentindo ótimo(a). Aproveite essa energia para fazer algo que te deixe orgulhoso(a) hoje.",
      direta: "Ótimo. Aproveite essa energia para avançar na sua prioridade do dia.",
      motivacional: "Que energia boa! Use esse momento para dar um passo a mais em direção ao que você quer."
    },
    bem: {
      amigavel: "Muito bom saber que você está bem. Que tal aproveitar esse equilíbrio para cuidar de algo importante para você?",
      direta: "Bom. Mantenha o ritmo e foque no que importa hoje.",
      motivacional: "Estar bem já é uma ótima base. Continue construindo seu dia com intenção."
    },
    ok: {
      amigavel: "Dias 'mais ou menos' acontecem. Seja gentil com você e tente fazer só o essencial hoje, sem pressão.",
      direta: "Tudo bem ter um dia médio. Escolha uma prioridade e siga com calma.",
      motivacional: "Nem todo dia precisa ser incrível. O importante é não desistir de você."
    },
    triste: {
      amigavel: "Sinto muito que você esteja triste. Tudo bem sentir isso. Se puder, faça algo pequeno que te traga conforto e converse com alguém de confiança.",
      direta: "Entendo que você está triste. Tente identificar uma pequena ação que possa aliviar isso agora.",
      motivacional: "Mesmo na tristeza, você não precisa passar por isso sem apoio. Um passo pequeno de cuidado já é um ato de coragem."
    },
    ansioso: {
      amigavel: "Entendo como a ansiedade pode pesar. Tente respirar devagar por um minuto e focar só no próximo passo, um de cada vez.",
      direta: "Ansiedade alta pede pausa. Respire fundo, liste o que é urgente e faça só o próximo passo.",
      motivacional: "Você já passou por momentos difíceis antes. Respire, desacelere e confie na sua capacidade de lidar com isso."
    },
    cansado: {
      amigavel: "Você parece precisar de descanso. Se possível, faça uma pausa, beba água e respeite seus limites hoje.",
      direta: "Cansaço é sinal para reduzir o ritmo. Descanse e priorize o essencial.",
      motivacional: "Descansar também é progresso. Cuide da sua energia para voltar mais forte."
    }
  };

  function handleMoodSelect(mood, label, emoji) {
    moodCards.forEach(c => c.classList.toggle('selected', c.dataset.mood === mood));
    const tone = state.settings.tone || 'amigavel';
    const msg = (MOOD_MESSAGES[mood] && MOOD_MESSAGES[mood][tone]) || "Obrigado por compartilhar como você se sente.";
    moodResponseText.textContent = msg;

    state.moods.unshift({ id: uid(), mood, label, emoji, time: nowISO() });
    state.moods = state.moods.slice(0, 60);
    saveState();
    renderMoodHistory();
    renderMoodChart();
    showToast('Humor registrado.');
  }

  function renderMoodHistory() {
    moodHistory.innerHTML = '';
    if (!state.moods.length) {
      moodHistory.innerHTML = '<p class="empty-state">Nenhum registro ainda.</p>';
      renderMoodChart();
      return;
    }
    state.moods.slice(0, 10).forEach(entry => {
      const item = document.createElement('div');
      item.className = 'mood-history-item';
      item.innerHTML = `
        <span class="mood-history-emoji">${escapeHtml(entry.emoji || '')}</span>
        <span class="mood-history-label">${escapeHtml(entry.label || entry.mood)}</span>
        <span class="mood-history-date">${formatDateTime(entry.time)}</span>
      `;
      moodHistory.appendChild(item);
    });
    renderMoodChart();
  }

  function moodScore(mood) {
    return ({ otimo:5, bem:4, ok:3, cansado:2, ansioso:2, triste:1 }[mood] || 3);
  }
  function moodLabelByScore(score) {
    if (score >= 4.2) return 'ótimo';
    if (score >= 3.4) return 'bom';
    if (score >= 2.6) return 'misto';
    if (score >= 1.8) return 'difícil';
    return 'bem difícil';
  }

  function renderMoodChart() {
    if (!moodChart) return;
    moodChart.innerHTML = '';
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = dayKey(d);
      const entries = state.moods.filter(m => dayKey(new Date(m.time)) === key);
      const latest = entries[0] || null;
      const avg = entries.length ? (entries.reduce((s,e)=>s+moodScore(e.mood),0)/entries.length) : 0;
      days.push({ key, date:d, latest, avg });
    }
    const max = 5;
    days.forEach(day => {
      const wrap = document.createElement('div');
      wrap.className = 'mood-bar-wrap';
      const bar = document.createElement('div');
      const h = day.avg ? Math.max(10, Math.round((day.avg / max) * 100)) : 10;
      bar.className = 'mood-bar' + (day.avg ? '' : ' mood-bar-empty');
      bar.style.height = h + 'px';
      bar.title = day.avg ? `Média: ${day.avg.toFixed(1)}/5` : 'Sem registro';
      const emoji = document.createElement('div');
      emoji.className = 'mood-bar-emoji';
      emoji.textContent = day.latest ? (day.latest.emoji || '•') : '·';
      const label = document.createElement('div');
      label.className = 'mood-bar-label';
      label.textContent = day.date.toLocaleDateString('pt-BR', { weekday:'short' }).replace('.', '');
      wrap.appendChild(bar);
      wrap.appendChild(emoji);
      wrap.appendChild(label);
      moodChart.appendChild(wrap);
    });
    if (moodChartSummary) {
      const valid = days.filter(d => d.avg > 0);
      if (!valid.length) { moodChartSummary.textContent = 'Registre seu humor para ver um resumo dos últimos 7 dias.'; return; }
      const avg = valid.reduce((s,d)=>s+d.avg,0)/valid.length;
      const trend = valid.length >= 2 ? (valid[valid.length-1].avg - valid[0].avg) : 0;
      let tip = 'Continue se observando com carinho.';
      if (avg < 2.6) tip = 'Sua semana parece pesada. Tente passos pequenos de cuidado e descanso.';
      else if (avg < 3.6) tip = 'Semana mista. Pequenas rotinas podem trazer mais equilíbrio.';
      else tip = 'Boa consistência emocional. Aproveite para manter hábitos que te fazem bem.';
      const trendText = trend > 0.4 ? ' (tendência de melhora)' : (trend < -0.4 ? ' (tendência de queda)' : '');
      moodChartSummary.textContent = `Resumo de 7 dias: humor ${moodLabelByScore(avg)}${trendText}. ${tip}`;
    }
  }

  // ---------- Settings / Reminders / Onboarding / PWA ----------
  function renderRemindersSettings() {
    if (!remindersList) return;
    remindersList.innerHTML = '';
    if (!state.reminders.length) {
      remindersList.innerHTML = '<p class="empty-state reminder-empty">Nenhum lembrete ainda. Clique em “+ Lembrete”.</p>';
      return;
    }
    state.reminders
      .slice()
      .sort((a,b)=> (a.time||'').localeCompare(b.time||''))
      .forEach(rem => {
        const item = document.createElement('div');
        item.className = 'reminder-item';
        item.innerHTML = `
          <label class="toggle reminder-toggle" title="Ativar/desativar">
            <input type="checkbox" ${rem.enabled ? 'checked' : ''} data-action="toggle">
            <span class="toggle-ui" aria-hidden="true"></span>
          </label>
          <div class="reminder-main">
            <div class="reminder-time">${escapeHtml(rem.time || '09:00')}${rem.date ? ` • ${escapeHtml(formatDateShort(rem.date))}` : ' • diário'}</div>
            <div class="reminder-text">${escapeHtml(rem.text || '')}</div>
          </div>
          <div class="reminder-actions">
            <button class="small-icon-btn" data-action="edit" title="Editar">✏️</button>
            <button class="small-icon-btn danger" data-action="delete" title="Excluir">🗑️</button>
          </div>
        `;
        item.querySelector('[data-action="toggle"]').addEventListener('change', (e) => {
          rem.enabled = e.target.checked;
          saveState();
          syncRemindersToServer();
          showToast(rem.enabled ? 'Lembrete ativado.' : 'Lembrete desativado.');
        });
        item.querySelector('[data-action="edit"]').addEventListener('click', () => {
          const text = prompt('Mensagem do lembrete:', rem.text || '');
          if (text === null) return;
          const time = prompt('Horário (HH:MM):', rem.time || '09:00');
          if (time === null) return;
          const date = prompt('Data (AAAA-MM-DD) ou vazio para diário:', rem.date || '');
          if (date === null) return;
          rem.text = (text.trim() || 'Lembrete da Luna').slice(0,140);
          const nt = normalizeTimeStr(time);
          if (nt) rem.time = nt;
          else showToast('Horário inválido. Use o formato HH:MM.');
          const nd = date.trim();
          if (!nd) rem.date = '';
          else if (isValidDateStr(nd)) rem.date = nd;
          else showToast('Data inválida. Use o formato AAAA-MM-DD.');
          rem.lastFired = '';
          saveState(); renderRemindersSettings(); syncRemindersToServer(); showToast('Lembrete atualizado.');
        });
        item.querySelector('[data-action="delete"]').addEventListener('click', () => {
          if (!confirm('Excluir este lembrete?')) return;
          state.reminders = state.reminders.filter(r => r.id !== rem.id);
          saveState(); renderRemindersSettings(); syncRemindersToServer(); showToast('Lembrete excluído.');
        });
        remindersList.appendChild(item);
      });
  }

  function addReminderManual() {
    const time = prompt('Horário do lembrete (HH:MM):', '09:00');
    if (time === null) return;
    const text = prompt('Mensagem do lembrete:', 'Hora de cuidar de você.');
    if (text === null) return;
    const date = prompt('Data (AAAA-MM-DD) ou deixe vazio para diário:', '');
    const nt = normalizeTimeStr(time);
    if (!nt) { showToast('Horário inválido. Use o formato HH:MM.'); return; }
    const nd = (date || '').trim();
    if (nd && !isValidDateStr(nd)) { showToast('Data inválida. Use o formato AAAA-MM-DD.'); return; }
    const rem = {
      id: uid(),
      enabled: true,
      time: nt,
      text: (text.trim() || 'Lembrete da Luna').slice(0,140),
      date: nd,
      createdAt: nowISO(),
      lastFired: ''
    };
    state.reminders.push(rem);
    ensureNativeNotificationsOnAPK();
    saveState();
    renderRemindersSettings();
    showToast('Lembrete adicionado.');
  }

  async function ensureNotificationPermission(showResult = true) {
    // No APK a permissão é pedida pelo próprio Android ao abrir o app
    // (POST_NOTIFICATIONS); os lembretes usam alarmes nativos.
    if (nativeBridge()) return true;
    if (!('Notification' in window)) {
      if (showResult) showToast('Este navegador não suporta notificações.');
      return false;
    }
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') {
      if (showResult) showToast('Permissão de notificação negada no navegador.');
      return false;
    }
    try {
      const p = await Notification.requestPermission();
      if (p === 'granted') { if (showResult) showToast('Notificações ativadas.'); return true; }
      if (showResult) showToast('Notificações não foram ativadas.');
      return false;
    } catch (e) { return false; }
  }

  function notifyReminder(text) {
    showToast(text);
    // No APK a notificação é entregue por um alarme nativo do Android,
    // que dispara mesmo com o app fechado — evita notificação duplicada.
    if (nativeBridge()) return;
    if (!state.settings.notificationsEnabled) {
      if (state.settings.pushEnabled) markFiredRemotely(text);
      return;
    }
    if (!('Notification' in window)) {
      if (state.settings.pushEnabled) markFiredRemotely(text);
      return;
    }
    if (Notification.permission !== 'granted') {
      if (state.settings.pushEnabled) markFiredRemotely(text);
      return;
    }
    try {
      new Notification('Luna', { body: text, icon: 'icon-192.png' });
    } catch (e) { /* ignore */ }
    markFiredRemotely(text);
  }

  // ---------- Lembretes nativos no APK (ponte com o Android) ----------
  // No APK, o Android agenda alarmes de verdade (AlarmManager), que disparam
  // mesmo com o app fechado, sem internet e após reiniciar o celular. O app
  // apenas envia a lista de horários para a parte nativa.
  function nativeBridge() {
    try {
      if (typeof window === 'undefined') return null;
      const b = window.LunaNative;
      return b && typeof b.setReminders === 'function' ? b : null;
    } catch (e) { return null; }
  }

  function buildNativeSchedule() {
    const out = [];
    const now = Date.now();
    const horizonDays = 30;
    const push = (id, text, at) => {
      if (!Number.isFinite(at) || at < now - 60000) return;
      out.push({
        id: String(id || ''),
        text: String(text || 'Lembrete da Luna').slice(0, 200),
        at
      });
    };
    const days = [];
    for (let d = 0; d < horizonDays; d++) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() + d);
      days.push(dayKey(day));
    }
    for (const rem of (state.reminders || [])) {
      if (!rem || !rem.enabled || !rem.time) continue;
      if (rem.date) {
        push(rem.id, rem.text, new Date(`${rem.date}T${rem.time}:00`).getTime());
      } else {
        for (const key of days) {
          push(rem.id, rem.text, new Date(`${key}T${rem.time}:00`).getTime());
        }
      }
    }
    // hábitos com horário opcional também viram alarmes nativos
    for (const habit of (state.habits || [])) {
      if (!habit || !habit.reminderTime) continue;
      for (const key of days) {
        push(`habit-${habit.id}`, `Hábito: ${habit.title}`, new Date(`${key}T${habit.reminderTime}:00`).getTime());
      }
    }
    // Timer de foco: no APK ele também vira um alarme nativo de uso único.
    const timerEnd = Number(state.timer && state.timer.endsAt) || 0;
    if (timerEnd > now) {
      push('timer-foco', `Timer de foco concluído: ${state.timer.label || 'Foco'}`, timerEnd);
    }
    // lembrete antigo (formato legado), ainda suportado
    if (state.settings.reminderEnabled && state.settings.reminderTime) {
      for (const key of days) {
        push('legacy', state.settings.reminderText || 'Hora de cuidar de você.',
          new Date(`${key}T${state.settings.reminderTime}:00`).getTime());
      }
    }
    out.sort((a, b) => a.at - b.at);
    return out.slice(0, 500);
  }

  // No APK (casca WebView) o Web Push (PushManager) não existe, então as
  // notificações usam alarmes nativos do Android via ponte LunaNative.
  // Ao criar um lembrete com horário, ativamos as notificações nativas
  // automaticamente para que os alarmes sejam configurados.
  function ensureNativeNotificationsOnAPK() {
    if (nativeBridge() && !state.settings.notificationsEnabled) {
      state.settings.notificationsEnabled = true;
      saveState({ skipAutoBackup: true });
      syncNativeReminders();
    }
  }

  function syncNativeReminders() {
    const bridge = nativeBridge();
    if (!bridge) return;
    try {
      const enabled = !!state.settings.notificationsEnabled;
      bridge.setReminders(JSON.stringify(enabled ? buildNativeSchedule() : []));
    } catch (e) { /* ponte indisponível */ }
  }

  function watchNativeReminders() {
    if (!nativeBridge()) return;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) syncNativeReminders();
    });
    window.addEventListener('focus', syncNativeReminders);
    // renova a janela de agendamento de tempos em tempos
    setInterval(syncNativeReminders, 6 * 60 * 60 * 1000);
  }

  // ---------- Notificações push (Web Push / VAPID) ----------
  // O servidor de push guarda as subscriptions e dispara os lembretes mesmo
  // com o app fechado. A configuração (URL + chave pública VAPID) fica em
  // push-config.json, publicado junto com a PWA.
  const PUSH_CONFIG_URL = './push-config.json';
  let pushConfigCache = null;

  const pushStatusEl = $('#pushStatus');
  const pushEnableBtn = $('#pushEnableBtn');
  const pushDisableBtn = $('#pushDisableBtn');
  const pushTestBtn = $('#pushTestBtn');

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const output = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
    return output;
  }

  function pushSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  function getPushDeviceId() {
    if (!state.settings.pushDeviceId) {
      state.settings.pushDeviceId = uid() + '-' + Math.random().toString(36).slice(2, 8);
      saveState();
    }
    return state.settings.pushDeviceId;
  }

  async function loadPushConfig(force = false) {
    if (pushConfigCache && !force) return pushConfigCache;
    try {
      const res = await fetch(PUSH_CONFIG_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const cfg = await res.json();
      if (!cfg || !cfg.serverUrl || !cfg.vapidPublicKey) throw new Error('config incompleta');
      pushConfigCache = cfg;
      return cfg;
    } catch (e) {
      return null;
    }
  }

  function setPushStatus(text, kind) {
    if (!pushStatusEl) return;
    pushStatusEl.textContent = text;
    pushStatusEl.className = 'field-hint' + (kind ? ' push-status-' + kind : '');
  }

  function renderPushState() {
    if (!pushEnableBtn) return;
    const supported = pushSupported();
    const on = !!state.settings.pushEnabled;
    pushEnableBtn.style.display = (!on && supported) ? '' : 'none';
    pushDisableBtn.style.display = on ? '' : 'none';
    pushTestBtn.style.display = on ? '' : 'none';

    if (!supported) {
      if (nativeBridge()) {
        setPushStatus('Neste app, os lembretes usam alarmes do próprio celular: funcionam com o app fechado e sem internet. Ative em “Notificações” acima.', 'ok');
      } else {
        setPushStatus('Este navegador/app não suporta push. No Chrome do celular, instale a Luna na tela inicial para ativar.', 'warn');
      }
      return;
    }
    if (on) setPushStatus('Push ativado — você recebe avisos mesmo com o app fechado.', 'ok');
    else setPushStatus('Ative para receber lembretes mesmo com o app fechado.', 'idle');
  }

  async function getPushSubscription() {
    if (!pushSupported()) return null;
    const reg = await navigator.serviceWorker.ready;
    if (!reg.pushManager) return null;
    const existing = await reg.pushManager.getSubscription();
    if (existing) return existing;
    const cfg = await loadPushConfig();
    if (!cfg) throw new Error('Não foi possível carregar a configuração do push.');
    return reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(cfg.vapidPublicKey)
    });
  }

  async function postToPushServer(path, body, cfg) {
    const config = cfg || (await loadPushConfig());
    if (!config) throw new Error('Servidor de push não configurado.');
    const url = String(config.serverUrl).replace(/\/+$/, '') + path;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error('Servidor de push respondeu ' + res.status);
      return await res.json().catch(() => ({}));
    } catch (err) {
      // o endereço do servidor pode ter mudado (o tunnel reinicia):
      // recarrega a configuração e tenta uma vez com o novo endereço
      const fresh = await loadPushConfig(true);
      if (fresh && fresh.serverUrl !== config.serverUrl) {
        const res = await fetch(String(fresh.serverUrl).replace(/\/+$/, '') + path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        if (!res.ok) throw new Error('Servidor de push respondeu ' + res.status);
        return await res.json().catch(() => ({}));
      }
      throw err;
    }
  }

  function reminderItemsForServer() {
    const reminders = (state.reminders || []).map((rem) => ({
      id: rem.id,
      time: rem.time || '09:00',
      date: rem.date || '',
      text: rem.text || 'Lembrete da Luna',
      enabled: !!rem.enabled,
      lastFired: rem.lastFired || ''
    }));
    const habits = (state.habits || [])
      .filter(habit => habit && habit.reminderTime)
      .map(habit => ({
        id: `habit-${habit.id}`,
        time: habit.reminderTime,
        date: '',
        text: `Hábito do dia: ${habit.title}`,
        enabled: true,
        lastFired: habit.lastFired || ''
      }));
    return reminders.concat(habits);
  }

  async function syncRemindersToServer() {
    if (!state.settings.pushEnabled) return false;
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      await postToPushServer('/api/reminders', {
        deviceId: getPushDeviceId(),
        timezone,
        items: reminderItemsForServer()
      });
      if (pushStatusEl && /falhou ao sincronizar/i.test(pushStatusEl.textContent || '')) {
        setPushStatus('Push ativo. Lembretes sincronizados com o servidor.', 'ok');
      }
      return true;
    } catch (e) {
      setPushStatus('Push ativo, mas falhou ao sincronizar lembretes: ' + (e && e.message ? e.message : 'erro'), 'error');
      return false;
    }
  }

  async function markFiredRemotely(text) {
    if (!state.settings.pushEnabled) return;
    const rem = (state.reminders || []).find((r) => (r.text || '') === text);
    const habit = !rem && (state.habits || []).find((h) => `Hábito do dia: ${h.title}` === text);
    if (!rem && !habit) return;
    const id = rem ? rem.id : `habit-${habit.id}`;
    const date = rem ? (rem.date || '') : '';
    const time = rem ? (rem.time || '') : (habit.reminderTime || '');
    // A chave precisa bater com o agendador: lembretes datados usam "id@data hora";
    // lembretes recorrentes/hábitos (sem data) usam "id@YYYY-MM-DD".
    const key = date ? `${id}@${date} ${time}` : `${id}@${dayKey(new Date())}`;
    try {
      await postToPushServer('/api/mark-fired', {
        deviceId: getPushDeviceId(),
        id,
        date,
        time,
        key
      });
    } catch (e) { /* ignore */ }
  }

  async function enablePush() {
    if (!pushSupported()) {
      showToast('Push não suportado neste navegador.');
      return;
    }
    const permission = await ensureNotificationPermission(true);
    if (!permission) return;
    setPushStatus('Ativando push...', 'idle');
    try {
      const subscription = await getPushSubscription();
      const json = subscription.toJSON();
      state.settings.pushEndpoint = json.endpoint || '';
      await postToPushServer('/api/subscribe', {
        deviceId: getPushDeviceId(),
        endpoint: json.endpoint,
        keys: json.keys
      });
      state.settings.pushEnabled = true;
      saveState();
      await syncRemindersToServer();
      renderPushState();
      showToast('Notificações push ativadas!');
    } catch (e) {
      setPushStatus('Não foi possível ativar o push: ' + (e && e.message ? e.message : 'erro'), 'error');
      showToast('Falha ao ativar o push.');
    }
  }

  async function disablePush() {
    try {
      if (pushSupported()) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) await sub.unsubscribe();
      }
      if (state.settings.pushDeviceId) {
        await postToPushServer('/api/unsubscribe', { deviceId: state.settings.pushDeviceId });
      }
    } catch (e) { /* ignore */ }
    state.settings.pushEnabled = false;
    state.settings.pushEndpoint = '';
    saveState();
    renderPushState();
    showToast('Push desativado.');
  }

  async function sendPushTest() {
    setPushStatus('Enviando notificação de teste...', 'idle');
    try {
      const res = await postToPushServer('/api/self-test', {
        deviceId: getPushDeviceId(),
        body: 'Teste da Luna. As notificações push estão funcionando! 🌙'
      });
      if (res && res.ok) {
        setPushStatus('Notificação de teste enviada! Confira a barra de notificações.', 'ok');
      } else {
        setPushStatus('O servidor respondeu, mas o envio falhou. Tente novamente.', 'error');
      }
    } catch (e) {
      setPushStatus('Não consegui falar com o servidor de push.', 'error');
      showToast('Servidor de push indisponível.');
    }
  }

  async function initPush() {
    renderPushState();
    if (!state.settings.pushEnabled || !pushSupported()) return;
    try {
      const subscription = await getPushSubscription();
      if (!subscription) { state.settings.pushEnabled = false; saveState(); renderPushState(); return; }
      const json = subscription.toJSON();
      state.settings.pushEndpoint = json.endpoint || '';
      await postToPushServer('/api/subscribe', {
        deviceId: getPushDeviceId(),
        endpoint: json.endpoint,
        keys: json.keys
      });
      await syncRemindersToServer();
      saveState();
      renderPushState();
    } catch (e) {
      // servidor fora do ar: mantém o estado, tenta de novo depois
      setPushStatus('Servidor de push temporariamente indisponível. Os lembretes locais continuam funcionando.', 'warn');
    }
  }

  // Onboarding
  function maybeShowOnboarding(force=false) {
    if (!onboardingModal) return;
    if (!force && state.settings.onboarded) return;
    if (onboardingName) onboardingName.value = state.settings.userName || '';
    if (onboardingSign) onboardingSign.value = state.settings.zodiac || '';
    onboardingModal.style.display = 'flex';
  }
  function closeOnboarding(markDone=true) {
    if (!onboardingModal) return;
    onboardingModal.style.display = 'none';
    if (markDone) { state.settings.onboarded = true; saveState(); }
    setTimeout(() => { showCurrentReleaseDialog(); }, 300);
  }
  function saveOnboarding() {
    const name = onboardingName ? onboardingName.value.trim().slice(0,40) : '';
    const sign = onboardingSign ? onboardingSign.value : '';
    if (name) state.settings.userName = name;
    if (sign) state.settings.zodiac = sign;
    state.settings.onboarded = true;
    saveState();
    setGreeting();
    renderHoroscope(state.settings.zodiac);
    renderProfile();
    closeOnboarding(true);
    showToast(name ? `Prazer, ${name}!` : 'Personalização salva.');
  }

  // PWA install
  let deferredInstallPrompt = null;
  function setupInstallPrompt() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installAppBtn) installAppBtn.style.display = 'inline-flex';
      if (installAppBtnSettings) installAppBtnSettings.style.display = 'inline-flex';
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      if (installAppBtn) installAppBtn.style.display = 'none';
      if (installAppBtnSettings) installAppBtnSettings.style.display = 'none';
      showToast('Luna instalada!');
    });
  }
  async function triggerInstall() {
    if (!deferredInstallPrompt) {
      showToast('Para instalar, use o menu do navegador (Adicionar à tela inicial).');
      return;
    }
    deferredInstallPrompt.prompt();
    try { await deferredInstallPrompt.userChoice; } catch (e) {}
    deferredInstallPrompt = null;
    if (installAppBtn) installAppBtn.style.display = 'none';
    if (installAppBtnSettings) installAppBtnSettings.style.display = 'none';
  }



  // ---------- Profile ----------
  const BIRTH_MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function populateBirthdaySelects() {
    if (!profileBirthDay || !profileBirthMonth || !profileBirthYear) return;
    if (!profileBirthDay.options.length) {
      const days = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
      profileBirthDay.innerHTML = `<option value="">Dia</option>${days}`;
    }
    if (!profileBirthMonth.options.length) {
      const months = BIRTH_MONTHS.map((name, i) => `<option value="${i + 1}">${name}</option>`).join('');
      profileBirthMonth.innerHTML = `<option value="">Mês</option>${months}`;
    }
    if (!profileBirthYear.options.length) {
      const current = new Date().getFullYear();
      let years = '';
      for (let y = current; y >= 1900; y--) years += `<option value="${y}">${y}</option>`;
      profileBirthYear.innerHTML = `<option value="">Ano</option>${years}`;
    }
  }

  function setBirthdayFields(value) {
    if (!profileBirthDay || !profileBirthMonth || !profileBirthYear) return;
    populateBirthdaySelects();
    const m = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) {
      profileBirthDay.value = '';
      profileBirthMonth.value = '';
      profileBirthYear.value = '';
      return;
    }
    const year = String(parseInt(m[1], 10));
    if (!Array.from(profileBirthYear.options).some(opt => opt.value === year)) {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = year;
      profileBirthYear.appendChild(option);
    }
    profileBirthDay.value = String(parseInt(m[3], 10));
    profileBirthMonth.value = String(parseInt(m[2], 10));
    profileBirthYear.value = year;
  }

  function getBirthdayFromFields() {
    if (!profileBirthDay || !profileBirthMonth || !profileBirthYear) {
      return { value: '', partial: false, invalid: false };
    }
    const day = profileBirthDay.value;
    const month = profileBirthMonth.value;
    const year = profileBirthYear.value;
    if (!day && !month && !year) return { value: '', partial: false, invalid: false };
    if (!day || !month || !year) return { value: '', partial: true, invalid: false };
    const value = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (!isValidDateStr(value)) return { value: '', partial: false, invalid: true };
    return { value, partial: false, invalid: false };
  }

  function zodiacFromBirthday(value) {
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

  function formatBirthday(value) {
    if (!isValidDateStr(value)) return '';
    const d = new Date(value + 'T00:00:00');
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });
  }

  function profileDaysWithLuna() {
    const times = [];
    const push = (v) => { const t = Date.parse(v || ''); if (!Number.isNaN(t)) times.push(t); };
    push(state.settings.profileSince);
    push(state.settings.lastExportAt);
    state.messages.forEach(m => push(m.time));
    state.notes.forEach(n => push(n.time));
    state.tasks.forEach(t => push(t.time));
    state.moods.forEach(m => push(m.time));
    state.favorites.forEach(f => push(f.time));
    state.reminders.forEach(r => { push(r.createdAt); push(r.lastFired); });
    if (!times.length) return 1;
    const first = Math.min(...times);
    const days = Math.floor((Date.now() - first) / 86400000) + 1;
    return Math.max(1, days);
  }

  function renderProfileBadges() {
    if (!profileBadges) return;
    const badges = [];
    const sign = state.settings.zodiac ? ZODIAC[state.settings.zodiac] : null;
    if (sign) badges.push(`${sign.emoji} ${sign.name}`);
    const days = profileDaysWithLuna();
    badges.push(`🌙 ${days} ${days === 1 ? 'dia' : 'dias'} com a Luna`);
    const streak = computeStreak();
    if (streak > 1) badges.push(`🔥 ${streak} dias seguidos`);
    const interests = profileInterests();
    if (interests.length) badges.push(`✨ ${interests.length} ${interests.length === 1 ? 'interesse' : 'interesses'}`);
    const goals = profileGoals();
    if (goals.length) badges.push(`🎯 ${goals.filter(g => g.progress < 100).length} ${goals.length === 1 ? 'meta em aberto' : 'metas em aberto'}`);
    profileBadges.innerHTML = badges.map(b => `<span class="profile-badge">${escapeHtml(b)}</span>`).join('');
  }

  function renderProfileInsight() {
    if (!profileInsight) return;
    const insight = weeklyInsight();
    const name = getDisplayName();
    profileInsight.innerHTML = `
      <div class="insight-card">
        <div class="insight-header">${insight.title}</div>
        <div class="insight-text">${(name ? name + ', ' : '')}${insight.text}</div>
      </div>`;
  }

  function renderProfileStats() {
    if (!profileStats) return;
    const userMsgs = state.messages.filter(m => m.role === 'user').length;
    const doneTasks = state.tasks.filter(t => t.done).length;
    const openTasks = state.tasks.filter(t => !t.done).length;
    const activeReminders = state.reminders.filter(r => r.enabled).length;
    const goals = profileGoals();
    const goalsDone = goals.filter(g => g.progress >= 100).length;
    const items = [
      { value: userMsgs, label: 'mensagens suas' },
      { value: state.notes.length, label: 'anotações' },
      { value: openTasks, label: 'tarefas abertas' },
      { value: doneTasks, label: 'tarefas concluídas' },
      { value: state.moods.length, label: 'registros de humor' },
      { value: activeReminders, label: 'lembretes ativos' },
      { value: state.favorites.length, label: 'conselhos salvos' },
      { value: goalsDone, label: 'metas concluídas' },
      { value: computeStreak(), label: 'dias seguidos' },
      { value: profileDaysWithLuna(), label: 'dias com a Luna' }
    ];
    profileStats.innerHTML = items.map(item => `
      <div class="profile-stat">
        <span class="profile-stat-value">${item.value}</span>
        <span class="profile-stat-label">${escapeHtml(item.label)}</span>
      </div>
    `).join('');
  }

  function renderProfile() {
    if (!profileNameInput) return;
    profileNameInput.value = state.settings.userName || '';
    profileNicknameInput.value = state.settings.nickname || '';
    setBirthdayFields(state.settings.birthday);
    profileSignSelect.value = ZODIAC[state.settings.zodiac] ? state.settings.zodiac : '';
    profileBioInput.value = state.settings.bio || '';
    if (profileBioCounter) profileBioCounter.textContent = `${(state.settings.bio || '').length}/400`;
    const hasPhoto = !!state.settings.avatar;
    if (profileAvatarImg) {
      profileAvatarImg.src = hasPhoto ? state.settings.avatar : 'avatar-luna.svg';
      profileAvatarImg.style.display = hasPhoto ? '' : 'none';
      profileAvatarImg.classList.toggle('has-photo', hasPhoto);
    }
    if (profileAvatarInitials) {
      profileAvatarInitials.hidden = hasPhoto;
      profileAvatarInitials.textContent = profileInitials();
    }
    if (profilePersonalizeToggle) profilePersonalizeToggle.checked = profilePersonalizeOn();
    if (profileToneSelect) profileToneSelect.value = state.settings.tone || 'amigavel';
    const display = getDisplayName();
    profileHeroName.textContent = display || 'Seu perfil';
    const sign = state.settings.zodiac ? ZODIAC[state.settings.zodiac] : null;
    const meta = [];
    if (sign) meta.push(`${sign.emoji} ${sign.name}`);
    const birthday = formatBirthday(state.settings.birthday);
    if (birthday) meta.push(`🎂 ${birthday}`);
    profileHeroMeta.textContent = meta.join(' • ') || 'Preencha seus dados abaixo.';
    renderProfileBadges();
    renderProfileInsight();
    renderProfileStats();
    renderProfileInterests();
    renderProfileGoals();
    renderProfileActivity();
  }

  function saveProfile() {
    if (!profileNameInput) return;
    const birthdayFields = getBirthdayFromFields();
    if (birthdayFields.partial) {
      showToast('Complete dia, mês e ano do aniversário.');
      return;
    }
    if (birthdayFields.invalid) {
      showToast('Data de nascimento inválida. Confira dia e mês.');
      return;
    }
    state.settings.userName = profileNameInput.value.trim().slice(0, 40);
    state.settings.nickname = profileNicknameInput.value.trim().slice(0, 30);
    state.settings.bio = profileBioInput.value.trim().slice(0, 400);
    state.settings.birthday = birthdayFields.value;
    let sign = profileSignSelect.value || '';
    if (!ZODIAC[sign]) sign = '';
    if (!sign && state.settings.birthday) sign = zodiacFromBirthday(state.settings.birthday);
    state.settings.zodiac = sign;
    if (profilePersonalizeToggle) state.settings.personalize = profilePersonalizeToggle.checked;
    if (profileToneSelect) state.settings.tone = profileToneSelect.value;
    saveState();
    if (userNameInput) userNameInput.value = state.settings.userName;
    renderProfile();
    renderSidebarUser();
    setGreeting();
    renderHoroscope(state.settings.zodiac);
    showToast('Perfil salvo.');
  }

  function renderSidebarUser() {
    if (!sidebarUserName || !sidebarUserSign) return;
    const name = state.settings.userName || state.settings.nickname || 'Seu perfil';
    sidebarUserName.textContent = name;
    const sign = state.settings.zodiac;
    sidebarUserSign.textContent = sign ? ZODIAC[sign] : '—';
  }

  function autoFillZodiacFromBirthday() {
    if (!profileSignSelect) return;
    if (profileSignSelect.value) return;
    const birthday = getBirthdayFromFields();
    if (!birthday.value) return;
    const derived = zodiacFromBirthday(birthday.value);
    if (derived) profileSignSelect.value = derived;
  }

  function resizeAvatarFile(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || '');
        if (!raw) { resolve(''); return; }
        try {
          const img = new Image();
          img.onload = () => {
            try {
              const size = 256;
              const canvas = document.createElement('canvas');
              canvas.width = size;
              canvas.height = size;
              const ctx = canvas.getContext('2d');
              if (!ctx) { resolve(raw); return; }
              const side = Math.min(img.width || size, img.height || size);
              const sx = ((img.width || size) - side) / 2;
              const sy = ((img.height || size) - side) / 2;
              ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
              resolve(canvas.toDataURL('image/jpeg', 0.82));
            } catch (e) {
              resolve(raw);
            }
          };
          img.onerror = () => resolve('');
          img.src = raw;
        } catch (e) {
          resolve(raw);
        }
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  async function handleProfileAvatarChange(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type || '')) {
      showToast('Escolha um arquivo de imagem.');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showToast('Imagem muito grande (máx. 8 MB).');
      return;
    }
    const dataUrl = await resizeAvatarFile(file);
    if (!dataUrl) {
      showToast('Não foi possível carregar a imagem.');
      return;
    }
    if (dataUrl.length > 500000) {
      showToast('Imagem muito grande. Tente outra.');
      return;
    }
    state.settings.avatar = dataUrl;
    saveState();
    renderProfile();
    showToast('Foto atualizada.');
  }

  function removeProfileAvatar() {
    state.settings.avatar = '';
    saveState();
    renderProfile();
    showToast('Foto removida.');
  }

  // ---------- Perfil 2.0: interesses, metas, jornada e personalização ----------
  const INTEREST_SUGGESTIONS = [
    'música', 'leitura', 'cinema', 'séries', 'treino', 'corrida', 'yoga', 'meditação',
    'viagem', 'culinária', 'games', 'fotografia', 'tecnologia', 'arte', 'natureza',
    'pets', 'família', 'amigos', 'dinheiro', 'estudos', 'caminhada', 'dança', 'café', 'plantas'
  ];

  // Dicas leves que combinam com o interesse escolhido
  const INTEREST_TIPS = [
    { keys: ['musica', 'cantor', 'canta', 'banda', 'rock', 'pop', 'sertanejo', 'forro', 'mpb', 'samba', 'pagode', 'bossa', 'trap', 'funk', 'reggae', 'classico', 'soul'], categories: ['vida', 'ansiedade', 'motivacao'], tip: 'Que tal ouvir uma música que combine com o seu gosto?' },
    { keys: ['leitura', 'livro', 'ler', 'resenha', 'poesia'], categories: ['estudos', 'vida'], tip: 'Uma página de leitura já muda o ritmo do dia.' },
    { keys: ['treino', 'academia', 'musculacao', 'exercicio', 'corrida', 'caminhada', 'esporte', 'yoga', 'pilates', 'natacao'], categories: ['saude', 'motivacao', 'ansiedade'], tip: 'Um movimento de 10 minutos já conta como progresso.' },
    { keys: ['viagem', 'turismo', 'passeio', 'rota'], categories: ['vida', 'motivacao'], tip: 'Planejar um passeio curto por aqui já vale.' },
    { keys: ['culinaria', 'cozinhar', 'cozinha', 'receita', 'comida', 'bolo'], categories: ['vida', 'saude'], tip: 'Uma receita nova pode ser o plano da semana.' },
    { keys: ['game', 'games', 'jogo', 'jogar', 'videogame'], categories: ['vida'], tip: 'Uma partida rápida também pode ajudar a relaxar.' },
    { keys: ['serie', 'filme', 'cinema', 'netflix'], categories: ['vida'], tip: 'Um episódio curtinho pode adoçar o dia.' },
    { keys: ['planta', 'plantas', 'jardim', 'natureza', 'praia', 'parque'], categories: ['vida', 'ansiedade', 'saude'], tip: 'Um pouco de verde faz bem para a cabeça.' },
    { keys: ['familia', 'filho', 'filha', 'pai', 'mae', 'amigo', 'amigos'], categories: ['familia', 'relacionamentos', 'vida'], tip: 'Um carinho para alguém que você gosta também alimenta você.' },
    { keys: ['dinheiro', 'financas', 'economia'], categories: ['financas', 'organizacao'], tip: 'Um passo pequeno no orçamento já muda o mês.' },
    { keys: ['estudos', 'estudar', 'curso', 'aprender'], categories: ['estudos', 'trabalho', 'motivacao'], tip: 'Meia hora de estudo focado rende mais que duas horas dispersas.' },
    { keys: ['meditacao', 'yoga', 'respirar', 'calma'], categories: ['ansiedade', 'saude', 'vida'], tip: 'Um minuto de respiração agora já muda o tom do dia.' },
    { keys: ['tecnologia', 'programar', 'codigo', 'computador'], categories: ['trabalho', 'estudos', 'motivacao'], tip: 'Uma ideia nova de projeto pode render bons dias.' },
    { keys: ['arte', 'desenho', 'desenhar', 'pintura', 'fotografia'], categories: ['vida', 'motivacao', 'ansiedade'], tip: 'Criar alguma coisa hoje dá um eixo pro dia.' },
    { keys: ['pets', 'cachorro', 'gato'], categories: ['vida', 'ansiedade'], tip: 'Um carinho do seu pet já melhora o humor na hora.' }
  ];

  function profileInterests() {
    return sanitizeInterests(state.settings.interests);
  }

  function profileGoals() {
    return sanitizeGoals(state.settings.goals);
  }

  function profilePersonalizeOn() {
    return state.settings.personalize !== false;
  }

  function nextGoal(category) {
    let open = profileGoals().filter(g => g.progress < 100);
    if (category) {
      open = open.filter(goal => {
        const goalCategory = detectCategory(goal.title);
        if (goalCategory === category) return true;
        return category === 'motivacao' && ['estudos', 'trabalho', 'organizacao', 'saude', 'financas'].includes(goalCategory);
      });
    }
    if (!open.length) return null;
    return open.slice().sort((a, b) => (b.progress - a.progress) || (a.createdAt < b.createdAt ? -1 : 1))[0];
  }

  function profileInitials() {
    const name = getDisplayName();
    if (!name) return '•';
    const parts = name.split(/\s+/).filter(Boolean);
    if (!parts.length) return '•';
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function isBirthdayToday() {
    const m = String(state.settings.birthday || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return false;
    const now = new Date();
    return now.getMonth() + 1 === parseInt(m[2], 10) && now.getDate() === parseInt(m[3], 10);
  }

  function daysUntilBirthday() {
    const m = String(state.settings.birthday || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return -1;
    const month = parseInt(m[2], 10);
    const day = parseInt(m[3], 10);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let next = new Date(now.getFullYear(), month - 1, day);
    if (next < today) next = new Date(now.getFullYear() + 1, month - 1, day);
    return Math.round((next - today) / 86400000);
  }

  function activityByDay() {
    const map = {};
    const add = (iso) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return;
      const key = dayKey(d);
      map[key] = (map[key] || 0) + 1;
    };
    state.messages.forEach(m => add(m.time));
    state.notes.forEach(n => add(n.time));
    state.tasks.forEach(t => add(t.time));
    state.moods.forEach(m => add(m.time));
    state.favorites.forEach(f => add(f.time));
    (state.checkins || []).forEach(c => add(c.time));
    (state.habits || []).forEach(h => Object.keys(h.logs || {}).forEach(key => add(`${key}T12:00:00`)));
    return map;
  }

  function computeStreak() {
    const map = activityByDay();
    const cursor = new Date();
    if (!map[dayKey(cursor)]) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (map[dayKey(cursor)]) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function weeklyInsight() {
    const days = last7DaysActivity();
    const total = days.reduce((s, d) => s + d.count, 0);
    const activeDays = days.filter(d => d.count > 0).length;
    const moods7 = (state.moods || []).filter(m => {
      const d = new Date(m.time || '');
      return !Number.isNaN(d.getTime()) && d.getTime() > Date.now() - 7 * 86400000;
    });
    const moodValues = moods7.map(m => ({ otimo: 5, bem: 4, ok: 3, cansado: 2, ansioso: 2, triste: 1 }[m.mood] || 0));
    const avgMood = moodValues.length ? (moodValues.reduce((a, b) => a + b, 0) / moodValues.length).toFixed(1) : 0;
    const done7 = state.tasks.filter(t => {
      if (!t.doneAt) return false;
      const d = new Date(t.doneAt);
      return !Number.isNaN(d.getTime()) && d.getTime() > Date.now() - 7 * 86400000;
    }).length;

    if (total === 0) {
      return { title: 'Semana tranquila', text: 'Você ainda não registrou muita atividade nesta semana. Tudo bem — a Luna está aqui quando você precisar.' };
    }

    let title = '';
    let text = '';

    if (activeDays >= 5 && avgMood >= 4) {
      title = 'Semana de muita entrega';
      text = `Você esteve presente em ${activeDays} dos últimos 7 dias e seu humor médio esteve bom (${avgMood}/5). Continue assim, um dia de cada vez.`;
    } else if (activeDays >= 3 && avgMood >= 3.5) {
      title = 'Ritmo constante';
      text = `Você esteve ativa em ${activeDays} dos últimos 7 dias. Pequenos passos todos os dias constroem grandes mudanças.`;
    } else if (activeDays >= 1 && avgMood < 3) {
      title = 'Semana mais difícil';
      text = `Você registrou ${activeDays} dia(s) de atividade e o humor esteve mais baixo (${avgMood}/5). Está tudo bem — descanse quando precisar e retome no seu ritmo.`;
    } else if (done7 >= 3) {
      title = 'Boa execução';
      text = `Você concluiu ${done7} tarefa(s) nos últimos 7 dias. Foco em concluir o que importa, não em fazer tudo.`;
    } else {
      title = 'Começo suave';
      text = `Você esteve presente em ${activeDays} dia(s) nesta semana. Cada pequeno registro conta.`;
    }

    return { title, text };
  }

  function last7DaysActivity() {
    const map = activityByDay();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = dayKey(d);
      days.push({
        key,
        label: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
        count: map[key] || 0
      });
    }
    return days;
  }

  function pickInterestTip(category) {
    const interests = profileInterests();
    if (!interests.length) return '';
    for (const interest of interests) {
      const key = normalize(interest);
      for (const entry of INTEREST_TIPS) {
        const relevant = !category || entry.categories.includes(category);
        if (relevant && entry.keys.some(k => key.includes(k))) return entry.tip;
      }
    }
    return category ? '' : `Que tal dar uma atenção para ${interests[0]} hoje?`;
  }

  function interestMusicPool() {
    const map = [
      { keys: ['sertanejo', 'sertan'], re: /sertan|modão/i },
      { keys: ['forro'], re: /forr/i },
      { keys: ['mpb'], re: /mpb/i },
      { keys: ['samba', 'pagode'], re: /samba|pagode/i },
      { keys: ['bossa'], re: /bossa/i },
      { keys: ['soul', 'funk', 'rap'], re: /soul|funk|rap/i },
      { keys: ['pop'], re: /pop/i },
      { keys: ['rock'], re: /rock/i },
      { keys: ['classico', 'instrumental'], re: /clássic|classic|erato|mozart|piano/i }
    ];
    const interests = profileInterests();
    for (const interest of interests) {
      const key = normalize(interest);
      for (const entry of map) {
        if (entry.keys.some(k => key.includes(k))) {
          const pool = MUSIC.filter(m => entry.re.test(m.vibe + ' ' + m.artist + ' ' + m.title));
          if (pool.length) return pool;
        }
      }
    }
    return null;
  }

  function profileSummaryText() {
    const lines = ['Meu perfil da Luna 🌙'];
    const name = getDisplayName();
    if (name) lines.push(name);
    const sign = state.settings.zodiac ? ZODIAC[state.settings.zodiac] : null;
    if (sign) lines.push(`${sign.emoji} ${sign.name}`);
    const interests = profileInterests();
    if (interests.length) lines.push(`Interesses: ${interests.join(', ')}`);
    const goals = profileGoals();
    if (goals.length) lines.push(`Metas: ${goals.map(g => `${g.title} (${g.progress}%)`).join('; ')}`);
    lines.push(`${profileDaysWithLuna()} dia(s) com a Luna • sequência de ${computeStreak()} dia(s)`);
    return lines.join('\n');
  }

  function renderProfileInterests() {
    if (!profileInterestsList) return;
    const interests = profileInterests();
    profileInterestsList.innerHTML = interests.length
      ? interests.map(i => `<button class="profile-chip active" type="button" data-interest="${escapeHtml(i)}">${escapeHtml(i)} <span aria-hidden="true">×</span></button>`).join('')
      : '<p class="empty-state">Nenhum interesse ainda. Toque numa sugestão ou escreva o seu.</p>';
    profileInterestsList.querySelectorAll('[data-interest]').forEach(btn => {
      btn.addEventListener('click', () => removeInterest(btn.dataset.interest));
    });

    if (!profileInterestSuggestions) return;
    profileInterestSuggestions.innerHTML = INTEREST_SUGGESTIONS
      .filter(s => !interests.includes(s))
      .slice(0, 14)
      .map(s => `<button class="profile-chip" type="button" data-suggestion="${escapeHtml(s)}">+ ${escapeHtml(s)}</button>`)
      .join('');
    profileInterestSuggestions.querySelectorAll('[data-suggestion]').forEach(btn => {
      btn.addEventListener('click', () => addInterest(btn.dataset.suggestion));
    });
  }

  function renderProfileGoals() {
    if (!profileGoalsList) return;
    const goals = profileGoals();
    if (!goals.length) {
      profileGoalsList.innerHTML = '<p class="empty-state">Nenhuma meta ainda. Escreva uma e acompanhe o progresso aqui.</p>';
      return;
    }
    profileGoalsList.innerHTML = goals.map(g => {
      const done = g.progress >= 100;
      return `
        <div class="profile-goal${done ? ' done' : ''}">
          <div class="profile-goal-head">
            <span class="profile-goal-title">${escapeHtml(g.title)}</span>
            <span class="profile-goal-progress">${g.progress}%</span>
          </div>
          <div class="profile-goal-bar"><span style="width:${g.progress}%"></span></div>
          <div class="profile-goal-actions">
            <button class="btn ghost small" type="button" data-goal-progress="-10" data-id="${escapeHtml(g.id)}">-10%</button>
            <button class="btn ghost small" type="button" data-goal-progress="10" data-id="${escapeHtml(g.id)}">+10%</button>
            <button class="btn ghost small" type="button" data-goal-complete="1" data-id="${escapeHtml(g.id)}">${done ? 'Reabrir' : 'Concluir'}</button>
            <button class="btn ghost small danger" type="button" data-goal-delete="1" data-id="${escapeHtml(g.id)}">Excluir</button>
          </div>
        </div>`;
    }).join('');
    profileGoalsList.querySelectorAll('[data-goal-progress]').forEach(btn => {
      btn.addEventListener('click', () => updateGoalProgress(btn.dataset.id, parseInt(btn.dataset.goalProgress, 10) || 0));
    });
    profileGoalsList.querySelectorAll('[data-goal-complete]').forEach(btn => {
      btn.addEventListener('click', () => toggleGoalDone(btn.dataset.id));
    });
    profileGoalsList.querySelectorAll('[data-goal-delete]').forEach(btn => {
      btn.addEventListener('click', () => deleteGoal(btn.dataset.id));
    });
  }

  function renderProfileActivity() {
    if (!profileActivityChart) return;
    const days = last7DaysActivity();
    const max = Math.max(1, ...days.map(d => d.count));
    profileActivityChart.innerHTML = days.map(d => `
      <div class="profile-chart-col">
        <div class="profile-chart-bar" title="${d.count} atividade(s)">
          <span style="height:${Math.round((d.count / max) * 100)}%"></span>
        </div>
        <span class="profile-chart-label">${escapeHtml(d.label)}</span>
        <span class="profile-chart-count">${d.count}</span>
      </div>`).join('');
    if (!profileWeekSummary) return;
    const total = days.reduce((sum, d) => sum + d.count, 0);
    const activeDays = days.filter(d => d.count > 0).length;
    const streak = computeStreak();
    profileWeekSummary.textContent = `Nesta semana você registrou ${total} atividade(s) em ${activeDays} de 7 dia(s). Sequência atual: ${streak} dia(s) seguidas com a Luna.`;
  }

  function addInterest(value) {
    const list = profileInterests();
    const clean = String(value || '').trim().toLowerCase();
    if (!clean) return false;
    if (clean.length < 2 || clean.length > 24) {
      showToast('Escreva um interesse de 2 a 24 letras.');
      return false;
    }
    if (list.includes(clean)) {
      showToast('Esse interesse já está na lista.');
      return false;
    }
    if (list.length >= 12) {
      showToast('Você pode ter até 12 interesses.');
      return false;
    }
    state.settings.interests = sanitizeInterests([...list, clean]);
    saveState();
    renderProfileInterests();
    renderProfileBadges();
    showToast(`Interesse "${clean}" adicionado.`);
    return true;
  }

  function removeInterest(value) {
    const clean = String(value || '').trim().toLowerCase();
    state.settings.interests = sanitizeInterests(profileInterests().filter(i => i !== clean));
    saveState();
    renderProfileInterests();
    renderProfileBadges();
    showToast('Interesse removido.');
  }

  function addGoal(title) {
    const clean = String(title || '').trim().slice(0, 60);
    if (!clean) {
      showToast('Escreva a meta.');
      return false;
    }
    const goals = profileGoals();
    if (goals.length >= 20) {
      showToast('Você pode ter até 20 metas.');
      return false;
    }
    state.settings.goals = sanitizeGoals([...goals, { id: uid(), title: clean, progress: 0, createdAt: nowISO(), doneAt: '' }]);
    saveState();
    renderProfileGoals();
    showToast('Meta adicionada.');
    return true;
  }

  function updateGoalProgress(id, delta) {
    const goals = profileGoals();
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    goal.progress = Math.max(0, Math.min(100, goal.progress + delta));
    goal.doneAt = goal.progress >= 100 ? (goal.doneAt || nowISO()) : '';
    state.settings.goals = sanitizeGoals(goals);
    saveState();
    renderProfileGoals();
    renderProfileStats();
  }

  function toggleGoalDone(id) {
    const goals = profileGoals();
    const goal = goals.find(g => g.id === id);
    if (!goal) return;
    const wasDone = goal.progress >= 100;
    goal.progress = wasDone ? 0 : 100;
    goal.doneAt = wasDone ? '' : nowISO();
    state.settings.goals = sanitizeGoals(goals);
    saveState();
    renderProfileGoals();
    renderProfileStats();
    showToast(wasDone ? 'Meta reaberta.' : 'Meta concluída! 🎉');
  }

  function deleteGoal(id) {
    state.settings.goals = sanitizeGoals(profileGoals().filter(g => g.id !== id));
    saveState();
    renderProfileGoals();
    renderProfileStats();
    showToast('Meta excluída.');
  }

  function copyProfileText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(() => showToast('Perfil copiado!'))
          .catch(() => copyProfileFallback(text));
        return;
      }
    } catch (e) { /* segue para o fallback */ }
    copyProfileFallback(text);
  }

  function copyProfileFallback(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Perfil copiado!');
    } catch (e) {
      showToast('Não foi possível copiar. Selecione o texto à mão.');
    }
    document.body.removeChild(ta);
  }

  function shareProfile() {
    const text = profileSummaryText();
    if (profileShareText) profileShareText.value = text;
    if (profileShareBox) profileShareBox.style.display = '';
    // Mostra sempre a caixa com o texto para o usuário escolher onde colar/compartilhar.
    if (navigator.share) {
      navigator.share({ title: 'Meu perfil da Luna', text })
        .then(() => showToast('Perfil compartilhado!'))
        .catch(() => {});
    }
    copyProfileText(text);
  }

  function loadSettingsForm() {
    userNameInput.value = state.settings.userName || '';
    toneSelect.value = state.settings.tone || 'amigavel';
    if (profileToneSelect) profileToneSelect.value = state.settings.tone || 'amigavel';
    if (languageSelect) languageSelect.value = state.settings.language || 'pt';
    themeSelect.value = state.settings.theme || 'dark';
    const fontSizeSelect = document.getElementById('fontSizeSelect');
    if (fontSizeSelect) fontSizeSelect.value = state.settings.fontSize || 'normal';
    const accentSelect = document.getElementById('accentSelect');
    if (accentSelect) accentSelect.value = state.settings.accent || 'roxo';
    const ttsToggle = document.getElementById('ttsToggle');
    if (ttsToggle) ttsToggle.checked = !!state.settings.tts;
    const listenOnlyToggle = document.getElementById('listenOnlyToggle');
    if (listenOnlyToggle) listenOnlyToggle.checked = !!state.settings.listenOnly;
    const notifToggle = document.getElementById('notifToggle');
    if (notifToggle) notifToggle.checked = !!state.settings.notificationsEnabled;
    const autoBackupToggle = document.getElementById('autoBackupToggle');
    if (autoBackupToggle) autoBackupToggle.checked = state.settings.autoBackupEnabled !== false;
    if (backupReminderToggle) backupReminderToggle.checked = state.settings.backupReminderEnabled !== false;
    if (backupReminderIntervalSelect) backupReminderIntervalSelect.value = String(state.settings.backupReminderIntervalDays || 7);
    renderRemindersSettings();
    renderCustomTags();
    renderAutoBackups();
    renderDiagnostics();
    applyTranslations();
  }

  function saveSettings() {
    state.settings.userName = userNameInput.value.trim().slice(0, 40);
    state.settings.tone = toneSelect.value;
    state.settings.language = languageSelect ? languageSelect.value : state.settings.language || 'pt';
    setLang(state.settings.language);
    applyTranslations();
    state.settings.theme = themeSelect.value;
    const fontSizeSelect = document.getElementById('fontSizeSelect');
    if (fontSizeSelect) state.settings.fontSize = fontSizeSelect.value;
    const accentSelect = document.getElementById('accentSelect');
    if (accentSelect) state.settings.accent = accentSelect.value;
    const ttsToggle = document.getElementById('ttsToggle');
    if (ttsToggle) state.settings.tts = ttsToggle.checked;
    const listenOnlyToggle = document.getElementById('listenOnlyToggle');
    if (listenOnlyToggle) state.settings.listenOnly = listenOnlyToggle.checked;
    const notifToggle = document.getElementById('notifToggle');
    if (notifToggle) state.settings.notificationsEnabled = notifToggle.checked;
    const autoBackupToggle = document.getElementById('autoBackupToggle');
    if (autoBackupToggle) state.settings.autoBackupEnabled = autoBackupToggle.checked;
    if (backupReminderToggle) state.settings.backupReminderEnabled = backupReminderToggle.checked;
    if (backupReminderIntervalSelect) state.settings.backupReminderIntervalDays = parseInt(backupReminderIntervalSelect.value, 10) || 7;
    saveState();
    applyTheme();
    applyFontSize();
    applyAccent();
    setGreeting();
    renderCustomTags();
    renderAutoBackups();
    showToast('Configurações salvas.');
    if (state.settings.notificationsEnabled) ensureNotificationPermission(false);
  }


  function ensureCustomTagsExist(tags) {
    const list = Array.isArray(tags) ? tags : [];
    if (!state.customTags) state.customTags = [];
    let changed = false;
    list.forEach(t => {
      const n = normalize(t).replace(/^#/, '');
      if (!n) return;
      if (!state.customTags.includes(n)) { state.customTags.push(n); changed = true; }
    });
    if (changed) {
      state.customTags = normalizeTagsInput(state.customTags.join(','));
      renderTagsDatalist();
      renderCustomTags();
    }
  }

  function renderTagsDatalist() {
    const dl = document.getElementById('customTagsDatalist');
    if (dl) {
      dl.innerHTML = (state.customTags || []).map(t => `<option value="${escapeHtml(t)}"></option>`).join('');
    }
    // populate the tag filter dropdowns (notes + tasks)
    const tags = state.customTags || [];
    const fill = (select, label) => {
      if (!select) return;
      const current = select.value;
      select.innerHTML = `<option value="">${label}</option>` +
        tags.map(t => `<option value="${escapeHtml(t)}">#${escapeHtml(t)}</option>`).join('');
      if (tags.includes(current)) select.value = current;
    };
    fill(noteTagFilterSelect, 'Todas as tags');
    fill(taskTagFilterSelect, 'Todas as tags');
  }

  function renderCustomTags() {
    if (!customTagsList) { renderTagsDatalist(); return; }
    const tags = state.customTags || [];
    if (!tags.length) {
      customTagsList.innerHTML = '<p class="empty-state" style="margin-top:10px;">Nenhuma tag personalizada ainda.</p>';
      renderTagsDatalist();
      return;
    }
    customTagsList.innerHTML = tags.map(t => `
      <span class="tag-pill">
        <span>#${escapeHtml(t)}</span>
        <button class="tag-pill-btn" data-action="rename" data-tag="${escapeHtml(t)}" title="Renomear">✏️</button>
        <button class="tag-pill-btn danger" data-action="delete" data-tag="${escapeHtml(t)}" title="Excluir">×</button>
      </span>
    `).join('');
    customTagsList.querySelectorAll('[data-action="rename"]').forEach(btn => {
      btn.addEventListener('click', () => renameCustomTag(btn.dataset.tag));
    });
    customTagsList.querySelectorAll('[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', () => deleteCustomTag(btn.dataset.tag));
    });
    renderTagsDatalist();
  }

  function addCustomTagFromInput() {
    if (!newTagInput) return;
    const tags = normalizeTagsInput(newTagInput.value);
    if (!tags.length) { showToast('Digite uma tag válida.'); return; }
    const before = (state.customTags || []).length;
    ensureCustomTagsExist(tags);
    if ((state.customTags || []).length === before) showToast('Essa tag já existe.');
    else { saveState({ skipAutoBackup: true }); showToast('Tag adicionada.'); }
    newTagInput.value = '';
    renderCustomTags();
  }

  function renameCustomTag(oldTag) {
    const next = prompt('Renomear tag:', oldTag);
    if (next === null) return;
    const normalized = normalizeTagsInput(next)[0];
    if (!normalized) { showToast('Nome de tag inválido.'); return; }
    if (normalized === oldTag) return;
    if ((state.customTags || []).includes(normalized)) { showToast('Já existe uma tag com esse nome.'); return; }
    state.customTags = (state.customTags || []).map(t => t === oldTag ? normalized : t);
    state.notes.forEach(n => { n.tags = Array.from(new Set((n.tags||[]).map(t => t === oldTag ? normalized : t))); });
    state.tasks.forEach(t => { t.tags = Array.from(new Set((t.tags||[]).map(t => t === oldTag ? normalized : t))); });
    saveState(); renderCustomTags(); renderNotes(); renderTasks(); showToast('Tag renomeada.');
  }

  function deleteCustomTag(tag) {
    if (!confirm(`Excluir a tag "#${tag}"? Ela será removida das notas e tarefas.`)) return;
    state.customTags = (state.customTags || []).filter(t => t !== tag);
    state.notes.forEach(n => { n.tags = (n.tags||[]).filter(t => t !== tag); });
    state.tasks.forEach(t => { t.tags = (t.tags||[]).filter(t => t !== tag); });
    saveState(); renderCustomTags(); renderNotes(); renderTasks(); showToast('Tag excluída.');
  }

  function renderAutoBackups() {
    if (lastExportInfo) {
      const last = state.settings.lastExportAt;
      const next = state.settings.backupReminderEnabled
        ? (state.settings.backupReminderIntervalDays || 7)
        : 0;
      lastExportInfo.textContent = last
        ? `Último backup exportado: ${formatDateTime(last)}${next ? ` • próximo lembrete em ${next} dia(s)` : ''}`
        : 'Nenhum backup exportado ainda. Exports manuais são recomendados de tempos em tempos.';
    }
    if (!autoBackupsList) return;
    const list = state.autoBackups || [];
    if (!list.length) {
      autoBackupsList.innerHTML = '<p class="empty-state">Nenhum backup automático local ainda.</p>';
      return;
    }
    autoBackupsList.innerHTML = list.map(b => `
      <div class="backup-item">
        <div class="backup-main">
          <div class="backup-title">${escapeHtml(b.label || 'Backup')} • ${escapeHtml(formatDateTime(b.time))}</div>
          <div class="backup-meta">${Math.max(1, Math.round((b.size||0)/1024))} KB</div>
        </div>
        <div class="backup-actions">
          <button class="btn ghost small" data-action="restore" data-id="${escapeHtml(b.id)}">Restaurar</button>
          <button class="btn ghost small danger" data-action="delete" data-id="${escapeHtml(b.id)}">Excluir</button>
        </div>
      </div>
    `).join('');
    autoBackupsList.querySelectorAll('[data-action="restore"]').forEach(btn => btn.addEventListener('click', () => restoreAutoBackup(btn.dataset.id)));
    autoBackupsList.querySelectorAll('[data-action="delete"]').forEach(btn => btn.addEventListener('click', () => deleteAutoBackup(btn.dataset.id)));
  }
  function handleReset() {
    if (!confirm('Tem certeza que deseja apagar TODOS os dados da Luna (conversas, anotações, tarefas, humor e configurações)? Essa ação não pode ser desfeita.')) return;
    resetState();
    syncRemindersToServer();
    applyTheme();
    applyFontSize();
    applyAccent();
    loadSettingsForm();
    setGreeting();
    renderMessages();
    renderNotes();
    renderTasks();
    renderToday();
    renderMoodHistory();
    renderFavorites();
    renderDailyAdvice();
    renderHoroscope(state.settings.zodiac);
    renderRemindersSettings();
    renderCustomTags();
    renderAutoBackups();
    renderProfile();
    conversationMemory = { topic: '', intent: '', lastUserText: '', lastReply: '' };
    initTimer();
    maybeShowOnboarding(true);
    showToast('Todos os dados foram apagados.');
  }

  function exportData() {
    try {
      const data = JSON.stringify(state, null, 2);
      const fileName = `luna-backup-${dayKey()}.json`;
      // No APK o WebView não sabe gravar arquivo: a parte nativa salva na pasta Downloads.
      const bridge = nativeBridge();
      if (bridge && typeof bridge.saveTextFile === 'function') {
        let ok = false;
        try { ok = !!bridge.saveTextFile(fileName, data); } catch (e) { ok = false; }
        if (ok) {
          state.settings.lastExportAt = new Date().toISOString();
          saveState({ skipAutoBackup: true });
          renderAutoBackups();
          showToast('Backup salvo na pasta Downloads.');
          return;
        }
        showToast('Não foi possível salvar o arquivo. Tente pelo Chrome.');
        return;
      }
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      state.settings.lastExportAt = new Date().toISOString();
      saveState({ skipAutoBackup: true });
      renderAutoBackups();
      showToast('Backup exportado.');
    } catch (e) {
      showToast('Não foi possível exportar o backup.');
    }
  }

  function sanitizeImportedNotes(list) {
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

  function sanitizeImportedTasks(list) {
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

  function sanitizeImportedReminders(list) {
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

  function importData(file) {
    if (!file) {
      showToast('Nenhum arquivo escolhido.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid');
        // merge safely with defaults
        const base = defaultState();
        const cleanItems = (arr) => (Array.isArray(arr) ? arr : [])
          .filter(item => item && typeof item === 'object')
          .map(item => ({ ...item, id: String(item.id || uid()) }));
        state = {
          ...base,
          ...parsed,
          settings: { ...base.settings, ...(parsed.settings || {}) },
          messages: cleanItems(parsed.messages).map(m => ({
            ...m,
            id: String(m.id || uid()),
            role: m.role === 'user' ? 'user' : 'assistant',
            text: String(m.text || '').slice(0, 10000),
            time: m.time || nowISO()
          })),
          notes: sanitizeImportedNotes(parsed.notes),
          tasks: sanitizeImportedTasks(parsed.tasks),
          moods: cleanItems(parsed.moods).map(m => ({
            ...m,
            id: String(m.id || uid()),
            mood: String(m.mood || '').slice(0, 20),
            label: String(m.label || m.mood || '').slice(0, 40),
            emoji: String(m.emoji || '').slice(0, 8),
            time: m.time || nowISO()
          })),
          favorites: cleanItems(parsed.favorites).map(f => ({
            ...f,
            id: String(f.id || uid()),
            text: String(f.text || '').slice(0, 10000),
            category: String(f.category || 'vida').slice(0, 40),
            time: f.time || nowISO()
          })),
          reminders: sanitizeImportedReminders(parsed.reminders),
          customTags: Array.isArray(parsed.customTags) ? normalizeTagsInput(parsed.customTags.join(',')) : base.customTags,
          autoBackups: Array.isArray(parsed.autoBackups) ? parsed.autoBackups.slice(0, 10) : base.autoBackups,
          checkins: Array.isArray(parsed.checkins) ? parsed.checkins : base.checkins,
          habits: Array.isArray(parsed.habits) ? parsed.habits : base.habits,
          timer: (parsed.timer && typeof parsed.timer === 'object' && !Array.isArray(parsed.timer)) ? parsed.timer : base.timer,
          dailyAdvice: (parsed.dailyAdvice && typeof parsed.dailyAdvice === 'object') ? parsed.dailyAdvice : base.dailyAdvice
        };
        state.settings.interests = sanitizeInterests(state.settings.interests);
        state.settings.goals = sanitizeGoals(state.settings.goals);
        state.checkins = sanitizeCheckins(state.checkins);
        state.habits = sanitizeHabits(state.habits);
        state.timer.endsAt = Number(state.timer.endsAt) || 0;
        state.timer.label = String(state.timer.label || '').slice(0, 40);
        state.timer.notified = !!state.timer.notified;
        saveState();
        syncRemindersToServer();
        applyTheme();
        applyFontSize();
        applyAccent();
        loadSettingsForm();
        setGreeting();
        renderMessages();
        renderNotes();
        renderTasks();
        renderToday();
        renderMoodHistory();
        renderFavorites();
        renderDailyAdvice();
        renderHoroscope(state.settings.zodiac);
        renderCustomTags();
        renderAutoBackups();
        renderProfile();
        conversationMemory = { topic: '', intent: '', lastUserText: '', lastReply: '' };
        initTimer();
        const total = state.messages.length + state.notes.length + state.tasks.length
          + state.moods.length + state.favorites.length + state.reminders.length;
        showToast(`Backup importado (${total} itens).`);
      } catch (e) {
        showToast('Arquivo de backup inválido.');
      }
    };
    reader.onerror = () => showToast('Não consegui ler o arquivo.');
    reader.readAsText(file);
  }

  // ---------- Daily advice ----------
  function renderDailyAdvice() {
    const d = getDailyAdvice();
    dailyAdviceText.textContent = `"${d.text}"`;
  }

  // ---------- Update checker ----------
  function normalizeVersion(v) {
    return String(v || '').trim().replace(/^v/i, '');
  }

  function compareVersions(a, b) {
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

  function setUpdateStatus(text, type) {
    if (!updateStatus) return;
    updateStatus.textContent = text;
    updateStatus.className = `update-status ${type || ''}`.trim();
  }

  function releaseItems(value) {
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

  function renderUpdateModalChanges(info) {
    if (!updateModalChanges) return;
    updateModalChanges.innerHTML = '';
    const changes = info && info.releaseChanges && typeof info.releaseChanges === 'object'
      ? info.releaseChanges
      : {};
    const groups = [
      { title: 'Adicionado', items: releaseItems(changes.added) },
      { title: 'Melhorias', items: releaseItems(changes.improved) },
      { title: 'Correções', items: releaseItems(changes.fixed) }
    ];
    let hasGroups = false;

    for (const group of groups) {
      if (!group.items.length) continue;
      hasGroups = true;
      const section = document.createElement('section');
      section.className = 'update-change-section';
      const title = document.createElement('h3');
      title.className = 'update-change-title';
      title.textContent = group.title;
      const list = document.createElement('ul');
      list.className = 'update-change-list';
      for (const item of group.items) {
        const li = document.createElement('li');
        li.textContent = item;
        list.appendChild(li);
      }
      section.appendChild(title);
      section.appendChild(list);
      updateModalChanges.appendChild(section);
    }

    if (!hasGroups) {
      const notes = releaseItems(info && (info.releaseNotes || info.release_notes));
      const section = document.createElement('section');
      section.className = 'update-change-section';
      const title = document.createElement('h3');
      title.className = 'update-change-title';
      title.textContent = 'O que mudou';
      const list = document.createElement('ul');
      list.className = 'update-change-list';
      const items = notes.length ? notes : ['Uma nova versão da interface está disponível.'];
      for (const item of items) {
        const li = document.createElement('li');
        li.textContent = item;
        list.appendChild(li);
      }
      section.appendChild(title);
      section.appendChild(list);
      updateModalChanges.appendChild(section);
    }
  }

  function openUpdateModal(latest, info, installed) {
    pendingWebUpdate = { version: normalizeVersion(latest), info: info || {}, installed: !!installed };
    if (updateModalVersion) {
      updateModalVersion.textContent = pendingWebUpdate.installed
        ? `A versão ${pendingWebUpdate.version} já está instalada. Veja as novidades desta atualização.`
        : `A versão ${pendingWebUpdate.version} já está disponível. Veja o que mudou e atualize sem baixar outro app.`;
    }
    renderUpdateModalChanges(pendingWebUpdate.info);
    if (updateNowBtn) {
      updateNowBtn.disabled = false;
      updateNowBtn.textContent = pendingWebUpdate.installed ? 'Continuar' : 'Atualizar agora';
    }
    try {
      if (pendingWebUpdate.installed) {
        localStorage.setItem(`luna_changelog_seen_${pendingWebUpdate.version}`, '1');
      } else {
        localStorage.setItem(`luna_update_changelog_shown_${pendingWebUpdate.version}`, '1');
      }
    } catch (e) { /* ignore */ }
    if (updateModal) updateModal.style.display = 'flex';
  }

  function closeUpdateModal(dismiss) {
    if (dismiss && pendingWebUpdate) {
      try {
        if (pendingWebUpdate.installed) {
          localStorage.setItem(`luna_changelog_seen_${pendingWebUpdate.version}`, '1');
        } else {
          localStorage.setItem(`luna_update_dialog_dismissed_${pendingWebUpdate.version}`, '1');
        }
      } catch (e) { /* ignore */ }
    }
    if (updateModal) updateModal.style.display = 'none';
  }

  function webUpdateDismissed(version) {
    try { return localStorage.getItem(`luna_update_dialog_dismissed_${normalizeVersion(version)}`) === '1'; }
    catch (e) { return false; }
  }

  async function fetchWebReleaseInfo() {
    try {
      const res = await fetch(`./version.json?ts=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return {};
      return await res.json();
    } catch (e) {
      return {};
    }
  }

  async function showWebUpdateDialog(latest, info, manual) {
    const version = normalizeVersion(latest);
    if (!version || compareVersions(version, APP_VERSION) <= 0) return false;
    setUpdateStatus(`Atualização da interface v${version} disponível — atualize sem baixar outro APK.`, 'warn');
    if (!manual && webUpdateDismissed(version)) return false;
    checkServiceWorkerUpdate(true);
    openUpdateModal(version, info || {});
    if (downloadUpdateBtn) {
      downloadUpdateBtn.style.display = '';
      downloadUpdateBtn.textContent = 'Atualizar interface';
    }
    return true;
  }

  async function showCurrentReleaseDialog() {
    if (onboardingModal && onboardingModal.style.display !== 'none') return;
    const info = await fetchWebReleaseInfo();
    const version = normalizeVersion(info.version || '');
    if (!version || version !== APP_VERSION) return;
    try {
      if (localStorage.getItem(`luna_changelog_seen_${version}`) === '1' ||
          localStorage.getItem(`luna_update_changelog_shown_${version}`) === '1') return;
    } catch (e) { /* ignore */ }
    openUpdateModal(version, info, true);
  }

  // Versão realmente instalada: no APK é a versão do pacote Android;
  // na PWA é a versão do app.js.
  function getNativeAppVersion() {
    try {
      if (typeof window === 'undefined') return '';
      const b = window.LunaNative;
      if (b && typeof b.getAppVersion === 'function') {
        return String(b.getAppVersion() || '').trim();
      }
    } catch (e) { /* ponte antiga sem getAppVersion */ }
    return '';
  }

  // Versão da interface web (app.js), sempre a versão publicada da PWA.
  // No APK esta é a versão da interface carregada dentro da WebView;
  // a versão nativa do pacote Android fica em getNativeAppVersion().
  function currentAppVersion() {
    return APP_VERSION;
  }

  // APK com ponte nova: baixa a atualização para o cache do próprio app e
  // abre o instalador do Android. Nada é salvo na pasta Downloads e as
  // atualizações antigas são apagadas antes de cada novo download.
  function apkUpdateBridge() {
    try {
      if (typeof window === 'undefined') return null;
      const b = window.LunaNative;
      return b && typeof b.updateApk === 'function' ? b : null;
    } catch (e) { return null; }
  }

  function apkUpdateSupported() {
    return !!apkUpdateBridge();
  }

  // Status enviado pelo Android durante a atualização (call do WebView).
  window.__lunaApkStatus = function (status, detail) {
    if (status === 'started') showToast('Baixando a atualização do APK...');
    else if (status === 'ready') showToast('Atualização baixada. Toque em "Instalar" para concluir.');
    else if (status === 'permission') showToast('Autorize a instalação de apps da Luna nas configurações para atualizar.');
    else if (status === 'error') showToast('Não foi possível atualizar: ' + (detail || 'erro desconhecido'));
  };

  // Abre a atualização da nova versão: no APK recente baixa e instala por
  // dentro do app; no APK antigo usa a ponte de links; na PWA abre o link.
  function openUpdateDownload() {
    if (!pendingUpdate || !pendingUpdate.url) return;
    const url = pendingUpdate.url;
    const bridge = nativeBridge();
    const upBridge = apkUpdateBridge();
    const apkUrl = pendingUpdate.apkUrl || (/\.apk(?:[?#]|$)/i.test(url) ? url : '');
    if (upBridge && apkUrl) {
      try {
        upBridge.updateApk(apkUrl);
        return; // o acompanhamento vem por window.__lunaApkStatus
      } catch (e) { /* segue para o fallback */ }
    }
    if (bridge && typeof bridge.openUrl === 'function') {
      try {
        bridge.openUrl(url);
        showToast('Abrindo o download da atualização...');
        return;
      } catch (e) { /* segue para o fallback */ }
    }
    if (bridge) {
      // APK antigo (sem ponte de download): mostra o link para copiar e abrir no Chrome.
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
      } catch (e) { /* ignore */ }
      if (updateStatus) {
        updateStatus.textContent = `Copie o link e abra no Chrome: ${url}`;
        updateStatus.className = 'update-status warn';
      }
      showToast('Copie o link acima e abra no Chrome para baixar.');
      return;
    }
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('Abrindo a página de download...');
    } catch (e) {
      showToast('Não foi possível abrir o download. Copie o link acima.');
    }
  }

  function renderUpdateAvailable(latest, url, apkUrl) {
    if (!updateStatus) return;
    updateStatus.textContent = `Nova versão disponível: v${latest}. `;
    updateStatus.className = 'update-status warn';
    const label = apkUrl
      ? (apkUpdateSupported() ? `Atualizar APK v${latest}` : `Baixar APK v${latest}`)
      : `Ver release v${latest}`;
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = label;
    a.className = 'update-link';
    a.addEventListener('click', (e) => {
      const bridge = nativeBridge();
      if (bridge && typeof bridge.openUrl === 'function') {
        e.preventDefault();
        openUpdateDownload();
      }
    });
    updateStatus.appendChild(a);
    if (downloadUpdateBtn) {
      downloadUpdateBtn.style.display = '';
      downloadUpdateBtn.textContent = apkUrl
        ? (apkUpdateSupported() ? `Atualizar APK v${latest}` : `Baixar APK v${latest}`)
        : `Abrir release v${latest}`;
    }
  }

  function hideUpdateAvailable() {
    pendingWebUpdate = null;
    if (downloadUpdateBtn) downloadUpdateBtn.style.display = 'none';
  }

  // Aviso automático (uma vez por versão), com botão para baixar
  function maybeShowUpdateNotice(latest, url, apkUrl) {
    const key = `luna_update_notice_${latest}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch (e) { /* sem storage: mostra mesmo assim */ }
    showToast(`Nova versão v${latest} disponível!`, {
      label: 'Atualizar',
      onClick: () => {
        pendingUpdate = { version: latest, url, apkUrl };
        openUpdateDownload();
      }
    });
  }

  // Atualização do APP WEB (sem baixar APK): o conteúdo vem do GitHub Pages,
  // então basta recarregar a página para usar a versão nova.
  async function checkWebUpdate() {
    try {
      const res = await fetch(`./version.json?ts=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const latest = normalizeVersion(data.version || '');
      if (!latest || compareVersions(latest, APP_VERSION) <= 0) return;
      await showWebUpdateDialog(latest, data, false);
    } catch (e) { /* offline: nada a fazer */ }
  }

  async function checkForUpdates(manual = true) {
    const nativeVersion = getNativeAppVersion();
    const current = nativeVersion || APP_VERSION;
    if (appVersionLabel) appVersionLabel.textContent = current;
    if (checkUpdateBtn) checkUpdateBtn.disabled = true;
    setUpdateStatus('Verificando atualizações...', 'muted');
    hideUpdateAvailable();

    // Try remote latest release from GitHub; fall back to local version.json when offline/unavailable
    try {
      const res = await fetch(LATEST_RELEASE_API, {
        headers: { 'Accept': 'application/vnd.github+json' },
        cache: 'no-store'
      });
      if (!res.ok) throw new Error('http ' + res.status);
      const data = await res.json();
      const latest = normalizeVersion(data.tag_name || data.name || '');
      const releaseUrl = data.html_url || REPO_RELEASES_URL;
      let apkUrl = '';
      if (Array.isArray(data.assets)) {
        const asset = data.assets.find(a => a && /\.apk$/i.test(a.name || ''));
        if (asset && asset.browser_download_url) apkUrl = asset.browser_download_url;
      }
      if (!latest) throw new Error('no version');

      // PWA/web: atualiza a interface sem APK. No app Android, o APK acompanha
      // sempre a mesma versão da interface.
      const webUpdateAvailable = compareVersions(latest, APP_VERSION) > 0;
      if (webUpdateAvailable && !nativeVersion) {
        const info = await fetchWebReleaseInfo();
        if (!info.releaseChanges && data.body) info.releaseNotes = data.body;
        await showWebUpdateDialog(latest, info, manual);
        return;
      }

      if (nativeVersion && compareVersions(latest, current) > 0 && !apkUrl) {
        apkUrl = `https://github.com/angelsivafenix-ai/assistente-luna/releases/download/v${latest}/luna-debug.apk`;
      }

      // No APK Android a versão do pacote acompanha a versão da interface.
      // Quando existe release mais nova, o APK correspondente também existe.
      if (nativeVersion) {
        if (compareVersions(latest, current) > 0) {
          pendingUpdate = { version: latest, url: apkUrl || releaseUrl, apkUrl };
          renderUpdateAvailable(latest, pendingUpdate.url, apkUrl);
          checkServiceWorkerUpdate(true);
          if (manual) {
            showToast(`Atualização disponível: v${latest}`, {
              label: 'Atualizar APK',
              onClick: openUpdateDownload
            });
          } else {
            maybeShowUpdateNotice(latest, pendingUpdate.url, apkUrl);
          }
        } else {
          setUpdateStatus(`Interface e APK na versão mais recente (v${current}).`, 'ok');
          if (manual) showToast('Você já está na versão mais recente.');
        }
        return;
      }

      if (compareVersions(latest, current) > 0) {
        pendingUpdate = { version: latest, url: apkUrl || releaseUrl, apkUrl };
        renderUpdateAvailable(latest, pendingUpdate.url, apkUrl);
        // no celular/PWA: tenta atualizar o app direto, sem download
        checkServiceWorkerUpdate(true);
        if (manual) {
          showToast(`Atualização disponível: v${latest}`, {
            label: 'Atualizar',
            onClick: openUpdateDownload
          });
        } else {
          maybeShowUpdateNotice(latest, pendingUpdate.url, apkUrl);
        }
      } else {
        setUpdateStatus(`Você está na versão mais recente (v${current}).`, 'ok');
        if (manual) showToast('Você já está na versão mais recente.');
      }
      return;
    } catch (e) {
      // fallback: local version.json (useful for offline/PWA)
      try {
        const res2 = await fetch('./version.json', { cache: 'no-store' });
        if (res2.ok) {
          const local = await res2.json();
          const latestLocal = normalizeVersion(local.version || '');
          if (latestLocal && compareVersions(latestLocal, current) > 0) {
            const requiresApk = local.requiresApk === true;
            if (nativeVersion) {
              const guess = `https://github.com/angelsivafenix-ai/assistente-luna/releases/download/v${latestLocal}/luna-debug.apk`;
              pendingUpdate = { version: latestLocal, url: guess, apkUrl: guess };
              renderUpdateAvailable(latestLocal, guess, guess);
            } else {
              await showWebUpdateDialog(latestLocal, local, manual);
              return;
            }
          } else {
            setUpdateStatus(`Versão atual: v${current}. (Sem conexão para verificar online)`, 'muted');
          }
          if (manual) showToast('Verificação concluída (modo offline).');
          return;
        }
      } catch (_) { /* ignore */ }
      setUpdateStatus(`Não foi possível verificar agora. Versão atual: v${current}.`, 'muted');
      if (manual) showToast('Não foi possível verificar atualizações.');
    } finally {
      if (checkUpdateBtn) checkUpdateBtn.disabled = false;
    }
  }

  // ---------- Event wiring ----------
  // ---------- Voice ----------
  let recognition = null;
  let recognizing = false;

  function setupVoice() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (micBtn) micBtn.style.display = 'none';
      return;
    }
    recognition = new SR();
    recognition.lang = 'pt-BR';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      recognizing = true;
      if (micBtn) micBtn.classList.add('listening');
      showToast('Ouvindo... pode falar.');
    };
    recognition.onend = () => {
      recognizing = false;
      if (micBtn) micBtn.classList.remove('listening');
    };
    recognition.onerror = (e) => {
      recognizing = false;
      if (micBtn) micBtn.classList.remove('listening');
      if (e.error !== 'no-speech' && e.error !== 'aborted') showToast('Não consegui ouvir. Tente novamente.');
    };
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      chatInput.value = transcript;
      autoResizeTextarea();
      // if final result, send automatically
      const last = event.results[event.results.length - 1];
      if (last && last.isFinal) {
        setTimeout(() => { if (chatInput.value.trim()) handleSend(); }, 250);
      }
    };
  }

  function toggleMic() {
    if (!recognition) { showToast('Reconhecimento de voz não suportado neste dispositivo.'); return; }
    if (recognizing) { try { recognition.stop(); } catch (e) {} return; }
    try { recognition.start(); } catch (e) { showToast('Não foi possível iniciar o microfone.'); }
  }

  function bindEvents() {
    // Toast com ação (ex.: atualizar o app)
    bindToastAction();

    // Sidebar
    menuBtn.addEventListener('click', openSidebar);
    menuBtn.addEventListener('touchend', (e) => {
      e.preventDefault();
      openSidebar();
    }, { passive: false });
    closeSidebarBtn.addEventListener('click', closeSidebar);
    overlay.addEventListener('click', closeSidebar);
    if (openProfileFromSidebar) openProfileFromSidebar.addEventListener('click', () => {
      showView('profile');
      closeSidebar();
    });

    // Card "Conselho do dia" no rodapé da sidebar
    const dailyCard = document.querySelector('.sidebar-footer .daily-card');
    if (dailyCard) {
      const openAdvice = () => {
        showView('advice');
        closeSidebar();
      };
      dailyCard.addEventListener('click', openAdvice);
      dailyCard.addEventListener('touchend', (e) => {
        e.preventDefault();
        openAdvice();
      }, { passive: false });
    }

    // Card do perfil rápido (sidebar-user): clicar em qualquer lugar abre o perfil
    const sidebarUser = document.querySelector('.sidebar-user');
    if (sidebarUser) {
      const openProfile = (e) => {
        if (e && e.target && e.target.closest('button')) return; // não intercepta o botão de abrir perfil
        showView('profile');
        closeSidebar();
      };
      sidebarUser.addEventListener('click', openProfile);
      sidebarUser.addEventListener('touchend', (e) => {
        e.preventDefault();
        openProfile(e);
      }, { passive: false });
    }

    // Swipe lateral para abrir a sidebar (zona de toque esquerda)
    document.addEventListener('touchstart', handleSidebarTouchStart, { passive: false });
    document.addEventListener('touchmove', handleSidebarTouchMove, { passive: false });
    document.addEventListener('touchend', handleSidebarTouchEnd);

    navItems.forEach(btn => {
      btn.addEventListener('click', () => showView(btn.dataset.view));
      // No WebView do Android, o evento "click" às vezes não chega em
      // elementos dentro de containers com overflow. O "pointerup"/"touchend"
      // garante a navegação pela barra lateral.
      btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        showView(btn.dataset.view);
      }, { passive: false });
    });
    bottomTabs.forEach(btn => {
      btn.addEventListener('click', () => showView(btn.dataset.view));
      btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        showView(btn.dataset.view);
      }, { passive: false });
    });

    // Tela "Hoje"
    if (todayQuickAddBtn) todayQuickAddBtn.addEventListener('click', () => {
      if (!todayQuickInput) return;
      const text = todayQuickInput.value.trim();
      if (!text) { showToast('Escreva a tarefa.'); return; }
      addTodayQuickTask(text);
      todayQuickInput.value = '';
    });
    if (todayQuickInput) todayQuickInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (todayQuickAddBtn) todayQuickAddBtn.click();
      }
    });
    if (todayCheckinSaveBtn) todayCheckinSaveBtn.addEventListener('click', saveTodayCheckin);
    if (todayHabitAddBtn) todayHabitAddBtn.addEventListener('click', addTodayHabit);
    if (todayHabitInput) todayHabitInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTodayHabit();
      }
    });
    if (todayTimerButtons) todayTimerButtons.querySelectorAll('[data-minutes]').forEach(btn => {
      btn.addEventListener('click', () => startTimer(btn.dataset.minutes, 'Foco'));
    });
    if (todayTimerCancelBtn) todayTimerCancelBtn.addEventListener('click', stopTimer);
    if (timerChip) timerChip.addEventListener('click', () => showView('today'));

    // Chat
    sendBtn.addEventListener('click', handleSend);
    chatInput.addEventListener('input', () => {
      autoResizeTextarea();
      updateSlashMenu();
    });
    chatInput.addEventListener('keydown', (e) => {
      const commands = slashMenu && slashMenu.style.display !== 'none' ? $$('.slash-command', slashMenu) : [];
      if (commands.length) {
        let activeIndex = commands.findIndex(btn => btn.classList.contains('active'));
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          activeIndex = (activeIndex + 1) % commands.length;
          commands.forEach((btn, i) => btn.classList.toggle('active', i === activeIndex));
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          activeIndex = activeIndex <= 0 ? commands.length - 1 : activeIndex - 1;
          commands.forEach((btn, i) => btn.classList.toggle('active', i === activeIndex));
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          const active = commands[Math.max(0, activeIndex)] || commands[0];
          chatInput.value = active.dataset.slashCommand || '';
          autoResizeTextarea();
          updateSlashMenu();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          const active = commands[Math.max(0, activeIndex)] || commands[0];
          chatInput.value = active.dataset.slashCommand || '';
          slashMenu.style.display = 'none';
          autoResizeTextarea();
          chatInput.focus();
          return;
        }
        if (e.key === 'Escape') {
          slashMenu.style.display = 'none';
          return;
        }
      }
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    });
    clearChatBtn.addEventListener('click', () => clearChat(true));
    if (micBtn) micBtn.addEventListener('click', toggleMic);

    suggestionChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const msg = chip.dataset.msg || chip.textContent;
        chatInput.value = msg;
        autoResizeTextarea();
        if (msg.endsWith(' ')) {
          chatInput.focus();
        } else {
          handleSend();
        }
      });
    });

    // Busca global
    if (searchBtn) searchBtn.addEventListener('click', () => openGlobalSearch());
    if (searchCloseBtn) searchCloseBtn.addEventListener('click', closeGlobalSearch);
    if (globalSearchInput) globalSearchInput.addEventListener('input', renderGlobalSearch);
    if (searchOverlay) searchOverlay.addEventListener('click', (e) => {
      if (e.target === searchOverlay) closeGlobalSearch();
    });

    // Advice
    randomAdviceBtn.addEventListener('click', () => showAdvice(null));
    copyAdviceBtn.addEventListener('click', copyCurrentAdvice);
    if (shareAdviceBtn) shareAdviceBtn.addEventListener('click', shareCurrentAdvice);
    adviceCategoryBtns.forEach(btn => {
      btn.addEventListener('click', () => showAdvice(btn.dataset.category));
    });

    // Notes
    addNoteBtn.addEventListener('click', addNote);
    noteInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        addNote();
      }
    });
    if (noteSearchInput) noteSearchInput.addEventListener('input', renderNotes);
    if (noteFilterSelect) noteFilterSelect.addEventListener('change', renderNotes);
    if (noteTagFilterInput) noteTagFilterInput.addEventListener('input', renderNotes);
    if (noteTagFilterSelect) noteTagFilterSelect.addEventListener('change', renderNotes);

    // Tasks
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addTask();
      }
    });
    if (taskSearchInput) taskSearchInput.addEventListener('input', renderTasks);
    if (taskStatusFilter) taskStatusFilter.addEventListener('change', renderTasks);
    if (taskPriorityFilter) taskPriorityFilter.addEventListener('change', renderTasks);
    if (taskSortSelect) taskSortSelect.addEventListener('change', renderTasks);
    if (taskTagFilterSelect) taskTagFilterSelect.addEventListener('change', renderTasks);
    if (clearDoneTasksBtn) clearDoneTasksBtn.addEventListener('click', clearDoneTasks);

    // Mood
    moodCards.forEach(card => {
      card.addEventListener('click', () => {
        handleMoodSelect(card.dataset.mood, card.dataset.label, card.dataset.emoji);
      });
    });

    // Horoscope
    zodiacCards.forEach(card => {
      card.addEventListener('click', () => {
        showView('horoscope');
        renderHoroscope(card.dataset.sign);
      });
    });
    if (horoscopeTodayBtn) horoscopeTodayBtn.addEventListener('click', () => {
      if (!state.settings.zodiac) { showToast('Selecione um signo primeiro.'); return; }
      renderHoroscope(state.settings.zodiac);
      showToast('Horóscopo do dia atualizado.');
    });
    if (copyHoroscopeBtn) copyHoroscopeBtn.addEventListener('click', copyHoroscope);
    if (compatBtn) compatBtn.addEventListener('click', showCompatibility);

    // Settings
    saveSettingsBtn.addEventListener('click', saveSettings);
    resetDataBtn.addEventListener('click', handleReset);

    // Profile
    if (profileSaveBtn) profileSaveBtn.addEventListener('click', saveProfile);
    if (profileAvatarInput) profileAvatarInput.addEventListener('change', handleProfileAvatarChange);
    if (profileRemoveAvatarBtn) profileRemoveAvatarBtn.addEventListener('click', removeProfileAvatar);
    if (profileBioInput && profileBioCounter) profileBioInput.addEventListener('input', () => {
      const len = profileBioInput.value.length;
      profileBioCounter.textContent = `${len}/400`;
      profileBioCounter.classList.toggle('limit', len > 360);
    });
    [profileBirthDay, profileBirthMonth, profileBirthYear].forEach(select => {
      if (select) select.addEventListener('change', autoFillZodiacFromBirthday);
    });
    if (profileAddInterestBtn) profileAddInterestBtn.addEventListener('click', () => {
      if (addInterest(profileInterestInput.value)) profileInterestInput.value = '';
    });
    if (profileInterestInput) profileInterestInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (addInterest(profileInterestInput.value)) profileInterestInput.value = '';
      }
    });
    if (profileAddGoalBtn) profileAddGoalBtn.addEventListener('click', () => {
      if (addGoal(profileGoalInput.value)) profileGoalInput.value = '';
    });
    if (profileGoalInput) profileGoalInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (addGoal(profileGoalInput.value)) profileGoalInput.value = '';
      }
    });
    if (profilePersonalizeToggle) profilePersonalizeToggle.addEventListener('change', () => {
      state.settings.personalize = profilePersonalizeToggle.checked;
      saveState();
      showToast(profilePersonalizeToggle.checked ? 'Vou usar seu perfil nas respostas.' : 'Não vou mais usar seu perfil nas respostas.');
    });
    if (profileShareBtn) profileShareBtn.addEventListener('click', shareProfile);
    if (profileShareCopyBtn) profileShareCopyBtn.addEventListener('click', () => copyProfileText(profileShareText.value || profileSummaryText()));
    if (exportDataBtn) exportDataBtn.addEventListener('click', exportData);
    if (importDataBtn && importFileInput) {
      importDataBtn.addEventListener('click', () => importFileInput.click());
      importFileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        importData(file);
        importFileInput.value = '';
      });
    }
    if (checkUpdateBtn) checkUpdateBtn.addEventListener('click', () => checkForUpdates(true));
    if (downloadUpdateBtn) downloadUpdateBtn.addEventListener('click', () => {
      if (pendingWebUpdate) openUpdateModal(pendingWebUpdate.version, pendingWebUpdate.info);
      else openUpdateDownload();
    });
    if (updateNowBtn) updateNowBtn.addEventListener('click', () => {
      if (pendingWebUpdate && pendingWebUpdate.installed) closeUpdateModal(true);
      else applyAppUpdate();
    });
    if (updateLaterBtn) updateLaterBtn.addEventListener('click', () => closeUpdateModal(true));
    if (addReminderBtn) addReminderBtn.addEventListener('click', addReminderManual);
    if (notifToggle) notifToggle.addEventListener('change', () => { if (notifToggle.checked) ensureNotificationPermission(true); });
    if (pushEnableBtn) pushEnableBtn.addEventListener('click', enablePush);
    if (pushDisableBtn) pushDisableBtn.addEventListener('click', disablePush);
    if (pushTestBtn) pushTestBtn.addEventListener('click', sendPushTest);
    if (openOnboardingBtn) openOnboardingBtn.addEventListener('click', () => maybeShowOnboarding(true));
    if (onboardingSaveBtn) onboardingSaveBtn.addEventListener('click', saveOnboarding);
    if (onboardingSkipBtn) onboardingSkipBtn.addEventListener('click', () => { closeOnboarding(true); showToast('Você pode personalizar depois nas Configurações.'); });
    if (installAppBtn) installAppBtn.addEventListener('click', triggerInstall);
    if (installAppBtnSettings) installAppBtnSettings.addEventListener('click', triggerInstall);
    if (addCustomTagBtn) addCustomTagBtn.addEventListener('click', addCustomTagFromInput);
    if (newTagInput) newTagInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTagFromInput(); } });
    if (createSnapshotBtn) createSnapshotBtn.addEventListener('click', createManualSnapshot);
    if (copyDiagnosticsBtn) copyDiagnosticsBtn.addEventListener('click', copyDiagnostics);
    if (clearCacheBtn) clearCacheBtn.addEventListener('click', clearAppCache);
    if (reloadAppBtn) reloadAppBtn.addEventListener('click', reloadApp);

    // Close sidebar on ESC
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        openGlobalSearch();
        return;
      }
      if (e.key === 'Escape') {
        closeSidebar();
        closeGlobalSearch();
        if (slashMenu) slashMenu.style.display = 'none';
        if (updateModal && updateModal.style.display !== 'none') closeUpdateModal(true);
      }
    });
  }

  // ---------- Diagnóstico e ajuda ----------
  function diagnosticsReport() {
    const bridge = nativeBridge();
    const notificationPermission = ('Notification' in window) ? Notification.permission : 'indisponível';
    const lines = [
      `Luna web: v${APP_VERSION}`,
      `APK instalado: ${getNativeAppVersion() || 'não instalado (PWA)'}`,
      `Instalação: ${bridge ? 'APK Android' : 'PWA / navegador'}`,
      `Conexão: ${navigator.onLine ? 'online' : 'offline'}`,
      `Service Worker: ${('serviceWorker' in navigator) ? (navigator.serviceWorker.controller ? 'ativo' : 'disponível') : 'indisponível'}`,
      `Notificações: ${notificationPermission}`,
      `Push configurado: ${state.settings.pushEnabled ? 'sim' : 'não'}`,
      `Alarmes nativos: ${bridge ? 'disponíveis' : 'não aplicáveis fora do APK'}`,
      `Mensagens: ${state.messages.length}`,
      `Notas: ${state.notes.length}`,
      `Tarefas: ${state.tasks.length}`,
      `Lembretes: ${state.reminders.length}`,
      `Check-ins: ${state.checkins.length}`,
      `Hábitos: ${state.habits.length}`,
      `Timer: ${timerRemaining() > 0 ? `${state.timer.label || 'Foco'} — ${formatTimer(timerRemaining())}` : 'parado'}`,
      `Último backup exportado: ${state.settings.lastExportAt ? formatDateTime(state.settings.lastExportAt) : 'nunca'}`
    ];
    return lines.join('\n');
  }

  function renderDiagnostics() {
    if (!diagnosticsList) return;
    const items = [
      ['Versão da interface', `v${currentAppVersion()}`],
      ['Instalação', nativeBridge() ? 'APK Android' : 'PWA / navegador'],
      ['APK', getNativeAppVersion() ? `v${getNativeAppVersion()}` : 'Não instalado'],
      ['Internet', navigator.onLine ? 'Conectado' : 'Sem conexão'],
      ['Service Worker', ('serviceWorker' in navigator) ? (navigator.serviceWorker.controller ? 'Ativo' : 'Disponível') : 'Indisponível'],
      ['Notificações', ('Notification' in window) ? Notification.permission : 'Indisponíveis'],
      ['Alarmes nativos', nativeBridge() ? 'Disponíveis' : 'Somente no APK'],
      ['Push', state.settings.pushEnabled ? 'Ativado' : 'Desativado'],
      ['Dados locais', `${state.messages.length + state.notes.length + state.tasks.length + state.reminders.length + state.moods.length + state.favorites.length + state.checkins.length + state.habits.length} itens`],
      ['Timer', timerRemaining() > 0 ? formatTimer(timerRemaining()) : 'Parado'],
      ['Último export', state.settings.lastExportAt ? formatDateTime(state.settings.lastExportAt) : 'Nunca exportado']
    ];
    diagnosticsList.innerHTML = items.map(([label, value]) => `
      <div class="diag-row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('');
  }

  async function copyDiagnostics() {
    const text = diagnosticsReport();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Diagnóstico copiado.');
        return;
      }
    } catch (e) { /* fallback abaixo */ }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('Diagnóstico copiado.'); }
    catch (e) { showToast('Não foi possível copiar o diagnóstico.'); }
    document.body.removeChild(ta);
  }

  async function clearAppCache() {
    if (!confirm('Limpar o cache do app? Seus dados, notas e configurações serão preservados.')) return;
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        const lunaKeys = keys.filter(key => key.startsWith('luna-v'));
        await Promise.all(lunaKeys.map(key => caches.delete(key)));
      }
      showToast('Cache do app limpo. Os dados locais foram preservados.');
    } catch (e) {
      showToast('Não foi possível limpar o cache agora.');
    }
  }

  function reloadApp() {
    try { window.location.reload(); }
    catch (e) { showToast('Não foi possível recarregar o app.'); }
  }

  // ---------- Service worker (PWA/offline) ----------
  let swRegistration = null;
  let waitingWorker = null;
  let reloadingForUpdate = false;

  async function applyAppUpdate() {
    if (reloadingForUpdate) return;
    reloadingForUpdate = true;
    if (updateNowBtn) {
      updateNowBtn.disabled = true;
      updateNowBtn.textContent = 'Atualizando...';
    }
    closeUpdateModal(false);

    const registration = swRegistration;
    const readyWorker = waitingWorker || (registration && registration.waiting);
    if (readyWorker) {
      waitingWorker = readyWorker;
      try { readyWorker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { /* ignore */ }
    }
    if (registration) {
      try { await registration.update(); } catch (e) { /* recarrega pela rede */ }
      await new Promise(resolve => setTimeout(resolve, 250));
      const worker = waitingWorker || registration.waiting;
      if (worker && worker !== readyWorker) {
        waitingWorker = worker;
        try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { /* ignore */ }
      }
    }
    // A interface usa rede antes do cache; o recarregamento já aplica a versão nova.
    setTimeout(() => reloadApp(), 800);
  }

  function checkServiceWorkerUpdate(force = false) {
    if (!swRegistration) return;
    swRegistration.update().catch(() => {});
  }

  function watchServiceWorker(reg) {
    swRegistration = reg;
    if (reg.waiting && navigator.serviceWorker.controller) {
      waitingWorker = reg.waiting;
      checkWebUpdate();
      showToast('Nova versão disponível — toque aqui para atualizar.', { label: 'Atualizar', onClick: applyAppUpdate });
    }
    reg.addEventListener('updatefound', () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          waitingWorker = installing;
          checkWebUpdate();
          showToast('Nova versão disponível — toque aqui para atualizar.', { label: 'Atualizar', onClick: applyAppUpdate });
        }
      });
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').then((reg) => {
          watchServiceWorker(reg);
          checkServiceWorkerUpdate();
        }).catch(() => {
          // SW registration may fail on file://; app still works
        });
      });
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloadingForUpdate) window.location.reload();
      });
      // checa por versão nova quando o app volta para o primeiro plano
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          checkServiceWorkerUpdate();
          checkWebUpdate();
        }
      });
    }
  }

  // ---------- Init / Reminders ----------
  function checkReminder() {
    try {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2,'0');
      const mm = String(now.getMinutes()).padStart(2,'0');
      const current = `${hh}:${mm}`;
      const today = dayKey(now);
      let changed = false;

      // New multi reminders
      for (const rem of (state.reminders || [])) {
        if (!rem.enabled) continue;
        if (rem.date && rem.date !== today) continue;
        const fireKey = rem.date ? `${rem.date} ${rem.time}` : `${today} ${rem.time}`;
        if (rem.lastFired === fireKey) continue;

        const isExact = rem.time === current;
        let catchUp = false;
        if (!isExact && rem.time < current) {
          // recupera o aviso perdido enquanto o app estava fechado (só se o lembrete
          // já existia antes do horário agendado)
          const created = rem.createdAt ? new Date(rem.createdAt) : null;
          const scheduled = new Date(`${rem.date || today}T${rem.time}:00`);
          let createdBefore;
          if (!created || Number.isNaN(created.getTime())) createdBefore = !!rem.date;
          else createdBefore = created <= scheduled;
          catchUp = !Number.isNaN(scheduled.getTime()) && createdBefore;
        }
        if (!isExact && !catchUp) continue;

        rem.lastFired = fireKey;
        changed = true;
        notifyReminder(rem.text || 'Lembrete da Luna');
        if (rem.date && rem.date === today) rem.enabled = false; // one-off
      }

      // Hábitos com lembrete diário (no APK, o alarme nativo entrega; aqui,
      // notificamos enquanto o app/PWA estiver aberto).
      for (const habit of (state.habits || [])) {
        if (!habit || !habit.reminderTime || habit.reminderTime !== current) continue;
        const fireKey = `${today} ${habit.reminderTime}`;
        if (habit.lastFired === fireKey) continue;
        habit.lastFired = fireKey;
        changed = true;
        notifyReminder(`Hábito do dia: ${habit.title}`);
      }

      // Legacy fallback
      if (state.settings.reminderEnabled && state.settings.reminderTime === current && state.reminderLastFired !== today) {
        state.reminderLastFired = today;
        changed = true;
        notifyReminder(state.settings.reminderText || 'Hora de cuidar de você.');
      }

      if (changed) saveState();
    } catch (e) { /* ignore */ }
  }

  function startReminderLoop() {
    checkReminder();
    setInterval(checkReminder, 30000);
  }

  // ---------- Campo estelar ----------
  function initStars() {
    const field = $('#spaceField');
    if (!field) return;
    const count = window.innerWidth < 700 ? 110 : 170;
    field.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const star = document.createElement('div');
      star.className = 'star';
      const x = Math.random() * 100;
      const y = Math.random() * 100;
      const size = Math.random() * 1.6 + 0.5;
      const opacity = Math.random() * 0.7 + 0.15;
      const dur = Math.random() * 6 + 2;
      const delay = Math.random() * 8;
      star.style.left = `${x}%`;
      star.style.top = `${y}%`;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.setProperty('--s-op', opacity);
      star.style.setProperty('--s-sc', size > 1 ? size : 1);
      star.style.setProperty('--s-dur', `${dur}s`);
      star.style.setProperty('--s-delay', `${delay}s`);
      field.appendChild(star);
    }
  }

  function init() {
    try {
      let lastRenderedDay = dayKey();
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        const currentDay = dayKey();
        if (currentDay !== lastRenderedDay) {
          lastRenderedDay = currentDay;
          renderToday();
          setGreeting();
          updateChristmasDecoration();
        } else {
          // Pode ser que o dia vire enquanto o app ficou em segundo plano.
          updateChristmasDecoration();
        }
      });
      applyTheme();
      applyFontSize();
      applyAccent();
      setGreeting();
      loadSettingsForm();
      renderProfile();
      renderSidebarUser();
      renderDailyAdvice();
      renderToday();
      renderMessages();
      renderNotes();
      renderTasks();
      renderMoodHistory();
      renderFavorites();
      renderCustomTags();
      renderAutoBackups();
      showAdvice(null);

      setupVoice();
      setupInstallPrompt();
      registerServiceWorker();
      if (appVersionLabel) appVersionLabel.textContent = currentAppVersion();
      renderHoroscope(state.settings.zodiac);
      setTimeout(() => { checkForUpdates(false); }, 1200);
      setTimeout(() => { checkWebUpdate(); }, 2000);
      setTimeout(() => { showCurrentReleaseDialog(); }, 2300);
      setTimeout(() => { checkBackupReminder(); }, 2500);
      setTimeout(() => { initPush(); }, 1800);
      // Sazonal: atualiza quando a janela (Natal/Ano Novo) muda.
      setTimeout(() => { updateChristmasDecoration(); }, 60000);
      startReminderLoop();
      initTimer();
      syncNativeReminders();
      watchNativeReminders();
      maybeShowOnboarding(false);
      applyTranslations();
      updateChristmasDecoration();
      initStars();
      window.addEventListener('resize', initStars);
    } catch (e) {
      try { showToast('Erro ao inicializar o app: ' + (e && e.message ? e.message : String(e))); } catch (_) {}
      console.error('init falhou:', e);
    } finally {
      // bindEvents SEMPRE roda, mesmo se algo acima falhar:
      try {
        bindEvents();
      } catch (e2) {
        console.error('bindEvents falhou:', e2);
      }
      try {
        console.log('[Luna] listeners ligados | nav:', navItems.length, '| abas:', bottomTabs.length);
      } catch (e3) { /* ignore */ }
    }
  }

  // ---------- Rede de segurança: erros não tratados ----------
  // Se algo lançar um erro inesperado (fora dos try/catch existentes), avisamos
  // o usuário com a opção de recarregar, em vez de falhar em silêncio. O aviso
  // é throttled para não repetir em loop, e o próprio handler nunca lança.
  let lastGlobalErrorAt = 0;
  function handleGlobalError(err, source) {
    try {
      console.error('[Luna] erro não tratado (' + source + '):', err);
      const now = Date.now();
      if (now - lastGlobalErrorAt < 5000) return; // evita spam/loop
      lastGlobalErrorAt = now;
      if (typeof showToast === 'function') {
        showToast('Algo deu errado. Toque em Recarregar para tentar de novo.', {
          label: 'Recarregar',
          onClick: () => { try { location.reload(); } catch (e) { /* ignore */ } }
        });
      }
    } catch (e) { /* o handler nunca pode lançar */ }
  }
  window.addEventListener('error', (e) => {
    handleGlobalError((e && (e.error || e.message)) || 'erro', 'error');
  });
  window.addEventListener('unhandledrejection', (e) => {
    handleGlobalError((e && e.reason) || 'promessa rejeitada', 'unhandledrejection');
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
