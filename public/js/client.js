/**
 * Клиент игры «ОРГ: Тени Леса» (Семинар 6):
 * - Спокойный темп передвижения и раскачки на лианах
 * - Крупные детализированные модельки и многослойный лес
 * - Свитки (вместо сердечек), Пауза, единая переключаемая кнопка музыки/звука
 * - Undertale-файтинги при ошибке с уникальными атаками для каждого злодея
 */
(function () {
  const STORAGE_BOARD_KEY = 'org_seminar6_forest_board_v1';
  const STORAGE_SEEN_Q_KEY = 'org_seminar6_seen_questions_v1';
  const WORLD_W = 2580;
  const WORLD_H = 500;
  const GROUND_Y = 458;

  const PLATFORMS = [
    { kind: 'ground', x: 0, y: GROUND_Y, w: 940, h: 46 },
    { kind: 'ground', x: 1040, y: GROUND_Y, w: 570, h: 46 },
    { kind: 'ground', x: 1710, y: GROUND_Y, w: 390, h: 46 },
    { kind: 'ground', x: 2180, y: GROUND_Y, w: 400, h: 46 },

    // Участок 1
    { kind: 'branch', x: 175, y: 370, w: 125, h: 16 },
    { kind: 'branch', x: 325, y: 290, w: 135, h: 16 },
    { kind: 'branch', x: 515, y: 235, w: 145, h: 16 },
    { kind: 'branch', x: 695, y: 178, w: 140, h: 16 },
    { kind: 'branch', x: 865, y: 295, w: 110, h: 16 },
    { kind: 'branch', x: 1055, y: 270, w: 150, h: 16 },

    // Участок 2
    { kind: 'branch', x: 1320, y: 370, w: 125, h: 16 },
    { kind: 'branch', x: 1480, y: 295, w: 135, h: 16 },
    { kind: 'branch', x: 1650, y: 225, w: 140, h: 16 },
    { kind: 'branch', x: 1825, y: 164, w: 135, h: 16 },
    { kind: 'branch', x: 1995, y: 285, w: 120, h: 16 },
    { kind: 'branch', x: 2185, y: 252, w: 160, h: 16 }
  ];

  const HIDDEN_HOLLOWS = [
    { x: 392, y: 290, w: 96, h: 168 },
    { x: 1492, y: 295, w: 96, h: 163 }
  ];

  // Колючие корни-шипы в цвет деревьев на 1-м участке (перепрыгивай!)
  const ROOT_SPIKES = [
    { x: 245, y: GROUND_Y, w: 36, h: 20 },
    { x: 575, y: GROUND_Y, w: 42, h: 22 },
    { x: 790, y: GROUND_Y, w: 36, h: 20 },
    { x: 1125, y: GROUND_Y, w: 38, h: 20 }
  ];

  const VINES = [
    { id: 'vine1', anchorX: 995, anchorY: 0, len: 245, angle: 0.25, angVel: 0, phase: 0 },
    { id: 'vine2', anchorX: 1660, anchorY: 0, len: 260, angle: -0.2, angVel: 0, phase: 1.5 },
    { id: 'vine3', anchorX: 2135, anchorY: 0, len: 240, angle: 0.3, angVel: 0, phase: 3.0 }
  ];

  // Атмосферная 8-битная мелодия (ля-минор, мягкое фоновое сопровождение)
  const MUSIC_NOTES = [220, 261.63, 329.63, 293.66, 220, 246.94, 293.66, 261.63, 196, 246.94, 293.66, 261.63];

  const app = {
    content: null,
    hasServer: false,
    screen: 'menu',
    paused: false,
    musicOn: true,
    audioCtx: null,
    musicTimer: null,
    musicStep: 0,
    typewriterTimer: null,
    keys: new Set(),
    run: [],
    revealedIds: new Set(),
    neutralizedIds: new Set(),
    usedQuestionIds: [],
    scrolls: 5,
    maxScrolls: 5,
    teaCharges: 1,
    score: 0,
    wrongAttempts: 0,
    mistakeLog: [],
    exitReached: false,
    activeEntry: null,
    battle: null,
    lastRecord: null,
    camX: 0,
    visualLight: 0,
    lastFrameTime: 0,
    accumulator: 0,
    tick: 0,
    toastTimer: 0,
    player: {
      name: 'Тень',
      x: 55,
      y: GROUND_Y - 39,
      w: 42,
      h: 39,
      vx: 0,
      vy: 0,
      onGround: true,
      facingLeft: false,
      mode: 'idle',
      attachedVine: null,
      vinePos: 0.75,
      vineStep: 0,
      vineClimbing: false,
      vineCooldown: 0,
      hurtCooldown: 0,
      landTimer: 0,
      animPhase: 0,
      dust: [],
      jumpPressed: false
    }
  };

  const el = {
    topbar: document.getElementById('topbar'),
    hudScrollIcons: document.getElementById('hudScrollIcons'),
    hudScrollCount: document.getElementById('hudScrollCount'),
    hudProgress: document.getElementById('hudProgress'),
    hudZone: document.getElementById('hudZone'),
    hudScore: document.getElementById('hudScore'),
    btnPauseToggle: document.getElementById('btnPauseToggle'),
    btnSoundToggle: document.getElementById('btnSoundToggle'),
    screenMenu: document.getElementById('screenMenu'),
    screenSetup: document.getElementById('screenSetup'),
    screenGame: document.getElementById('screenGame'),
    screenLeaderboard: document.getElementById('screenLeaderboard'),
    inputPlayerName: document.getElementById('inputPlayerName'),
    setupError: document.getElementById('setupError'),
    forestCanvas: document.getElementById('forestCanvas'),
    toastBanner: document.getElementById('toastBanner'),
    pauseOverlay: document.getElementById('pauseOverlay'),
    quizOverlay: document.getElementById('quizOverlay'),
    villainPortrait: document.getElementById('villainPortrait'),
    quizTopic: document.getElementById('quizTopic'),
    quizVillainName: document.getElementById('quizVillainName'),
    quizHideSpot: document.getElementById('quizHideSpot'),
    quizPrompt: document.getElementById('quizPrompt'),
    quizOptions: document.getElementById('quizOptions'),
    quizFeedback: document.getElementById('quizFeedback'),
    battleOverlay: document.getElementById('battleOverlay'),
    battleTitle: document.getElementById('battleTitle'),
    battleHint: document.getElementById('battleHint'),
    battleCanvas: document.getElementById('battleCanvas'),
    battleTimer: document.getElementById('battleTimer'),
    battleStatus: document.getElementById('battleStatus'),
    btnUtFight: document.getElementById('btnUtFight'),
    btnUtAct: document.getElementById('btnUtAct'),
    btnUtItem: document.getElementById('btnUtItem'),
    btnUtMercy: document.getElementById('btnUtMercy'),
    personalResultBanner: document.getElementById('personalResultBanner'),
    leaderboardTableWrap: document.getElementById('leaderboardTableWrap'),
    mistakesReviewBox: document.getElementById('mistakesReviewBox'),
    modalGlossary: document.getElementById('modalGlossary'),
    glossaryList: document.getElementById('glossaryList')
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ===== ЗВУК И ЕДИНАЯ КНОПКА МУЗЫКИ (как на 9-м скрине: динамик <-> динамик с крестиком) =====
  function renderSoundButtonIcon() {
    if (app.musicOn) {
      el.btnSoundToggle.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="3" y="6" width="3" height="4" fill="#1e2838"/>
          <polygon points="6,6 10,3 10,13 6,10" fill="#1e2838"/>
          <rect x="11" y="5" width="1" height="6" fill="#1e2838"/>
          <rect x="13" y="4" width="1" height="8" fill="#1e2838"/>
        </svg>`;
      el.btnSoundToggle.title = 'Музыка и звук: Включены (нажми, чтобы выключить)';
    } else {
      el.btnSoundToggle.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="2" y="6" width="3" height="4" fill="#1e2838"/>
          <polygon points="5,6 9,3 9,13 5,10" fill="#1e2838"/>
          <rect x="11" y="5" width="2" height="2" fill="#1e2838"/>
          <rect x="13" y="7" width="2" height="2" fill="#1e2838"/>
          <rect x="11" y="9" width="2" height="2" fill="#1e2838"/>
          <rect x="14" y="5" width="1" height="2" fill="#1e2838"/>
          <rect x="14" y="9" width="1" height="2" fill="#1e2838"/>
        </svg>`;
      el.btnSoundToggle.title = 'Музыка и звук: Выключены (нажми, чтобы включить)';
    }
  }

  function ensureAudio() {
    if (!app.musicOn) return null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!app.audioCtx) app.audioCtx = new Ctx();
      if (app.audioCtx.state === 'suspended') app.audioCtx.resume();
      return app.audioCtx;
    } catch {
      return null;
    }
  }

  function playTone(freq, duration, type, volume = 0.05) {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch { /* ignore */ }
  }

  function startMusicLoop() {
    if (app.musicTimer) return;
    app.musicTimer = setInterval(() => {
      if (!app.musicOn || app.paused || app.screen !== 'game') return;
      const note = MUSIC_NOTES[app.musicStep % MUSIC_NOTES.length];
      app.musicStep += 1;
      playTone(note, 0.36, 'triangle', 0.022);
    }, 440);
  }

  function setPaused(val) {
    app.paused = Boolean(val);
    el.btnPauseToggle.textContent = app.paused ? '▶' : '⏸';
    el.pauseOverlay.classList.toggle('hidden', !app.paused);
    if (app.paused) app.keys.clear();
  }

  function showToast(text) {
    el.toastBanner.textContent = text;
    el.toastBanner.classList.remove('hidden');
    app.toastTimer = 150;
  }

  function showScreen(name) {
    app.screen = name;
    el.screenMenu.classList.toggle('hidden', name !== 'menu');
    el.screenSetup.classList.toggle('hidden', name !== 'setup');
    el.screenGame.classList.toggle('hidden', name !== 'game');
    el.screenLeaderboard.classList.toggle('hidden', name !== 'leaderboard');
    const cut = document.getElementById('screenCutscene');
    if (cut) cut.classList.toggle('hidden', name !== 'cutscene');
    el.topbar.classList.toggle('hidden', name !== 'game');
    if (name !== 'game') setPaused(false);
  }

  function isZone2Unlocked() {
    const zone1 = app.run.filter((item) => item.villain.zone === 1);
    return zone1.length > 0 && zone1.every((item) => app.neutralizedIds.has(item.villain.id));
  }

  function updateHud() {
    el.hudScrollIcons.innerHTML = '';
    for (let i = 0; i < app.maxScrolls; i++) {
      const c = document.createElement('canvas');
      c.width = 26;
      c.height = 24;
      c.className = 'scroll-mini';
      window.PixelArt.drawScrollIcon(c, i < app.scrolls);
      el.hudScrollIcons.appendChild(c);
    }
    el.hudScrollCount.textContent = `${app.scrolls}/${app.maxScrolls}`;
    el.hudProgress.textContent = `Злодеи: ${app.neutralizedIds.size} / ${app.run.length}`;
    el.hudZone.textContent = isZone2Unlocked() ? 'Участок 2 / 2 (Открыт!)' : 'Участок 1 / 2';
    el.hudScore.textContent = `Очки: ${app.score}`;
  }

  function getLocalBoard() {
    try {
      const raw = localStorage.getItem(STORAGE_BOARD_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveLocalBoardEntry(record) {
    const list = getLocalBoard();
    list.push(record);
    list.sort((a, b) => {
      if (b.neutralizedCount !== a.neutralizedCount) return b.neutralizedCount - a.neutralizedCount;
      if (b.heartsLeft !== a.heartsLeft) return b.heartsLeft - a.heartsLeft;
      return b.score - a.score;
    });
    const trimmed = list.slice(0, 30);
    try {
      localStorage.setItem(STORAGE_BOARD_KEY, JSON.stringify(trimmed));
    } catch { /* ignore */ }
    return trimmed;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 1500) {
    if (typeof AbortController === 'undefined') {
      return fetch(url, options);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchLeaderboard() {
    if (app.hasServer) {
      try {
        const res = await fetchWithTimeout('/api/leaderboard', {}, 1500);
        if (res.ok) {
          const data = await res.json();
          return data.entries || [];
        }
      } catch { /* fallback */ }
    }
    return getLocalBoard();
  }

  async function submitRunResult() {
    const payload = {
      name: app.player.name,
      neutralizedCount: app.neutralizedIds.size,
      totalVillains: app.run.length,
      heartsLeft: app.scrolls,
      maxHearts: app.maxScrolls,
      wrongAttempts: app.wrongAttempts
    };
    if (app.hasServer) {
      try {
        const res = await fetchWithTimeout('/api/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, 1800);
        if (res.ok) {
          const json = await res.json();
          app.lastRecord = json.saved;
          return json.entries;
        }
      } catch { /* fallback */ }
    }
    const localRecord = window.ORG_LOCAL_ENGINE.calculateResult(payload);
    app.lastRecord = localRecord;
    return saveLocalBoardEntry(localRecord);
  }

  function renderGlossary() {
    el.glossaryList.innerHTML = '';
    app.content.TEXTBOOK_GLOSSARY.forEach((item) => {
      const div = document.createElement('div');
      div.className = 'glossary-item';
      div.innerHTML = `<h4>${escapeHtml(item.term)}</h4><div>${escapeHtml(item.text)}</div>`;
      el.glossaryList.appendChild(div);
    });
  }

  function getSeenQuestionIds() {
    try {
      const raw = localStorage.getItem(STORAGE_SEEN_Q_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveSeenQuestionIds(ids) {
    try {
      localStorage.setItem(STORAGE_SEEN_Q_KEY, JSON.stringify(ids));
    } catch { /* ignore */ }
  }

  function getTotalQuestionsCount() {
    const serverLen = app.content && app.content.QUESTION_BANK ? app.content.QUESTION_BANK.length : 0;
    const localLen = window.ORG_CONTENT && window.ORG_CONTENT.QUESTION_BANK ? window.ORG_CONTENT.QUESTION_BANK.length : 0;
    return Math.max(serverLen, localLen, 18);
  }

  function serverHasLatestQuestions() {
    const serverLen = app.content && app.content.QUESTION_BANK ? app.content.QUESTION_BANK.length : 0;
    const localLen = window.ORG_CONTENT && window.ORG_CONTENT.QUESTION_BANK ? window.ORG_CONTENT.QUESTION_BANK.length : 0;
    return app.hasServer && serverLen >= localLen;
  }

  function markQuestionSeen(qId) {
    if (!qId) return;
    const total = getTotalQuestionsCount();
    let seen = getSeenQuestionIds().filter((id) => id !== qId);
    seen.push(qId);
    if (seen.length > total) {
      seen = seen.slice(seen.length - total);
    }
    saveSeenQuestionIds(seen);
  }

  function startForestRun() {
    const totalQuestions = getTotalQuestionsCount();
    let excludeIds = getSeenQuestionIds();
    if (excludeIds.length >= totalQuestions) {
      excludeIds = excludeIds.slice(-6);
      saveSeenQuestionIds(excludeIds);
    }

    const runData = window.ORG_LOCAL_ENGINE.drawRandomRun(6, excludeIds);
    app.maxScrolls = window.ORG_LOCAL_ENGINE.MAX_HEARTS;
    runData.forEach((item) => {
      item.needsFreshQuestion = false;
      item.lockedForRematch = false;
      item.fiftyFifty = false;
      item.answering = false;
    });

    app.run = runData;
    app.usedQuestionIds = [];
    app.revealedIds = new Set();
    app.neutralizedIds = new Set();
    app.scrolls = app.maxScrolls;
    app.teaCharges = 1;
    app.score = 0;
    app.wrongAttempts = 0;
    app.mistakeLog = [];
    app.exitReached = false;
    app.activeEntry = null;
    app.battle = null;
    app.lastRecord = null;
    app.camX = 0;
    app.visualLight = 0;
    app.accumulator = 0;

    Object.assign(app.player, {
      x: 55,
      y: GROUND_Y - 39,
      vx: 0,
      vy: 0,
      onGround: true,
      facingLeft: false,
      mode: 'idle',
      attachedVine: null,
      vinePos: 0.75,
      vineStep: 0,
      vineClimbing: false,
      vineCooldown: 0,
      hurtCooldown: 0,
      landTimer: 0,
      animPhase: 0,
      dust: [],
      jumpPressed: false
    });

    el.quizOverlay.classList.add('hidden');
    el.battleOverlay.classList.add('hidden');
    setPaused(false);
    updateHud();
    showScreen('game');
    startMusicLoop();
    showToast('Найди 3 злодеев в сумраке, чтобы открыть путь дальше!');
  }

  function startTypewriter(fullText) {
    if (app.typewriterTimer) {
      clearInterval(app.typewriterTimer);
      app.typewriterTimer = null;
    }
    const formatted = `* ${fullText}`;
    let idx = 0;
    el.quizPrompt.textContent = '';
    el.quizPrompt.onclick = () => {
      if (app.typewriterTimer) {
        clearInterval(app.typewriterTimer);
        app.typewriterTimer = null;
      }
      el.quizPrompt.textContent = formatted;
    };
    app.typewriterTimer = setInterval(() => {
      idx += 2;
      el.quizPrompt.textContent = formatted.slice(0, idx);
      if (idx % 6 === 0) playTone(380, 0.02, 'square', 0.015);
      if (idx >= formatted.length) {
        clearInterval(app.typewriterTimer);
        app.typewriterTimer = null;
      }
    }, 22);
  }

  function drawReplacementQuestionSync(avoidId = null) {
    const totalQuestions = getTotalQuestionsCount();
    const excludeSet = new Set([...app.usedQuestionIds, ...getSeenQuestionIds()]);
    if (avoidId) excludeSet.add(avoidId);
    if (excludeSet.size >= totalQuestions) {
      const keep = avoidId ? [avoidId] : [];
      saveSeenQuestionIds(keep);
      excludeSet.clear();
      app.usedQuestionIds = [...keep];
      keep.forEach((id) => excludeSet.add(id));
    }
    const excludeList = [...excludeSet];
    let q = window.ORG_LOCAL_ENGINE && window.ORG_LOCAL_ENGINE.drawSingleRandomQuestion
      ? window.ORG_LOCAL_ENGINE.drawSingleRandomQuestion(excludeList)
      : null;
    if (!q || !Array.isArray(q.options) || !q.options.length) {
      const bank = (window.ORG_CONTENT && window.ORG_CONTENT.QUESTION_BANK) || [];
      q = bank[Math.floor(Math.random() * bank.length)];
    }
    if (q && q.id) {
      if (!app.usedQuestionIds.includes(q.id)) {
        app.usedQuestionIds.push(q.id);
      }
      try { markQuestionSeen(q.id); } catch { /* ignore */ }
    }
    return q;
  }

  function wakeVillain(entry) {
    if (!entry || !entry.villain) return;
    try {
      app.activeEntry = entry;
      entry.answering = false;
      app.revealedIds.add(entry.villain.id);
      app.keys.clear();
      try {
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
          document.activeElement.blur();
        }
      } catch { /* ignore */ }
      try { playTone(520, 0.12, 'triangle'); } catch { /* ignore */ }

      const hasValidQuestion = entry.question && Array.isArray(entry.question.options) && entry.question.options.length > 0;
      if (!hasValidQuestion || (entry.needsFreshQuestion && !entry.lockedForRematch)) {
        entry.question = drawReplacementQuestionSync(entry.question ? entry.question.id : null);
      }
      entry.lockedForRematch = false;
      entry.needsFreshQuestion = false;

      const { villain, question } = entry;
      try { markQuestionSeen(question.id); } catch { /* ignore */ }
      if (question.id && !app.usedQuestionIds.includes(question.id)) {
        app.usedQuestionIds.push(question.id);
      }
      const usedActBoost = Boolean(entry.fiftyFifty);
      let visibleOptions = Array.isArray(question.options) ? question.options : [];
      if (usedActBoost && visibleOptions.length > 2) {
        const correctOpt = visibleOptions.find((o) => o.id === question.correctId);
        const wrongOpts = visibleOptions.filter((o) => o.id !== question.correctId);
        const oneWrong = wrongOpts[Math.floor(Math.random() * wrongOpts.length)];
        if (correctOpt && oneWrong) {
          visibleOptions = Math.random() > 0.5 ? [correctOpt, oneWrong] : [oneWrong, correctOpt];
        }
      }
      entry.fiftyFifty = false;

      try {
        window.PixelArt.renderVillainPortrait(el.villainPortrait, villain.sprite);
      } catch { /* ignore portrait glitch */ }

      el.quizTopic.textContent = question.topic || 'ОРГ • Семинар 6';
      el.quizVillainName.textContent = `* ${villain.name || 'Тень леса'}`;
      const explText = String(question.explanation || 'Опирайся на ключевые понятия учебника РАНХиГС.');
      el.quizHideSpot.textContent = usedActBoost
        ? `⚡ Анализ ACT: 1 неверный ответ убран! Подсказка: ${explText.slice(0, 82)}...`
        : (villain.hideSpot || '');
      try {
        startTypewriter(question.prompt || '');
      } catch {
        el.quizPrompt.textContent = `* ${question.prompt || ''}`;
      }
      el.quizFeedback.classList.add('hidden');
      el.quizFeedback.innerHTML = '';

      el.quizOptions.innerHTML = visibleOptions
        .map((opt) => `<button class="ut-choice-btn" data-opt="${opt.id}" type="button"><span>${escapeHtml(opt.text)}</span></button>`)
        .join('');

      el.quizOptions.querySelectorAll('[data-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          btn.blur();
          handleQuizAnswer(btn.dataset.opt);
        });
      });

      el.battleOverlay.classList.add('hidden');
      el.quizOverlay.classList.remove('hidden');
    } catch (err) {
      console.error('Ошибка открытия диалога злодея:', err);
      app.activeEntry = null;
      app.battle = null;
      el.quizOverlay.classList.add('hidden');
      el.battleOverlay.classList.add('hidden');
      app.player.hurtCooldown = 45;
      showToast(`Сбой диалога (${err && err.message ? err.message : 'повтори подход'})`);
    }
  }

  function handleQuizAnswer(optionId) {
    const entry = app.activeEntry;
    if (!entry || !entry.question || entry.answering) return;
    entry.answering = true;

    if (app.typewriterTimer) {
      clearInterval(app.typewriterTimer);
      app.typewriterTimer = null;
      el.quizPrompt.textContent = `* ${entry.question.prompt}`;
    }

    const result = window.ORG_LOCAL_ENGINE.evaluateAnswer(entry.question.id, optionId);

    el.quizOptions.querySelectorAll('[data-opt]').forEach((btn) => {
      btn.disabled = true;
      if (btn.dataset.opt === result.correctOptionId) btn.classList.add('chosen');
      else if (btn.dataset.opt === optionId) btn.classList.add('wrong');
    });

    el.quizFeedback.classList.remove('hidden');

    if (result.isCorrect) {
      playTone(523.25, 0.08, 'triangle');
      setTimeout(() => playTone(659.25, 0.08, 'triangle'), 75);
      setTimeout(() => playTone(783.99, 0.14, 'square'), 150);
      const wasUnlocked = isZone2Unlocked();
      app.neutralizedIds.add(entry.villain.id);
      app.score += result.points;
      updateHud();

      const unlockedNow = !wasUnlocked && isZone2Unlocked();
      const allClearedNow = app.neutralizedIds.size >= app.run.length;
      el.quizFeedback.innerHTML = `
        <div class="feedback-box">
          ✓ Злодей нейтрализован! +${result.points} очков. Лес стал светлее!<br>
          ${unlockedNow ? '<strong>✨ Открыт новый участок леса справа!</strong><br>' : ''}
          ${allClearedNow ? '<strong>🏡 Все 6 злодеев побеждены! Иди вправо к домику Кирила Юрьевича!</strong><br>' : ''}
          <span style="font-weight:400">${escapeHtml(result.explanation)}</span>
        </div>
        <div class="btn-row">
          <button id="btnContinueForest" class="slate-btn" type="button">${allClearedNow ? '🏡 К выходу!' : '✓ Продолжить путь'}</button>
        </div>
      `;
      document.getElementById('btnContinueForest').addEventListener('click', (e) => {
        e.currentTarget.blur();
        el.quizOverlay.classList.add('hidden');
        app.activeEntry = null;
        if (allClearedNow) {
          showToast('Выход открыт! Иди направо к тёплому домику Кирила Юрьевича!');
        } else if (unlockedNow) {
          showToast('Путь в ночной лунный лес открыт! Ищи новых злодеев справа!');
        }
      });
    } else {
      playTone(170, 0.2, 'sawtooth');
      app.wrongAttempts += 1;
      if (!app.mistakeLog.some((m) => m.prompt === entry.question.prompt)) {
        app.mistakeLog.push({
          topic: entry.question.topic,
          prompt: entry.question.prompt,
          correctText: result.correctOptionText,
          explanation: result.explanation
        });
      }

      el.quizFeedback.innerHTML = `
        <div class="feedback-box bad">
          ✕ Неверно! Начинается битва — враг переходит в атаку!<br>
          <span style="font-weight:400">Правильный ответ: ${escapeHtml(result.correctOptionText)}</span>
        </div>
        <div class="btn-row">
          <button id="btnStartUndertaleFight" class="slate-btn" type="button">⚔ Вступить в битву</button>
        </div>
      `;
      document.getElementById('btnStartUndertaleFight').addEventListener('click', (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.blur();
        entry.question = drawReplacementQuestionSync(entry.question ? entry.question.id : null);
        entry.lockedForRematch = true;
        entry.needsFreshQuestion = false;
        el.quizOverlay.classList.add('hidden');
        startBattle(entry, result);
      });
    }
  }

  // ===== БОЙ В СТИЛЕ UNDERTALE (Затемнение -> Выезд врага -> Уклонение сердцем -> 4 кнопки) =====
  function setUtButtonsEnabled(enabled) {
    el.btnUtFight.disabled = !enabled;
    el.btnUtAct.disabled = !enabled || (app.battle && app.battle.actUsed);
    el.btnUtItem.disabled = !enabled || app.teaCharges <= 0 || app.scrolls >= app.maxScrolls;
    el.btnUtMercy.disabled = !enabled;
  }

  function startBattle(entry, evalResult) {
    app.keys.clear();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    const box = { x: 85, y: 108, w: 370, h: 168 };
    app.battle = {
      entry,
      villain: entry.villain,
      evalResult,
      phase: 'intro', // 'intro' -> 'dodge' -> 'menu' -> ('slash' / 'dodge')
      introTick: 0,
      slashTick: 0,
      enemyHp: 100,
      menuText: '',
      actUsed: false,
      weakened: false,
      box,
      scrollPos: { x: box.x + box.w / 2, y: box.y + box.h / 2 },
      pointerTarget: null,
      projectiles: [],
      blasters: [],
      tick: 0,
      waveCount: 0,
      patternOffset: Math.floor(Math.random() * 3),
      durationFrames: 290, // ~4.8 сек уклонения с разными фазами атак
      hitsTaken: 0,
      invulnFrames: 0,
      hitFlash: 0
    };
    setUtButtonsEnabled(false);
    el.battleTitle.textContent = `⚔ ${entry.villain.name.toUpperCase()}`;
    el.battleHint.textContent = 'Двигай сердце (WASD / стрелки)! Голубые атаки — СТОЙ, оранжевые — ДВИГАЙСЯ!';
    el.battleTimer.textContent = 'БОЙ!';
    el.battleStatus.textContent = `${entry.villain.name} выходит на арену...`;
    el.battleOverlay.classList.remove('hidden');
  }

  function spawnBattleProjectile(b) {
    const bx = b.box.x;
    const by = b.box.y;
    const bw = b.box.w;
    const bh = b.box.h;
    const sp = b.villain.sprite;
    const sm = b.weakened ? 0.7 : 1.0;
    const phaseIdx = (Math.floor(b.tick / 96) + (b.patternOffset || 0)) % 3;

    if (sp === 'skeleton') {
      // Волна 0: разноцветные кости (белые + голубые + оранжевые)
      // Волна 1: Гастер-бластеры!
      // Волна 2: комбинированные кости + прицельный бластер
      if (phaseIdx === 1) {
        if (b.tick % 44 === 8) {
          b.waveCount += 1;
          const isH = b.waveCount % 2 === 1;
          if (isH) {
            const beamY = by + 30 + ((b.waveCount * 47) % (bh - 60));
            b.blasters.push({
              x: b.waveCount % 4 < 2 ? bx - 16 : bx + bw + 16,
              y: beamY,
              dir: 'h',
              warn: 36,
              fire: 22,
              beamW: 26,
              age: 0
            });
          } else {
            const beamX = bx + 44 + ((b.waveCount * 73) % (bw - 88));
            b.blasters.push({
              x: beamX,
              y: by - 14,
              dir: 'v',
              warn: 36,
              fire: 22,
              beamW: 26,
              age: 0
            });
          }
          playTone(210, 0.08, 'sawtooth', 0.04);
        }
        return;
      }

      const interval = b.weakened ? 38 : 28;
      if (b.tick % interval !== 0) return;
      b.waveCount += 1;
      const fromLeft = b.waveCount % 2 === 1;

      if (phaseIdx === 2 && b.waveCount % 3 === 0) {
        // Высокая цветная кость через всю коробку + бластер
        const colorKind = b.waveCount % 2 === 0 ? 'blue' : 'orange';
        b.projectiles.push({
          kind: 'bone',
          colorKind,
          rx: fromLeft ? bx + 2 : bx + bw - 14,
          ry: by + 4,
          rw: 12,
          rh: bh - 8,
          vx: (fromLeft ? 1 : -1) * 2.0 * sm
        });
        if (b.blasters.length === 0) {
          b.blasters.push({
            x: bx - 16,
            y: Math.round(b.scrollPos.y),
            dir: 'h',
            warn: 40,
            fire: 20,
            beamW: 24,
            age: 0
          });
        }
        return;
      }

      const atTop = b.waveCount % 4 < 2;
      const barH = 74;
      const colorKind = b.waveCount % 4 === 3 ? (b.waveCount % 8 === 3 ? 'blue' : 'orange') : null;
      b.projectiles.push({
        kind: 'bone',
        colorKind,
        rx: fromLeft ? bx + 2 : bx + bw - 14,
        ry: colorKind ? by + 4 : (atTop ? by + 2 : by + bh - barH - 2),
        rw: 12,
        rh: colorKind ? bh - 8 : barH,
        vx: (fromLeft ? 1 : -1) * 2.15 * sm
      });
      return;
    }

    if (sp === 'goblin') {
      // Волна 0: прыгающие мини-гоблины | Волна 1: стая мух с боков | Волна 2: двойные прыжки + дождь мух
      if (phaseIdx === 1) {
        if (b.tick % 32 === 0) {
          b.waveCount += 1;
          const fromLeft = b.waveCount % 2 === 1;
          const gap = b.waveCount % 3;
          [0, 1, 2].forEach((lane) => {
            if (lane === gap) return;
            b.projectiles.push({
              kind: 'fly',
              x: fromLeft ? bx + 6 : bx + bw - 6,
              y: by + 34 + lane * 48,
              vx: (fromLeft ? 1 : -1) * 2.0 * sm,
              vy: Math.sin(lane) * 0.25,
              r: 4
            });
          });
        }
        return;
      }

      const hopInt = b.weakened ? 44 : 32;
      if (b.tick % hopInt === 0) {
        b.waveCount += 1;
        const fromLeft = b.waveCount % 2 === 1;
        b.projectiles.push({
          kind: 'goblin',
          x: fromLeft ? bx + 12 : bx + bw - 12,
          y: by + bh - 12,
          vx: (fromLeft ? 1 : -1) * (phaseIdx === 2 ? 1.9 : 1.6) * sm,
          vy: phaseIdx === 2 ? -3.8 : -3.2,
          gravity: 0.088,
          r: 4.5
        });
      }
      if (b.tick % (b.weakened ? 52 : 38) === 12) {
        b.projectiles.push({
          kind: 'fly',
          x: bx + 24 + ((b.tick * 23) % (bw - 48)),
          y: by + 6,
          vx: (Math.random() - 0.5) * 0.65,
          vy: 1.45 * sm,
          r: 3.5
        });
      }
      return;
    }

    if (sp === 'reaper') {
      // Волна 0: коридоры лезвий | Волна 1: косы-бумеранги | Волна 2: диагональные взмахи с углов
      if (phaseIdx === 1) {
        if (b.tick % 32 === 0) {
          b.waveCount += 1;
          const fromLeft = b.waveCount % 2 === 1;
          b.projectiles.push({
            kind: 'scythe',
            boomerang: true,
            accel: (fromLeft ? -1 : 1) * 0.042 * sm,
            x: fromLeft ? bx + 6 : bx + bw - 6,
            y: by + 28 + ((b.waveCount * 41) % (bh - 56)),
            vx: (fromLeft ? 1 : -1) * 2.85 * sm,
            vy: 0,
            r: 5
          });
        }
        return;
      }
      if (phaseIdx === 2) {
        if (b.tick % 30 === 0) {
          b.waveCount += 1;
          const fromLeft = b.waveCount % 2 === 1;
          b.projectiles.push({
            kind: 'scythe',
            colorKind: b.waveCount % 3 === 0 ? 'orange' : null,
            x: fromLeft ? bx + 8 : bx + bw - 8,
            y: by + 10,
            vx: (fromLeft ? 1 : -1) * 1.85 * sm,
            vy: 1.25 * sm,
            r: 5
          });
        }
        return;
      }

      const interval = b.weakened ? 42 : 30;
      if (b.tick % interval !== 0) return;
      b.waveCount += 1;
      const fromLeft = b.waveCount % 2 === 1;
      const lanes = [by + 24, by + bh / 2, by + bh - 24];
      const safeIdx = b.waveCount % 3;
      lanes.forEach((ly, idx) => {
        if (idx === safeIdx) return;
        b.projectiles.push({
          kind: 'scythe',
          x: fromLeft ? bx + 6 : bx + bw - 6,
          y: ly,
          vx: (fromLeft ? 1 : -1) * 2.05 * sm,
          vy: 0,
          r: 4.5
        });
      });
      return;
    }

    if (sp === 'merchant') {
      // Волна 0: ряды яблок | Волна 1: рикошет монет (в т.ч. оранжевые) | Волна 2: перекрёстный дождь
      if (phaseIdx === 1) {
        if (b.tick % 30 === 0) {
          b.waveCount += 1;
          const fromLeft = b.waveCount % 2 === 1;
          b.projectiles.push({
            kind: 'coin',
            bounce: true,
            colorKind: b.waveCount % 3 === 0 ? 'orange' : null,
            x: fromLeft ? bx + 8 : bx + bw - 8,
            y: by + 24 + ((b.waveCount * 35) % (bh - 48)),
            vx: (fromLeft ? 1 : -1) * 1.8 * sm,
            vy: (b.waveCount % 2 === 0 ? 1 : -1) * 1.55 * sm,
            r: 4.5
          });
        }
        return;
      }

      const interval = b.weakened ? 44 : 32;
      if (b.tick % interval === 0) {
        b.waveCount += 1;
        const cols = 6;
        const safeCol = (b.waveCount * 2) % cols;
        for (let c = 0; c < cols; c++) {
          if (c === safeCol) continue;
          b.projectiles.push({
            kind: 'apple',
            x: bx + 24 + c * ((bw - 48) / (cols - 1)),
            y: by + 6,
            vx: phaseIdx === 2 ? (b.waveCount % 2 === 0 ? 0.35 : -0.35) : 0,
            vy: 1.65 * sm,
            r: 4
          });
        }
      }
      return;
    }

    if (sp === 'worm') {
      // Волна 0: змейка из 4 звеньев | Волна 1: две встречные змейки | Волна 2: голубая змейка (не двигайся!)
      if (phaseIdx === 1) {
        const cycle = b.tick % 50;
        if (cycle === 0 || cycle === 9 || cycle === 18) {
          b.projectiles.push({
            kind: 'venom',
            x: bx + 6,
            y: by + 42,
            vx: 1.9 * sm,
            vy: 0,
            wave: cycle * 0.2,
            r: 4.5
          });
          b.projectiles.push({
            kind: 'venom',
            x: bx + bw - 6,
            y: by + bh - 42,
            vx: -1.9 * sm,
            vy: 0,
            wave: cycle * 0.2 + 2,
            r: 4.5
          });
        }
        return;
      }

      const cycle = b.tick % 48;
      if (cycle === 0 || cycle === 8 || cycle === 16 || cycle === 24) {
        const block = Math.floor(b.tick / 48);
        const fromLeft = block % 2 === 0;
        const baseY = by + 38 + ((block * 43) % (bh - 76));
        b.projectiles.push({
          kind: 'venom',
          colorKind: phaseIdx === 2 && block % 2 === 1 ? 'blue' : null,
          x: fromLeft ? bx + 6 : bx + bw - 6,
          y: baseY,
          vx: (fromLeft ? 1 : -1) * 2.0 * sm,
          vy: 0,
          wave: cycle * 0.16,
          r: 4.5
        });
      }
      return;
    }

    // puffer — Волна 0: 8-лучевые звёзды | Волна 1: пузыри снизу + шипы сверху | Волна 2: оранжевый веер шипов
    if (phaseIdx === 1) {
      if (b.tick % 24 === 0) {
        b.waveCount += 1;
        b.projectiles.push({
          kind: 'bubble',
          x: bx + 26 + ((b.waveCount * 61) % (bw - 52)),
          y: by + bh - 8,
          vx: Math.sin(b.waveCount) * 0.45,
          vy: -1.55 * sm,
          r: 5
        });
      }
      if (b.tick % 48 === 0) {
        for (let i = -2; i <= 2; i++) {
          b.projectiles.push({
            kind: 'spike',
            x: bx + bw / 2,
            y: by + 10,
            vx: i * 0.75 * sm,
            vy: 1.55 * sm,
            r: 4
          });
        }
      }
      return;
    }

    const puffInt = b.weakened ? 60 : 46;
    if (b.tick % puffInt === 12) {
      b.waveCount += 1;
      const cx = bx + bw / 2 + (b.waveCount % 2 === 0 ? -55 : 55);
      const cy = by + bh / 2;
      const colorKind = phaseIdx === 2 && b.waveCount % 2 === 0 ? 'orange' : null;
      for (let a = 0; a < 8; a++) {
        const ang = (Math.PI * 2 * a) / 8 + b.waveCount * 0.35;
        b.projectiles.push({
          kind: 'spike',
          colorKind,
          x: cx,
          y: cy,
          vx: Math.cos(ang) * 1.45 * sm,
          vy: Math.sin(ang) * 1.45 * sm,
          r: 4
        });
      }
    }
  }

  function hitsHeart(pr, pos, isMoving) {
    if (pr.colorKind === 'blue' && !isMoving) return false;
    if (pr.colorKind === 'orange' && isMoving) return false;
    if (pr.kind === 'bone') {
      return pos.x + 6 > pr.rx && pos.x - 6 < pr.rx + pr.rw && pos.y + 6 > pr.ry && pos.y - 6 < pr.ry + pr.rh;
    }
    return Math.hypot(pr.x - pos.x, pr.y - pos.y) < pr.r + 5.5;
  }

  function stepBattle() {
    const b = app.battle;
    if (!b) return;
    b.tick += 1;

    if (b.phase === 'intro') {
      b.introTick += 1;
      const ctx = el.battleCanvas.getContext('2d');
      window.PixelArt.drawBattleArena(ctx, el.battleCanvas.width, el.battleCanvas.height, b);
      if (b.introTick >= 40) {
        b.phase = 'dodge';
        b.tick = 0;
        el.battleStatus.textContent = `${b.villain.attackName || 'Атака'}! Уклоняйся (голубое — стой, оранжевое — беги)!`;
        playTone(300, 0.1, 'triangle');
      }
      return;
    }

    if (b.phase === 'slash') {
      b.slashTick += 1;
      const ctx = el.battleCanvas.getContext('2d');
      window.PixelArt.drawBattleArena(ctx, el.battleCanvas.width, el.battleCanvas.height, b);
      if (b.slashTick >= 32) {
        const entry = b.entry;
        app.battle = null;
        el.battleOverlay.classList.add('hidden');
        wakeVillain(entry);
      }
      return;
    }

    if (b.phase === 'menu') {
      const ctx = el.battleCanvas.getContext('2d');
      window.PixelArt.drawBattleArena(ctx, el.battleCanvas.width, el.battleCanvas.height, b);
      return;
    }

    if (b.invulnFrames > 0) b.invulnFrames -= 1;
    if (b.hitFlash > 0) b.hitFlash -= 1;

    const spd = 3.3;
    let dx = 0;
    let dy = 0;
    if (app.keys.has('ArrowLeft') || app.keys.has('KeyA')) dx -= 1;
    if (app.keys.has('ArrowRight') || app.keys.has('KeyD')) dx += 1;
    if (app.keys.has('ArrowUp') || app.keys.has('KeyW')) dy -= 1;
    if (app.keys.has('ArrowDown') || app.keys.has('KeyS')) dy += 1;

    const isMoving = dx !== 0 || dy !== 0;
    if (isMoving) {
      const len = Math.hypot(dx, dy);
      b.scrollPos.x += (dx / len) * spd;
      b.scrollPos.y += (dy / len) * spd;
    }

    b.scrollPos.x = Math.max(b.box.x + 12, Math.min(b.box.x + b.box.w - 12, b.scrollPos.x));
    b.scrollPos.y = Math.max(b.box.y + 12, Math.min(b.box.y + b.box.h - 12, b.scrollPos.y));

    spawnBattleProjectile(b);

    // Динамическая подсказка по текущим голубым/оранжевым атакам
    if (b.hitsTaken === 0 && b.tick % 16 === 0) {
      const hasBlue = b.projectiles.some((p) => p.colorKind === 'blue');
      const hasOrange = b.projectiles.some((p) => p.colorKind === 'orange');
      if (hasBlue) {
        el.battleStatus.textContent = '💙 ГОЛУБАЯ АТАКА — СТОЙ НА МЕСТЕ, чтобы не получить урон!';
      } else if (hasOrange) {
        el.battleStatus.textContent = '🧡 ОРАНЖЕВАЯ АТАКА — ПРОХОДИ В ДВИЖЕНИИ!';
      }
    }

    // Обновление и проверка лучей Гастер-бластеров
    b.blasters = (b.blasters || []).filter((bl) => {
      bl.age += 1;
      if (bl.age >= bl.warn && bl.age < bl.warn + bl.fire && b.invulnFrames === 0) {
        const half = (bl.beamW * Math.max(0.55, 1 - (bl.age - bl.warn) / bl.fire)) / 2;
        const hitBeam = bl.dir === 'h'
          ? Math.abs(b.scrollPos.y - bl.y) < half + 4
          : Math.abs(b.scrollPos.x - bl.x) < half + 4;
        if (hitBeam) {
          b.hitsTaken += 1;
          b.invulnFrames = 48;
          b.hitFlash = 14;
          app.scrolls = Math.max(0, app.scrolls - 1);
          updateHud();
          playTone(140, 0.2, 'sawtooth');
          el.battleStatus.textContent = `Луч бластера! Потерян свиток (осталось ${app.scrolls})`;
        }
      }
      return bl.age < bl.warn + bl.fire;
    });

    b.projectiles = b.projectiles.filter((pr) => {
      if (pr.kind === 'bone') {
        pr.rx += pr.vx;
        if (b.invulnFrames === 0 && hitsHeart(pr, b.scrollPos, isMoving)) {
          b.hitsTaken += 1;
          b.invulnFrames = 48;
          b.hitFlash = 14;
          app.scrolls = Math.max(0, app.scrolls - 1);
          updateHud();
          playTone(150, 0.16, 'sawtooth');
          el.battleStatus.textContent = `Удар! Потерян свиток (осталось ${app.scrolls})`;
        }
        return pr.rx + pr.rw >= b.box.x - 6 && pr.rx <= b.box.x + b.box.w + 6;
      }

      if (pr.boomerang) {
        pr.vx += pr.accel;
      }
      if (pr.bounce) {
        if (pr.y <= b.box.y + 8 || pr.y >= b.box.y + b.box.h - 8) pr.vy = -pr.vy;
      }
      if (pr.kind === 'goblin' && pr.gravity) {
        pr.vy += pr.gravity;
        if (pr.y > b.box.y + b.box.h - 10) {
          pr.y = b.box.y + b.box.h - 10;
          pr.vy = -3.2;
        }
      }
      if (pr.kind === 'venom') {
        pr.y += Math.sin(b.tick * 0.1 + (pr.wave || 0)) * 0.85;
      }

      pr.x += pr.vx;
      pr.y += pr.vy;

      if (b.invulnFrames === 0 && hitsHeart(pr, b.scrollPos, isMoving)) {
        b.hitsTaken += 1;
        b.invulnFrames = 48;
        b.hitFlash = 14;
        app.scrolls = Math.max(0, app.scrolls - 1);
        updateHud();
        playTone(150, 0.16, 'sawtooth');
        el.battleStatus.textContent = `Удар! Потерян свиток (осталось ${app.scrolls})`;
        return false;
      }
      return pr.x >= b.box.x - 8 && pr.x <= b.box.x + b.box.w + 8 && pr.y >= b.box.y - 8 && pr.y <= b.box.y + b.box.h + 8;
    });

    el.battleTimer.textContent = `${Math.max(0, ((b.durationFrames - b.tick) / 60)).toFixed(1)} сек`;
    const ctx = el.battleCanvas.getContext('2d');
    window.PixelArt.drawBattleArena(ctx, el.battleCanvas.width, el.battleCanvas.height, b);

    if (app.scrolls <= 0) {
      finishBattleDefeat();
    } else if (b.tick >= b.durationFrames) {
      enterBattleMenuPhase();
    }
  }

  function enterBattleMenuPhase() {
    const b = app.battle;
    if (!b) return;
    b.phase = 'menu';
    b.projectiles = [];
    if (b.weakened) {
      const hint = b.entry.question.topic;
      b.menuText = `* АНАЛИЗ (${hint}):\n* 1 неверный ответ УБРАН (50/50)!\n* Атаки ослаблены на 30%.\n* Жми FIGHT, чтобы добить злодея!`;
    } else {
      b.menuText = `* Атака отражена! Выбери ход внизу:\n* FIGHT — удар и вопрос для победы\n* ACT — подсказка + 50/50 + ослабление\n* ITEM — чай (+1 свиток) | MERCY — уйти`;
    }
    el.battleTimer.textContent = 'ТВОЙ ХОД';
    el.battleHint.textContent = 'Выбери действие кнопками внизу: FIGHT, ACT, ITEM или MERCY!';
    el.battleStatus.textContent = b.weakened
      ? 'Злодей ослаблен (50/50 в вопросе)! Нажми FIGHT для удара!'
      : b.hitsTaken === 0
        ? 'Свитки целы! Используй ACT для ослабления или FIGHT для удара.'
        : `Потеряно свитков: ${b.hitsTaken}. Выбери действие!`;
    setUtButtonsEnabled(true);
  }

  function finishBattleDefeat() {
    app.battle = null;
    el.battleOverlay.classList.add('hidden');
    app.activeEntry = null;
    finishRunAndShowBoard();
  }

  function retreatFromBattle() {
    const b = app.battle;
    const vx = b && b.villain ? b.villain.x : app.player.x;
    if (b && b.entry) {
      b.entry.lockedForRematch = false;
      b.entry.needsFreshQuestion = true;
      b.entry.fiftyFifty = false;
      b.entry.answering = false;
    }
    app.battle = null;
    el.battleOverlay.classList.add('hidden');
    app.activeEntry = null;
    app.player.attachedVine = null;
    app.player.vx = app.player.x > vx ? 5.0 : -5.0;
    app.player.vy = -5.0;
    app.player.onGround = false;
    app.player.hurtCooldown = 55;
    showToast('Ты отступил! Исследуй другие ветки или вернись позже.');
  }

  function spawnHeroDust(x, y, count, color) {
    const p = app.player;
    for (let i = 0; i < count; i++) {
      p.dust.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.3 - Math.random() * 0.9,
        size: Math.random() > 0.5 ? 3 : 2,
        life: 14 + Math.floor(Math.random() * 8),
        maxLife: 22,
        color: color || (app.visualLight > 0.6 ? '#b8d99c' : '#8aa6cc')
      });
    }
    if (p.dust.length > 28) p.dust.splice(0, p.dust.length - 28);
  }

  // ===== ПЛАВНОЕ ЗАМЕДЛЕННОЕ ПЕРЕМЕЩЕНИЕ ПО ВЕТКАМ И ЛИАНАМ =====
  function stepPhysics() {
    const p = app.player;
    if (p.vineCooldown > 0) p.vineCooldown -= 1;
    if (p.hurtCooldown > 0) p.hurtCooldown -= 1;
    if (p.landTimer > 0) p.landTimer -= 1;

    p.dust = p.dust.filter((d) => {
      d.x += d.vx;
      d.y += d.vy;
      d.life -= 1;
      return d.life > 0;
    });

    VINES.forEach((v) => {
      if (p.attachedVine !== v) {
        const idleAngle = Math.sin(app.tick * 0.024 + v.phase) * 0.16;
        v.angVel += (idleAngle - v.angle) * 0.011;
        v.angVel *= 0.94;
        v.angle = Math.max(-0.65, Math.min(0.65, v.angle + v.angVel));
      }
    });

    const left = app.keys.has('ArrowLeft') || app.keys.has('KeyA');
    const right = app.keys.has('ArrowRight') || app.keys.has('KeyD');
    const up = app.keys.has('ArrowUp') || app.keys.has('KeyW');
    const down = app.keys.has('ArrowDown') || app.keys.has('KeyS');
    const jump = app.keys.has('Space') || up;

    if (p.attachedVine) {
      const v = p.attachedVine;
      p.mode = 'vine';

      if (left) { v.angVel -= 0.0011; p.facingLeft = true; }
      if (right) { v.angVel += 0.0011; p.facingLeft = false; }
      v.angVel += -0.0024 * Math.sin(v.angle);
      v.angVel *= 0.972;
      v.angVel = Math.max(-0.026, Math.min(0.026, v.angVel));
      v.angle = Math.max(-0.65, Math.min(0.65, v.angle + v.angVel));

      p.vineClimbing = Boolean(up || down);
      if (up) {
        p.vinePos = Math.max(0.25, p.vinePos - 0.0065);
        p.vineStep += 0.14;
      }
      if (down) {
        p.vinePos = Math.min(0.95, p.vinePos + 0.0065);
        p.vineStep += 0.14;
      }

      p.x = v.anchorX + Math.sin(v.angle) * (v.len * p.vinePos) - p.w / 2;
      p.y = v.anchorY + Math.cos(v.angle) * (v.len * p.vinePos) - 10;

      if (app.keys.has('Space') && !p.jumpPressed) {
        p.jumpPressed = true;
        const swingSpeed = v.angVel * v.len * 0.45;
        p.vx = swingSpeed + (right ? 2.6 : left ? -2.6 : 0);
        p.vy = -7.4;
        p.attachedVine = null;
        p.vineClimbing = false;
        p.vineCooldown = 30;
        spawnHeroDust(p.x + p.w / 2, p.y + p.h / 2, 4);
        playTone(430, 0.09, 'square');
      }
      if (!app.keys.has('Space')) p.jumpPressed = false;
      updateCameraAndVillains();
      return;
    }
    p.vineClimbing = false;

    // Замедленная спокойная скорость бега и прыжка (одинакова во всех локациях)
    if (p.hurtCooldown < 28) {
      if (left) {
        p.vx = Math.max(-2.4, p.vx - 0.34);
        p.facingLeft = true;
      } else if (right) {
        p.vx = Math.min(2.4, p.vx + 0.34);
        p.facingLeft = false;
      } else {
        p.vx *= 0.78;
        if (Math.abs(p.vx) < 0.12) p.vx = 0;
      }
    }

    if (jump && p.onGround && !p.jumpPressed) {
      p.vy = -8.4;
      p.onGround = false;
      p.jumpPressed = true;
      spawnHeroDust(p.x + p.w / 2, p.y + p.h - 2, 4);
      playTone(350, 0.08, 'square');
    }
    if (!jump) p.jumpPressed = false;

    p.vy = Math.min(8.2, p.vy + 0.32);

    const prevBottom = p.y + p.h;
    const wasOnGround = p.onGround;
    p.x += p.vx;
    p.y += p.vy;

    const maxWorldX = isZone2Unlocked() ? WORLD_W - p.w - 10 : 1235 - p.w;
    p.x = Math.max(8, Math.min(maxWorldX, p.x));

    p.onGround = false;
    if (p.vy >= 0) {
      const nextBottom = p.y + p.h;
      PLATFORMS.forEach((pl) => {
        if (pl.kind === 'branch' && down) return;
        const overlapX = p.x + p.w - 8 > pl.x && p.x + 8 < pl.x + pl.w;
        if (overlapX && prevBottom <= pl.y + 8 && nextBottom >= pl.y) {
          p.y = pl.y - p.h;
          p.vy = 0;
          p.onGround = true;
        }
      });
    }
    if (!wasOnGround && p.onGround) {
      p.landTimer = 7;
      spawnHeroDust(p.x + p.w / 2, p.y + p.h - 2, 5);
    }

    // Проверка колючих корней-шипов на 1-м уровне
    if (p.hurtCooldown === 0) {
      for (const sp of ROOT_SPIKES) {
        const hitSpike = p.x + p.w - 8 > sp.x + 4 && p.x + 8 < sp.x + sp.w - 4 && p.y + p.h > sp.y - sp.h + 4 && p.y < sp.y;
        if (hitSpike) {
          app.scrolls = Math.max(0, app.scrolls - 1);
          updateHud();
          playTone(145, 0.18, 'sawtooth');
          if (app.scrolls <= 0) {
            finishRunAndShowBoard();
            return;
          }
          p.vy = -5.6;
          p.vx = p.x + p.w / 2 < sp.x + sp.w / 2 ? -2.8 : 2.8;
          p.onGround = false;
          p.hurtCooldown = 60;
          spawnHeroDust(p.x + p.w / 2, p.y + p.h - 2, 5);
          showToast('Колючие корни! Потерян 1 свиток');
          break;
        }
      }
    }

    if (p.y > WORLD_H + 35) {
      app.scrolls = Math.max(0, app.scrolls - 1);
      updateHud();
      playTone(150, 0.2, 'sawtooth');
      if (app.scrolls <= 0) {
        finishRunAndShowBoard();
        return;
      }
      p.x = p.x > 1250 ? 1310 : 80;
      p.y = GROUND_Y - p.h - 20;
      p.vx = 0;
      p.vy = 0;
      showToast('Упал в овраг! Потерян 1 свиток');
    }

    if (p.vineCooldown === 0 && !p.onGround) {
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      for (const v of VINES) {
        for (let t = 0.25; t <= 0.95; t += 0.12) {
          const vx = v.anchorX + Math.sin(v.angle) * (v.len * t);
          const vy = v.anchorY + Math.cos(v.angle) * (v.len * t);
          if (Math.hypot(cx - vx, cy - vy) < 26) {
            p.attachedVine = v;
            p.vinePos = t;
            p.vx = 0;
            p.vy = 0;
            v.angVel = right ? 0.011 : left ? -0.011 : 0.006;
            playTone(460, 0.06, 'triangle');
            break;
          }
        }
        if (p.attachedVine) break;
      }
    }

    if (!p.onGround) {
      p.mode = 'jump';
    } else if (Math.abs(p.vx) > 0.45) {
      p.mode = 'run';
      const prevStep = Math.floor(p.animPhase);
      p.animPhase += Math.abs(p.vx) * 0.1;
      if (Math.floor(p.animPhase) !== prevStep && Math.floor(p.animPhase) % 2 === 0) {
        spawnHeroDust(p.x + (p.facingLeft ? p.w - 8 : 8), p.y + p.h - 2, 2);
        playTone(115, 0.025, 'triangle', 0.015);
      }
    } else {
      p.mode = 'idle';
      p.animPhase = 0;
    }

    updateCameraAndVillains();
  }

  function updateCameraAndVillains() {
    const p = app.player;
    const viewW = el.forestCanvas.width;
    const targetCam = Math.max(0, Math.min(WORLD_W - viewW, p.x - viewW * 0.42));
    app.camX += (targetCam - app.camX) * 0.1;

    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    if (p.hurtCooldown > 0) return;

    // Финальная встреча с Кирилом Юрьевичем у тёплого домика после победы над всеми 6 злодеями
    if (app.neutralizedIds.size >= app.run.length && !app.exitReached && pcx >= 2350) {
      app.exitReached = true;
      triggerTeacherVictoryDialogue();
      return;
    }

    for (const entry of app.run) {
      const v = entry.villain;
      if (app.neutralizedIds.has(v.id)) continue;
      if (v.zone === 2 && !isZone2Unlocked()) continue;

      const dist = Math.hypot(pcx - (v.x + 24), pcy - (v.y + 20));
      if (dist < 130) {
        app.revealedIds.add(v.id);
      }
      if (dist < 38) {
        wakeVillain(entry);
        break;
      }
    }
  }

  function loop(now) {
    try {
      if (!app.lastFrameTime) app.lastFrameTime = now;
      const elapsed = Math.min(100, Math.max(0, now - app.lastFrameTime));
      app.lastFrameTime = now;

      const STEP_MS = 1000 / 60;
      app.accumulator += elapsed;

      while (app.accumulator >= STEP_MS) {
        app.accumulator -= STEP_MS;
        if (!app.paused) {
          app.tick += 1;
          if (app.toastTimer > 0) {
            app.toastTimer -= 1;
            if (app.toastTimer === 0) el.toastBanner.classList.add('hidden');
          }

          if (app.screen === 'game') {
            const progressPos = Math.min(1, app.player.x / (WORLD_W - 220));
            const progressVillains = app.run.length ? app.neutralizedIds.size / app.run.length : 0;
            const targetLight = Math.min(1, progressPos * 0.65 + progressVillains * 0.35);
            // Медленный плавный переход освещения заднего фона между локациями
            app.visualLight += (targetLight - app.visualLight) * 0.008;

            if (app.battle) {
              stepBattle();
            } else if (!app.activeEntry) {
              stepPhysics();
            }
          }
        }
      }

      if (app.screen === 'game') {
        const ctx = el.forestCanvas.getContext('2d');
        window.PixelArt.drawLayeredForest(ctx, el.forestCanvas.width, el.forestCanvas.height, {
          camX: app.camX,
          lightLevel: app.visualLight,
          player: app.player,
          villains: app.run,
          revealedIds: app.revealedIds,
          neutralizedIds: app.neutralizedIds,
          platforms: PLATFORMS,
          rootSpikes: ROOT_SPIKES,
          vines: VINES,
          hiddenHollows: HIDDEN_HOLLOWS,
          gateUnlocked: isZone2Unlocked(),
          exitUnlocked: app.neutralizedIds.size >= app.run.length,
          remainingVillains: Math.max(0, app.run.length - app.neutralizedIds.size),
          tick: app.tick
        });
      }
    } catch (err) {
      console.error('Loop render error:', err);
    }

    requestAnimationFrame(loop);
  }

  function triggerTeacherVictoryDialogue() {
    app.activeEntry = { isVictory: true };
    app.keys.clear();
    playTone(523.25, 0.12, 'triangle');
    setTimeout(() => playTone(659.25, 0.12, 'triangle'), 110);
    setTimeout(() => playTone(783.99, 0.22, 'triangle'), 220);

    window.PixelArt.renderTeacherPortrait(el.villainPortrait);
    el.quizTopic.textContent = 'Финал • Выход из леса';
    el.quizVillainName.textContent = '* Кирил Юрьевич';
    el.quizHideSpot.textContent = 'Тёплый домик на светлой опушке';
    const msg = app.scrolls === app.maxScrolls
      ? 'Выход найден, и все 6 подопечных побеждены без единой потери свитков! Зачёт и автомат полностью заслужены!'
      : `Выход найден, все 6 подопечных побеждены! Осталось свитков: ${app.scrolls} из ${app.maxScrolls}. Посмотрим твой результат и разбор тем!`;
    startTypewriter(msg);
    el.quizOptions.innerHTML = '';
    el.quizFeedback.classList.remove('hidden');
    el.quizFeedback.innerHTML = `
      <div class="feedback-box">
        🏆 Испытание пройдено! Можно открывать табель семинара и разбор ошибок.
      </div>
      <div class="btn-row">
        <button id="btnVictoryBoard" class="slate-btn" type="button">☰ Открыть табель результатов</button>
      </div>
    `;
    document.getElementById('btnVictoryBoard').addEventListener('click', () => {
      el.quizOverlay.classList.add('hidden');
      app.activeEntry = null;
      finishRunAndShowBoard();
    });
    el.quizOverlay.classList.remove('hidden');
  }

  async function finishRunAndShowBoard() {
    app.activeEntry = { isFinishing: true };
    const entries = await submitRunResult();
    app.activeEntry = null;
    renderLeaderboard(entries, true);
    showScreen('leaderboard');
  }

  async function openLeaderboardOnly() {
    app.lastRecord = null;
    const entries = await fetchLeaderboard();
    renderLeaderboard(entries, false);
    showScreen('leaderboard');
  }

  function renderLeaderboard(entries, showPersonal) {
    if (showPersonal && app.lastRecord) {
      const r = app.lastRecord;
      const starsCount = r.flawless ? 3 : r.neutralizedCount >= Math.ceil(r.totalVillains * 0.7) ? 2 : 1;
      const stars = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);
      el.personalResultBanner.classList.remove('hidden');
      el.personalResultBanner.innerHTML = `
        <div class="score-shield">
          <div class="pixel-heading" style="margin-bottom:4px">${escapeHtml(r.gradeLabel)} • ${escapeHtml(r.rankTitle)}</div>
          <div class="score-stars">${stars}</div>
          <div>Злодеев нейтрализовано: <strong>${r.neutralizedCount} из ${r.totalVillains}</strong> • Свитки: <strong>📜 ${r.heartsLeft}/${r.maxHearts}</strong> • Очки: <strong>${r.score}</strong></div>
        </div>
      `;
    } else {
      el.personalResultBanner.classList.add('hidden');
      el.personalResultBanner.innerHTML = '';
    }

    if (!entries.length) {
      el.leaderboardTableWrap.innerHTML = '<p class="muted-note">Пока никто не прошёл лес. Будь первым!</p>';
      el.mistakesReviewBox.classList.add('hidden');
      el.mistakesReviewBox.innerHTML = '';
      return;
    }

    el.leaderboardTableWrap.innerHTML = `
      <table class="board-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Игрок</th>
            <th>Злодеи</th>
            <th>Свитки</th>
            <th>Оценка</th>
            <th>Очки</th>
          </tr>
        </thead>
        <tbody>
          ${entries.map((row, idx) => {
            const isMe = app.lastRecord && row.id === app.lastRecord.id;
            return `
              <tr class="${isMe ? 'me-row' : ''}">
                <td>${idx + 1}</td>
                <td>
                  ${escapeHtml(row.name)}
                  ${row.flawless ? '<span class="flawless-pill">💎 Все свитки целы</span>' : ''}
                </td>
                <td>${row.neutralizedCount} / ${row.totalVillains}</td>
                <td>📜 ${row.heartsLeft}/${row.maxHearts}</td>
                <td>${escapeHtml(row.gradeLabel)}</td>
                <td><strong>${row.score}</strong></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;

    if (showPersonal) {
      el.mistakesReviewBox.classList.remove('hidden');
      if (!app.mistakeLog.length) {
        el.mistakesReviewBox.innerHTML = `
          <h3>📚 РАЗБОР ОШИБОК ПО УЧЕБНИКУ РАНХиГС</h3>
          <div class="feedback-box" style="margin-top:0">✓ Ошибок нет — все темы Семинара 6 усвоены отлично!</div>
        `;
      } else {
        el.mistakesReviewBox.innerHTML = `
          <h3>📚 РАЗБОР ОШИБОК ПО УЧЕБНИКУ РАНХиГС (повторить)</h3>
          ${app.mistakeLog.map((m) => `
            <div class="mistake-card">
              <div class="mistake-topic">${escapeHtml(m.topic)}</div>
              <div><strong>Вопрос:</strong> ${escapeHtml(m.prompt)}</div>
              <div class="mistake-ok">✓ Правильно: ${escapeHtml(m.correctText)}</div>
              <div class="muted-note">${escapeHtml(m.explanation)}</div>
            </div>
          `).join('')}
        `;
      }
    } else {
      el.mistakesReviewBox.classList.add('hidden');
      el.mistakesReviewBox.innerHTML = '';
    }
  }

  function init() {
    app.content = window.ORG_CONTENT;
    app.hasServer = false;

    const isStaticHost = window.location.hostname.endsWith('.github.io') || window.location.protocol === 'file:';
    if (!isStaticHost) {
      fetchWithTimeout('/api/content', {}, 1200)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.QUESTION_BANK) {
            app.content = data;
            app.hasServer = true;
          }
        })
        .catch(() => { /* static mode */ });
    }

    renderSoundButtonIcon();
    renderGlossary();
    requestAnimationFrame(loop);

    document.getElementById('btnPlaySetup').addEventListener('click', () => showScreen('setup'));
    document.getElementById('btnBackFromSetup').addEventListener('click', () => showScreen('menu'));
    document.getElementById('btnMenuLeaderboard').addEventListener('click', openLeaderboardOnly);
    document.getElementById('btnMenuGlossary').addEventListener('click', () => el.modalGlossary.classList.remove('hidden'));
    document.getElementById('btnMenuIntro').addEventListener('click', () => {
      if (window.IntroCutscene) {
        app.screen = 'cutscene';
        window.IntroCutscene.play({
          onComplete: () => showScreen('menu'),
          isSoundOn: () => app.musicOn
        });
      }
    });
    document.getElementById('btnGlossaryOpen').addEventListener('click', () => el.modalGlossary.classList.remove('hidden'));
    document.getElementById('btnCloseGlossary').addEventListener('click', () => el.modalGlossary.classList.add('hidden'));
    document.getElementById('btnExitToMenu').addEventListener('click', () => showScreen('menu'));
    document.getElementById('btnBoardToMenu').addEventListener('click', () => showScreen('menu'));
    document.getElementById('btnFinishEarly').addEventListener('click', finishRunAndShowBoard);
    document.getElementById('btnPlayAgain').addEventListener('click', startForestRun);

    el.btnPauseToggle.addEventListener('click', () => setPaused(!app.paused));
    document.getElementById('btnResumeFromOverlay').addEventListener('click', () => setPaused(false));

    el.btnSoundToggle.addEventListener('click', () => {
      app.musicOn = !app.musicOn;
      renderSoundButtonIcon();
    });

    // Обработчики 4 кнопок Undertale (FIGHT / ACT / ITEM / MERCY)
    el.btnUtFight.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!app.battle || app.battle.phase !== 'menu') return;
      const b = app.battle;
      b.phase = 'slash';
      b.slashTick = 0;
      b.enemyHp = Math.max(15, b.enemyHp - 45);
      b.menuText = '* Ты наносишь удар аргументом!\n* Ответь на вопрос, чтобы победить!';
      el.battleStatus.textContent = '⚔ Удар по злодею!';
      setUtButtonsEnabled(false);
      playTone(540, 0.12, 'square');
    });

    el.btnUtAct.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!app.battle || app.battle.phase !== 'menu' || app.battle.actUsed) return;
      const b = app.battle;
      b.actUsed = true;
      b.weakened = true;
      b.entry.fiftyFifty = true;
      b.phase = 'dodge';
      b.tick = 0;
      b.waveCount = 0;
      b.patternOffset = (b.patternOffset + 1) % 3;
      b.projectiles = [];
      b.blasters = [];
      b.durationFrames = 210; // Короткая ослабленная контратака после ACT
      el.battleStatus.textContent = 'ACT: Убран 1 неверный вариант (50/50) и атаки слабее на 30%!';
      playTone(620, 0.12, 'triangle');
      setUtButtonsEnabled(false);
    });

    el.btnUtItem.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!app.battle || app.battle.phase !== 'menu' || app.teaCharges <= 0 || app.scrolls >= app.maxScrolls) return;
      app.teaCharges -= 1;
      app.scrolls = Math.min(app.maxScrolls, app.scrolls + 1);
      updateHud();
      app.battle.menuText = `* Выпит чай РАНХиГС!\n* Восстановлен +1 Свиток (${app.scrolls}/${app.maxScrolls})!\n* Выбери FIGHT или ACT для ответа.`;
      el.battleStatus.textContent = `Восстановлен +1 свиток! Всего: ${app.scrolls}/${app.maxScrolls}`;
      playTone(720, 0.14, 'triangle');
      setUtButtonsEnabled(true);
    });

    el.btnUtMercy.addEventListener('click', (e) => {
      e.currentTarget.blur();
      if (!app.battle || app.battle.phase !== 'menu') return;
      playTone(300, 0.1, 'triangle');
      retreatFromBattle();
    });

    const startWithName = () => {
      const name = el.inputPlayerName.value.trim();
      el.setupError.classList.add('hidden');
      if (!name) {
        el.setupError.textContent = 'Введите имя для итогового табеля!';
        el.setupError.classList.remove('hidden');
        return;
      }
      app.player.name = name.slice(0, 24);
      if (window.IntroCutscene) {
        app.screen = 'cutscene';
        window.IntroCutscene.play({
          onComplete: () => startForestRun(),
          isSoundOn: () => app.musicOn
        });
      } else {
        startForestRun();
      }
    };

    document.getElementById('btnStartForest').addEventListener('click', startWithName);
    el.inputPlayerName.addEventListener('keydown', (evt) => {
      if (evt.key === 'Enter') {
        evt.preventDefault();
        startWithName();
      }
    });

    window.addEventListener('keydown', (evt) => {
      if (app.screen !== 'game') return;
      if (evt.code === 'Escape' && !app.activeEntry && !app.battle) {
        setPaused(!app.paused);
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(evt.code)) {
        if (!app.activeEntry || app.battle) evt.preventDefault();
      }
      app.keys.add(evt.code);
    });

    window.addEventListener('keyup', (evt) => {
      app.keys.delete(evt.code);
    });

    document.querySelectorAll('.pad-btn').forEach((btn) => {
      const code = btn.dataset.key;
      const downFn = () => app.keys.add(code);
      const upFn = () => app.keys.delete(code);
      btn.addEventListener('mousedown', downFn);
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); downFn(); }, { passive: false });
      btn.addEventListener('mouseup', upFn);
      btn.addEventListener('mouseleave', upFn);
      btn.addEventListener('touchend', upFn);
    });
  }

  init();
})();
