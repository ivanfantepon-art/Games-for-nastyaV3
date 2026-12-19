/**
 * Клиентская логика игры «ОРГ: Эпицентр Смыслов».
 * Работает в трёх сценариях:
 * 1) Ведущий (проектор/ПК преподавателя)
 * 2) Студент (компьютеры в аудитории)
 * 3) Демо-режим (1 компьютер с ботами-одногруппниками для быстрого теста и показа)
 */

(function () {
  const PHASE_LABELS = {
    lobby: 'Лобби: Комната перед парой',
    act1_q1: 'Акт I (1/3): Слух или мнение?',
    act1_q2: 'Акт I (2/3): Компоненты и Пентабазис',
    act1_q3: 'Акт I (3/3): Вызов ценностям',
    act2_d1_w1: 'Акт II • Кейс 1 • Личное сознание',
    act2_d1_w2: 'Акт II • Кейс 1 • Групповое сознание',
    act2_d1_w3: 'Акт II • Кейс 1 • Массовое сознание',
    act2_d1_reveal: 'Акт II • Кейс 1 • Разбор сдвига',
    act2_d2_w1: 'Акт II • Кейс 2 • Личное сознание',
    act2_d2_w2: 'Акт II • Кейс 2 • Групповое сознание',
    act2_d2_w3: 'Акт II • Кейс 2 • Массовое сознание',
    act2_d2_reveal: 'Акт II • Кейс 2 • Разбор сдвига',
    act3_m1: 'Акт III • Соцмедиа: Вброс 1',
    act3_m2: 'Акт III • Соцмедиа: Пузырь фильтров',
    act3_steal: 'Акт III • Укради идею первым!',
    act3_counter: 'Акт III • Напиши контр-пост',
    act3_vote: 'Акт III • Оценка постов группы',
    final: 'Финал • Свиток для СДО РАНХиГС'
  };

  const PHASE_ORDER = Object.keys(PHASE_LABELS);

  const app = {
    content: null,
    transport: 'server', // 'server' | 'p2p'
    mode: null, // 'student' | 'host' | 'demo'
    roomCode: null,
    hostToken: null,
    studentId: null,
    selectedAvatar: 'scholar',
    selectedPet: 'cat',
    hasCloak: true,
    state: null,
    eventSource: null,
    p2pHost: null,
    p2pClient: null,
    demoEngine: null,
    tick: 0
  };

  // DOM
  const el = {
    topbar: document.getElementById('topbar'),
    topRoomCode: document.getElementById('topRoomCode'),
    topPhaseLabel: document.getElementById('topPhaseLabel'),
    topScoreLabel: document.getElementById('topScoreLabel'),
    goblinToast: document.getElementById('goblinToast'),
    goblinToastCanvas: document.getElementById('goblinToastCanvas'),
    goblinToastText: document.getElementById('goblinToastText'),
    screenMenu: document.getElementById('screenMenu'),
    screenJoin: document.getElementById('screenJoin'),
    screenGame: document.getElementById('screenGame'),
    avatarPicker: document.getElementById('avatarPicker'),
    petPicker: document.getElementById('petPicker'),
    inputHasCloak: document.getElementById('inputHasCloak'),
    inputRoomCode: document.getElementById('inputRoomCode'),
    inputStudentName: document.getElementById('inputStudentName'),
    joinError: document.getElementById('joinError'),
    sceneCanvas: document.getElementById('sceneCanvas'),
    sceneCaption: document.getElementById('sceneCaption'),
    hostControls: document.getElementById('hostControls'),
    hostPlayerCount: document.getElementById('hostPlayerCount'),
    hostAnsweredCount: document.getElementById('hostAnsweredCount'),
    stageBody: document.getElementById('stageBody'),
    modalGlossary: document.getElementById('modalGlossary'),
    glossaryList: document.getElementById('glossaryList')
  };

  function showScreen(name) {
    el.screenMenu.classList.toggle('hidden', name !== 'menu');
    el.screenJoin.classList.toggle('hidden', name !== 'join');
    el.screenGame.classList.toggle('hidden', name !== 'game');
    el.topbar.classList.toggle('hidden', name === 'menu');
  }

  async function api(url, options) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Ошибка запроса');
    return json;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Анимация пиксельной сцены
  function startSceneLoop() {
    function frame() {
      app.tick += 1;
      if (app.state && app.content && !el.screenGame.classList.contains('hidden')) {
        const ctx = el.sceneCanvas.getContext('2d');
        const w = el.sceneCanvas.width;
        const h = el.sceneCanvas.height;
        const phase = app.state.phase;
        if (phase === 'lobby') {
          window.PixelArt.drawCozyRoomScene(ctx, w, h, app.state.leaderboard, app.content.AVATARS, app.tick);
        } else if (phase.startsWith('act1_')) {
          window.PixelArt.drawOutdoorScene(ctx, w, h, 'act1', app.state.leaderboard, app.content.AVATARS, app.tick);
        } else if (phase.startsWith('act2_')) {
          window.PixelArt.drawOutdoorScene(ctx, w, h, 'act2', app.state.leaderboard, app.content.AVATARS, app.tick);
        } else {
          window.PixelArt.drawOutdoorScene(ctx, w, h, 'act3', app.state.leaderboard, app.content.AVATARS, app.tick);
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function renderAvatarPicker() {
    el.avatarPicker.innerHTML = '';
    app.content.AVATARS.forEach((av) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-option' + (av.id === app.selectedAvatar ? ' selected' : '');
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 40;
      window.PixelArt.renderAvatarThumbnail(canvas, av, app.hasCloak);
      const label = document.createElement('span');
      label.textContent = av.name;
      btn.appendChild(canvas);
      btn.appendChild(label);
      btn.addEventListener('click', () => {
        app.selectedAvatar = av.id;
        renderAvatarPicker();
      });
      el.avatarPicker.appendChild(btn);
    });
  }

  function renderPetPicker() {
    el.petPicker.innerHTML = '';
    app.content.PETS.forEach((pet) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-option' + (pet.id === app.selectedPet ? ' selected' : '');
      const canvas = document.createElement('canvas');
      canvas.width = 42;
      canvas.height = 40;
      window.PixelArt.renderPetThumbnail(canvas, pet.id);
      const label = document.createElement('span');
      label.textContent = pet.name;
      const trait = document.createElement('small');
      trait.style.fontWeight = '400';
      trait.textContent = pet.trait;
      btn.appendChild(canvas);
      btn.appendChild(label);
      btn.appendChild(trait);
      btn.addEventListener('click', () => {
        app.selectedPet = pet.id;
        renderPetPicker();
      });
      el.petPicker.appendChild(btn);
    });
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

  function connectSSE() {
    if (app.eventSource) {
      app.eventSource.close();
      app.eventSource = null;
    }
    const qs = new URLSearchParams({ code: app.roomCode });
    if (app.studentId) qs.set('studentId', app.studentId);
    const es = new EventSource(`/api/events?${qs.toString()}`);
    es.onmessage = (evt) => {
      app.state = JSON.parse(evt.data);
      renderGame();
    };
    app.eventSource = es;
  }

  // Лёгкий локальный движок для Демо-режима на 1 ПК (с ботами)
  function createDemoEngine() {
    const bots = [
      { id: 'bot1', name: 'Мария К.', avatarId: 'activist', petId: 'bat', hasCloak: true, groupId: 'trad', score: 0, badges: [], act1Answers: {}, act2Votes: { act2_1: {}, act2_2: {} }, act3Manipulations: {}, act3Steal: null, counterPost: null, likedPostStudentIds: [] },
      { id: 'bot2', name: 'Илья В.', avatarId: 'analyst', petId: 'snake', hasCloak: false, groupId: 'prag', score: 0, badges: [], act1Answers: {}, act2Votes: { act2_1: {}, act2_2: {} }, act3Manipulations: {}, act3Steal: null, counterPost: null, likedPostStudentIds: [] },
      { id: 'bot3', name: 'Дарья С.', avatarId: 'blogger', petId: 'ghost', hasCloak: true, groupId: 'lib', score: 0, badges: [], act1Answers: {}, act2Votes: { act2_1: {}, act2_2: {} }, act3Manipulations: {}, act3Steal: null, counterPost: null, likedPostStudentIds: [] },
      { id: 'bot4', name: 'Никита Л.', avatarId: 'historian', petId: 'cat', hasCloak: false, groupId: 'trad', score: 0, badges: [], act1Answers: {}, act2Votes: { act2_1: {}, act2_2: {} }, act3Manipulations: {}, act3Steal: null, counterPost: null, likedPostStudentIds: [] },
      { id: 'bot5', name: 'Ольга Р.', avatarId: 'coder', petId: 'bat', hasCloak: true, groupId: 'lib', score: 0, badges: [], act1Answers: {}, act2Votes: { act2_1: {}, act2_2: {} }, act3Manipulations: {}, act3Steal: null, counterPost: null, likedPostStudentIds: [] }
    ];
    const me = {
      id: 'demo_me',
      name: 'Вы (Демо-игрок)',
      avatarId: 'scholar',
      petId: app.selectedPet || 'cat',
      hasCloak: app.hasCloak,
      groupId: 'prag',
      score: 0,
      badges: [],
      act1Answers: {},
      act2Votes: { act2_1: { w1: null, w2: null, w3: null }, act2_2: { w1: null, w2: null, w3: null } },
      act3Manipulations: {},
      act3Steal: null,
      counterPost: null,
      likedPostStudentIds: []
    };
    const allPlayers = [me, ...bots];
    let phaseIndex = 0;
    let goblinAlert = null;

    function simulateBotsForPhase(phase) {
      if (phase === 'act1_q1' || phase === 'act1_q2' || phase === 'act1_q3') {
        const idx = Number(phase.slice(-1)) - 1;
        const c = app.content.ACT1_CASES[idx];
        bots.forEach((b, i) => {
          if (!b.act1Answers[c.id]) {
            const pick = i % 3 === 0 ? c.options[0] : c.options.find((o) => o.correct);
            b.act1Answers[c.id] = pick.id;
            if (pick.correct) b.score += 15;
          }
        });
      } else if (/^act2_d([12])_w([123])$/.test(phase)) {
        const m = /^act2_d([12])_w([123])$/.exec(phase);
        const did = `act2_${m[1]}`;
        const w = `w${m[2]}`;
        const dil = app.content.ACT2_DILEMMAS.find((d) => d.id === did);
        bots.forEach((b, i) => {
          if (!b.act2Votes[did][w]) {
            if (w === 'w1') b.act2Votes[did].w1 = ['a', 'b', 'c'][i % 3];
            if (w === 'w2') {
              const grp = dil.groups.find((g) => g.id === b.groupId);
              b.act2Votes[did].w2 = grp ? grp.stance : 'c';
            }
            if (w === 'w3') b.act2Votes[did].w3 = i < 4 ? dil.crowdBiasOption : b.act2Votes[did].w1;
            b.score += 5;
          }
        });
      } else if (phase === 'act3_m1' || phase === 'act3_m2') {
        const mObj = app.content.ACT3_MANIPULATIONS[phase === 'act3_m1' ? 0 : 1];
        bots.forEach((b, i) => {
          if (!b.act3Manipulations[mObj.id]) {
            const opt = i % 4 === 0 ? mObj.options[1] : mObj.options[0];
            b.act3Manipulations[mObj.id] = opt.id;
            if (opt.correct) b.score += 15;
          }
        });
      } else if (phase === 'act3_steal') {
        bots.slice(0, 2).forEach((b) => {
          if (!b.act3Steal) {
            b.act3Steal = { optionId: 'a', correct: true, rank: 1 };
            b.score += 15;
          }
        });
      } else if (phase === 'act3_counter') {
        const samples = [
          { text: 'Личный успех ценен, когда рядом есть надёжные люди. Сильное общество помогает каждому раскрыть свои таланты!', pillarId: 'society', pillarTitle: 'Общество' },
          { text: 'В истории России мы всегда выстояли именно благодаря взаимопомощи и доверию, а не в одиночку.', pillarId: 'country', pillarTitle: 'Страна' }
        ];
        bots.slice(0, 2).forEach((b, idx) => {
          if (!b.counterPost) {
            b.counterPost = { ...samples[idx], likes: 1 };
            b.score += 20;
          }
        });
      }
    }

    function getState() {
      const phase = PHASE_ORDER[phaseIndex];
      simulateBotsForPhase(phase);

      let answered = allPlayers.length;
      const analytics = {};
      if (phase.startsWith('act1_')) {
        const c = app.content.ACT1_CASES[Number(phase.slice(-1)) - 1];
        analytics.counts = { a: 0, b: 0, c: 0 };
        answered = 0;
        allPlayers.forEach((p) => {
          const a = p.act1Answers[c.id];
          if (a) { analytics.counts[a] += 1; answered += 1; }
        });
      } else if (phase.startsWith('act2_')) {
        const did = phase.startsWith('act2_d1') ? 'act2_1' : 'act2_2';
        analytics.dilemmaId = did;
        analytics.waves = { w1: { a: 0, b: 0, c: 0 }, w2: { a: 0, b: 0, c: 0 }, w3: { a: 0, b: 0, c: 0 } };
        analytics.shiftedCount = 0;
        analytics.totalCompleted = 0;
        allPlayers.forEach((p) => {
          const v = p.act2Votes[did];
          ['w1', 'w2', 'w3'].forEach((w) => { if (v[w]) analytics.waves[w][v[w]] += 1; });
          if (v.w1 && v.w3) {
            analytics.totalCompleted += 1;
            if (v.w1 !== v.w3) analytics.shiftedCount += 1;
          }
        });
        const wk = /_w([123])$/.exec(phase);
        answered = wk ? allPlayers.filter((p) => Boolean(p.act2Votes[did][`w${wk[1]}`])).length : allPlayers.length;
      } else if (phase === 'act3_m1' || phase === 'act3_m2') {
        const mObj = app.content.ACT3_MANIPULATIONS[phase === 'act3_m1' ? 0 : 1];
        analytics.counts = { a: 0, b: 0, c: 0 };
        answered = 0;
        allPlayers.forEach((p) => {
          const a = p.act3Manipulations[mObj.id];
          if (a) { analytics.counts[a] += 1; answered += 1; }
        });
      } else if (phase === 'act3_steal') {
        answered = allPlayers.filter((p) => Boolean(p.act3Steal)).length;
      } else if (phase === 'act3_counter') {
        answered = allPlayers.filter((p) => Boolean(p.counterPost)).length;
      }
      analytics.answered = answered;
      analytics.total = allPlayers.length;

      const d1 = me.act2Votes.act2_1;
      const d2 = me.act2Votes.act2_2;
      const lbl = (did, oid) => {
        if (!oid) return 'нет ответа';
        const d = app.content.ACT2_DILEMMAS.find((x) => x.id === did);
        return (d.options.find((o) => o.id === oid) || {}).label || oid;
      };

      return {
        code: 'DEMO',
        hostName: 'Демо-ведущий',
        phase,
        phaseIndex,
        totalPhases: PHASE_ORDER.length,
        goblinAlert,
        studentCount: allPlayers.length,
        leaderboard: [...allPlayers].sort((a, b) => b.score - a.score),
        analytics,
        counterPosts: allPlayers.filter((p) => p.counterPost).map((p) => ({
          studentId: p.id,
          authorName: p.name,
          avatarId: p.avatarId,
          text: p.counterPost.text,
          pillarTitle: p.counterPost.pillarTitle,
          likes: p.counterPost.likes
        })),
        self: {
          ...me,
          lmsReport: phase === 'final' ? [
            `ОРГ — Семинар 6. Ценностные вызовы современной политики`,
            `Студент: ${me.name} | Баллы: ${me.score}`,
            `Тема 2 (Сдвиг сознания в дилемме 1): [${lbl('act2_1', d1.w1)}] -> [${lbl('act2_1', d1.w2)}] -> [${lbl('act2_1', d1.w3)}]`,
            `Тема 2 (Сдвиг сознания в дилемме 2): [${lbl('act2_2', d2.w1)}] -> [${lbl('act2_2', d2.w2)}] -> [${lbl('act2_2', d2.w3)}]`,
            me.counterPost ? `Тема 3 (Контр-пост, опора «${me.counterPost.pillarTitle}»): «${me.counterPost.text}»` : ''
          ].filter(Boolean).join('\n') : null
        }
      };
    }

    return {
      getState,
      setPhase(dir) {
        if (dir === 'next') phaseIndex = Math.min(PHASE_ORDER.length - 1, phaseIndex + 1);
        if (dir === 'prev') phaseIndex = Math.max(0, phaseIndex - 1);
        goblinAlert = null;
        return getState();
      },
      triggerGoblin() {
        goblinAlert = { id: Date.now(), text: 'Гоблин Инфошума: «Все уже проголосовали иначе! Не отставай от толпы!»' };
        return getState();
      },
      act(payload) {
        const phase = PHASE_ORDER[phaseIndex];
        if (payload.type === 'act1_answer') {
          const c = app.content.ACT1_CASES[Number(phase.slice(-1)) - 1];
          if (!me.act1Answers[c.id]) {
            me.act1Answers[c.id] = payload.optionId;
            if (c.options.find((o) => o.id === payload.optionId).correct) me.score += 15;
          }
        } else if (payload.type === 'act2_vote') {
          const m = /^act2_d([12])_w([123])$/.exec(phase);
          const did = `act2_${m[1]}`;
          const wk = `w${m[2]}`;
          if (!me.act2Votes[did][wk]) me.score += 5;
          me.act2Votes[did][wk] = payload.optionId;
          if (wk === 'w3' && me.act2Votes[did].w1 === payload.optionId && !me.badges.includes('Иммунитет к толпе')) {
            me.badges.push('Иммунитет к толпе');
          }
        } else if (payload.type === 'act3_manipulation') {
          const mObj = app.content.ACT3_MANIPULATIONS[phase === 'act3_m1' ? 0 : 1];
          if (!me.act3Manipulations[mObj.id]) {
            me.act3Manipulations[mObj.id] = payload.optionId;
            if (mObj.options.find((o) => o.id === payload.optionId).correct) {
              me.score += 15;
              if (!me.badges.includes('Детектор фейков')) me.badges.push('Детектор фейков');
            }
          }
        } else if (payload.type === 'act3_steal') {
          if (!me.act3Steal) {
            const opt = app.content.ACT3_STEAL_IDEA.options.find((o) => o.id === payload.optionId);
            me.act3Steal = { optionId: opt.id, correct: opt.correct, rank: 3 };
            if (opt.correct) me.score += 20;
          }
        } else if (payload.type === 'act3_counter') {
          const pillar = app.content.PENTABASIS.find((p) => p.id === payload.pillarId);
          if (!me.counterPost) me.score += 20;
          me.counterPost = { text: payload.text.trim(), pillarId: pillar.id, pillarTitle: pillar.title, likes: 0 };
        } else if (payload.type === 'act3_like') {
          if (!me.likedPostStudentIds.includes(payload.targetStudentId)) {
            me.likedPostStudentIds.push(payload.targetStudentId);
            const target = allPlayers.find((p) => p.id === payload.targetStudentId);
            if (target && target.counterPost) {
              target.counterPost.likes += 1;
              target.score += 10;
            }
          }
        }
        return getState();
      }
    };
  }

  async function sendStudentAction(payload) {
    if (app.mode === 'demo') {
      app.state = app.demoEngine.act(payload);
      renderGame();
      return;
    }
    if (app.transport === 'p2p' && app.p2pClient) {
      app.p2pClient.sendAction(payload);
      return;
    }
    app.state = await api('/api/student/action', {
      method: 'POST',
      body: JSON.stringify({ code: app.roomCode, studentId: app.studentId, payload })
    });
    renderGame();
  }

  async function sendHostPhase(directionOrPhase) {
    if (app.mode === 'demo') {
      app.state = app.demoEngine.setPhase(directionOrPhase);
      renderGame();
      return;
    }
    if (app.transport === 'p2p' && app.p2pHost) {
      app.p2pHost.setPhase(directionOrPhase);
      return;
    }
    app.state = await api('/api/host/phase', {
      method: 'POST',
      body: JSON.stringify({ code: app.roomCode, hostToken: app.hostToken, directionOrPhase })
    });
    renderGame();
  }

  async function sendHostGoblin() {
    if (app.mode === 'demo') {
      app.state = app.demoEngine.triggerGoblin();
      renderGame();
      return;
    }
    if (app.transport === 'p2p' && app.p2pHost) {
      app.p2pHost.triggerGoblin();
      return;
    }
    await api('/api/host/goblin', {
      method: 'POST',
      body: JSON.stringify({ code: app.roomCode, hostToken: app.hostToken })
    });
  }

  // Рендеринг текущего экрана игры
  function renderGame() {
    const s = app.state;
    if (!s) return;

    el.topRoomCode.textContent = `КОМНАТА: ${s.code}`;
    el.topPhaseLabel.textContent = PHASE_LABELS[s.phase] || s.phase;
    el.topScoreLabel.textContent = s.self ? `Ваши очки: ${s.self.score}` : `Игроков: ${s.studentCount}`;

    const isHostOrDemo = app.mode === 'host' || app.mode === 'demo';
    el.hostControls.classList.toggle('hidden', !isHostOrDemo);
    if (isHostOrDemo) {
      el.hostPlayerCount.textContent = s.studentCount;
      el.hostAnsweredCount.textContent = `${s.analytics.answered || 0} / ${s.analytics.total || 0}`;
      document.getElementById('btnHostPrev').disabled = s.phaseIndex === 0;
      document.getElementById('btnHostNext').disabled = s.phaseIndex >= s.totalPhases - 1;
    }

    if (s.goblinAlert) {
      el.goblinToast.classList.remove('hidden');
      window.PixelArt.renderGoblinIcon(el.goblinToastCanvas);
      el.goblinToastText.textContent = s.goblinAlert.text;
    } else {
      el.goblinToast.classList.add('hidden');
    }

    el.sceneCaption.textContent = getSceneCaption(s.phase);
    renderStageBody(s);
  }

  function getSceneCaption(phase) {
    if (phase === 'lobby') return 'Комната перед парой • На полке лежит учебник «Основы российской государственности» (ИД «Дело»).';
    if (phase.startsWith('act1_')) return 'Акт I • Тема 1: Социально-философские проблемы фактора общественного мнения.';
    if (phase.startsWith('act2_')) return 'Акт II • Тема 2: Индивидуальное, групповое и массовое сознание на «Тропе смыслов».';
    if (phase.startsWith('act3_')) return 'Акт III • Тема 3: Влияние социальных медиа и защита Пентабазиса от Гоблинов.';
    return 'Семинар 6 завершён • Сформирован отчёт для СДО РАНХиГС.';
  }

  function renderBars(options, counts, total, highlightId) {
    const safeTotal = Math.max(1, total);
    return options.map((opt) => {
      const val = counts[opt.id] || 0;
      const pct = Math.round((val / safeTotal) * 100);
      const cls = opt.id === highlightId ? 'bar-fill gold' : opt.correct ? 'bar-fill green' : 'bar-fill';
      return `
        <div class="bar-row">
          <div class="bar-label"><span>${escapeHtml(opt.label || opt.text)}</span><strong>${val} (${pct}%)</strong></div>
          <div class="bar-track"><div class="${cls}" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');
  }

  function renderStageBody(s) {
    const phase = s.phase;

    if (phase === 'lobby') {
      const groupNames = { trad: 'Государство и порядок', lib: 'Автономия личности', prag: 'Баланс Пентабазиса' };
      el.stageBody.innerHTML = `
        <h2 class="pixel-heading">ОЖИДАНИЕ НАЧАЛА СЕМИНАРА</h2>
        <p>Код комнаты для подключения на компьютерах: <strong style="font-size:1.3rem">${escapeHtml(s.code)}</strong></p>
        ${s.self ? `<p>Ваш герой: <strong>${escapeHtml(s.self.name)}</strong> • Фракция для Акта II: <strong>${groupNames[s.self.groupId]}</strong></p>` : '<p>Вы в режиме экрана преподавателя. Когда все студенты подключатся, нажмите «Следующий этап →».</p>'}
        <div class="players-grid">
          ${s.leaderboard.map((p) => `<div class="player-pill"><span>●</span><span>${escapeHtml(p.name)}</span></div>`).join('') || '<span class="muted-note">Пока никто не подключился...</span>'}
        </div>
      `;
      return;
    }

    // АКТ I
    if (phase.startsWith('act1_')) {
      const c = app.content.ACT1_CASES[Number(phase.slice(-1)) - 1];
      const myAns = s.self ? s.self.act1Answers[c.id] : null;
      const chosenOpt = c.options.find((o) => o.id === myAns);

      el.stageBody.innerHTML = `
        <h2 class="pixel-heading">${escapeHtml(c.speaker)} (${escapeHtml(c.speakerRole)})</h2>
        <div class="case-quote">«${escapeHtml(c.quote)}»</div>
        <div class="context-note"><strong>Контекст:</strong> ${escapeHtml(c.context)}</div>
        <strong>${escapeHtml(c.question)}</strong>
        ${s.self ? `
          <div class="options-stack" id="act1Options">
            ${c.options.map((o) => {
              let cls = 'option-btn';
              if (myAns) {
                if (o.correct) cls += ' chosen';
                else if (o.id === myAns) cls += ' wrong';
              }
              return `<button class="${cls}" data-opt="${o.id}" ${myAns ? 'disabled' : ''}>${escapeHtml(o.text)}</button>`;
            }).join('')}
          </div>
          ${chosenOpt ? `<div class="feedback-box ${chosenOpt.correct ? '' : 'bad'}">${escapeHtml(chosenOpt.feedback)}<br><small>👾 ${escapeHtml(c.goblinQuip)}</small></div>` : ''}
        ` : ''}
        ${app.mode !== 'student' ? `<div class="chart-card" style="margin-top:16px"><strong>Ответы аудитории (${s.analytics.answered}/${s.analytics.total}):</strong>${renderBars(c.options, s.analytics.counts, s.analytics.answered)}</div>` : ''}
      `;
      if (s.self && !myAns) {
        el.stageBody.querySelectorAll('[data-opt]').forEach((btn) => {
          btn.addEventListener('click', () => sendStudentAction({ type: 'act1_answer', optionId: btn.dataset.opt }));
        });
      }
      return;
    }

    // АКТ II (Волны голосования + Разбор)
    if (phase.startsWith('act2_')) {
      const isD1 = phase.startsWith('act2_d1');
      const dilemma = app.content.ACT2_DILEMMAS[isD1 ? 0 : 1];
      const waveMatch = /_w([123])$/.exec(phase);

      if (waveMatch) {
        const wNum = Number(waveMatch[1]);
        const wKey = `w${wNum}`;
        const myVote = s.self ? s.self.act2Votes[dilemma.id][wKey] : null;
        const myGroup = s.self ? dilemma.groups.find((g) => g.id === s.self.groupId) : null;

        let waveBanner = '';
        if (wNum === 1) waveBanner = 'Шаг 1 (Индивидуальное сознание): голосуйте лично, опираясь только на свои убеждения. Никто не видит ваш выбор.';
        if (wNum === 2) waveBanner = myGroup
          ? `Шаг 2 (Групповое сознание): вы в группе «${myGroup.name}». Манифест группы: «${myGroup.manifesto}»`
          : 'Шаг 2 (Групповое сознание): студенты сверяются со своей малой группой.';
        if (wNum === 3) waveBanner = `Шаг 3 (Массовое сознание): ${dilemma.crowdBanner}`;

        el.stageBody.innerHTML = `
          <h2 class="pixel-heading">${escapeHtml(dilemma.title)}</h2>
          <p>${escapeHtml(dilemma.prompt)}</p>
          <div class="${wNum === 3 ? 'crowd-banner' : 'case-quote'}">${escapeHtml(waveBanner)}</div>
          ${s.self ? `
            <div class="options-stack">
              ${dilemma.options.map((o) => {
                let cls = 'option-btn';
                if (myVote === o.id) cls += ' chosen';
                if (wNum === 3) {
                  cls += o.id === dilemma.crowdBiasOption ? ' crowd-pushed' : ' spiral-shrink';
                }
                const groupBadge = (wNum === 2 && myGroup && myGroup.stance === o.id) ? ' ★ [Выбор вашей группы]' : '';
                return `<button class="${cls}" data-vote="${o.id}">${escapeHtml(o.label + groupBadge)}</button>`;
              }).join('')}
            </div>
            ${myVote ? '<div class="feedback-box">Ваш голос зафиксирован! Ожидайте следующего этапа.</div>' : ''}
          ` : `<div class="muted-note">Проголосовало: ${s.analytics.answered} из ${s.analytics.total}</div>`}
        `;
        if (s.self) {
          el.stageBody.querySelectorAll('[data-vote]').forEach((btn) => {
            btn.addEventListener('click', () => sendStudentAction({ type: 'act2_vote', optionId: btn.dataset.vote }));
          });
        }
      } else {
        // Reveal сдвига мнений
        const a = s.analytics;
        el.stageBody.innerHTML = `
          <h2 class="pixel-heading">РАЗБОР СДВИГА СОЗНАНИЯ: ${escapeHtml(dilemma.title)}</h2>
          <p>Изменили свой первоначальный выбор под давлением группы и массы: <strong>${a.shiftedCount} из ${a.totalCompleted} чел.</strong></p>
          <div class="chart-grid">
            <div class="chart-card"><strong>1. Личное («Я»)</strong>${renderBars(dilemma.options, a.waves.w1, a.total)}</div>
            <div class="chart-card"><strong>2. Группа («Мы»)</strong>${renderBars(dilemma.options, a.waves.w2, a.total)}</div>
            <div class="chart-card"><strong>3. Масса («Толпа»)</strong>${renderBars(dilemma.options, a.waves.w3, a.total, dilemma.crowdBiasOption)}</div>
          </div>
          <div class="feedback-box" style="margin-top:14px">Вопрос для обсуждения вслух: почему сдвинулась диаграмма между шагом 1 и шагом 3? Где сработала «спираль молчания»?</div>
        `;
      }
      return;
    }

    // АКТ III — Манипуляции
    if (phase === 'act3_m1' || phase === 'act3_m2') {
      const mObj = app.content.ACT3_MANIPULATIONS[phase === 'act3_m1' ? 0 : 1];
      const myAns = s.self ? s.self.act3Manipulations[mObj.id] : null;
      const chosenOpt = mObj.options.find((o) => o.id === myAns);

      el.stageBody.innerHTML = `
        <h2 class="pixel-heading">АТАКА ИЗ ЛЕНТЫ СОЦСЕТЕЙ</h2>
        <div class="social-post-box">
          <div class="social-author">${escapeHtml(mObj.postAuthor)}</div>
          <div>${escapeHtml(mObj.postText)}</div>
        </div>
        <strong>${escapeHtml(mObj.question)}</strong>
        ${s.self ? `
          <div class="options-stack">
            ${mObj.options.map((o) => {
              let cls = 'option-btn';
              if (myAns) {
                if (o.correct) cls += ' chosen';
                else if (o.id === myAns) cls += ' wrong';
              }
              return `<button class="${cls}" data-mopt="${o.id}" ${myAns ? 'disabled' : ''}>${escapeHtml(o.text)}</button>`;
            }).join('')}
          </div>
          ${chosenOpt ? `<div class="feedback-box ${chosenOpt.correct ? '' : 'bad'}">${escapeHtml(chosenOpt.feedback)}</div>` : ''}
        ` : ''}
        ${app.mode !== 'student' ? `<div class="chart-card" style="margin-top:16px"><strong>Ответы аудитории (${s.analytics.answered}/${s.analytics.total}):</strong>${renderBars(mObj.options, s.analytics.counts, s.analytics.answered)}</div>` : ''}
      `;
      if (s.self && !myAns) {
        el.stageBody.querySelectorAll('[data-mopt]').forEach((btn) => {
          btn.addEventListener('click', () => sendStudentAction({ type: 'act3_manipulation', optionId: btn.dataset.mopt }));
        });
      }
      return;
    }

    // АКТ III — Укради идею первым
    if (phase === 'act3_steal') {
      const st = app.content.ACT3_STEAL_IDEA;
      const mySteal = s.self ? s.self.act3Steal : null;
      el.stageBody.innerHTML = `
        <div class="steal-banner">${escapeHtml(st.bannerTitle)}</div>
        <div class="case-quote">${escapeHtml(st.thesis)}</div>
        <p><strong>${escapeHtml(st.question)}</strong></p>
        ${s.self ? `
          <div class="options-stack">
            ${st.options.map((o) => {
              let cls = 'option-btn';
              if (mySteal) {
                if (o.correct) cls += ' chosen';
                else if (o.id === mySteal.optionId) cls += ' wrong';
              }
              return `<button class="${cls}" data-sopt="${o.id}" ${mySteal ? 'disabled' : ''}>${escapeHtml(o.text)}</button>`;
            }).join('')}
          </div>
          ${mySteal ? `<div class="feedback-box ${mySteal.correct ? '' : 'bad'}">${mySteal.correct ? `Отлично! Вы успели #${mySteal.rank} и ударили по Алгоритму!` : 'Промах — Гоблин перехватил инициативу.'}</div>` : ''}
        ` : `<div class="muted-note">Успели ответить: ${s.analytics.answered} из ${s.analytics.total}</div>`}
      `;
      if (s.self && !mySteal) {
        el.stageBody.querySelectorAll('[data-sopt]').forEach((btn) => {
          btn.addEventListener('click', () => sendStudentAction({ type: 'act3_steal', optionId: btn.dataset.sopt }));
        });
      }
      return;
    }

    // АКТ III — Написание контр-поста
    if (phase === 'act3_counter') {
      const cp = app.content.ACT3_COUNTER_PROMPT;
      const existing = s.self ? s.self.counterPost : null;
      el.stageBody.innerHTML = `
        <h2 class="pixel-heading">СОЗДАЙТЕ ЦЕННОСТНЫЙ КОНТР-ПОСТ</h2>
        <div class="social-post-box">${escapeHtml(cp.situation)}</div>
        <p>${escapeHtml(cp.task)}</p>
        ${s.self ? `
          <div class="form-group">
            <label for="selectPillar">1. Опора Пентабазиса и её ценностная доминанта (по учебнику РАНХиГС)</label>
            <select id="selectPillar">
              ${app.content.PENTABASIS.map((p) => `<option value="${p.id}" ${existing && existing.pillarId === p.id ? 'selected' : ''}>${escapeHtml(p.title)} (${escapeHtml(p.dominanta)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="inputCounterText">2. Ваш пост (от 10 до 240 символов)</label>
            <textarea id="inputCounterText" rows="3" maxlength="240" placeholder="Напишите спокойный, аргументированный ответ...">${existing ? escapeHtml(existing.text) : ''}</textarea>
          </div>
          <div id="counterError" class="error-box hidden"></div>
          <button id="btnSendCounter" class="pixel-btn primary" type="button">${existing ? 'Обновить пост' : 'Опубликовать контр-пост'}</button>
          ${existing ? '<div class="feedback-box">Ваш пост отправлен на общую доску класса!</div>' : ''}
        ` : `<div class="muted-note">Опубликовано постов: ${s.counterPosts.length} из ${s.studentCount}</div>`}
      `;
      if (s.self) {
        document.getElementById('btnSendCounter').addEventListener('click', async () => {
          const errBox = document.getElementById('counterError');
          errBox.classList.add('hidden');
          try {
            await sendStudentAction({
              type: 'act3_counter',
              pillarId: document.getElementById('selectPillar').value,
              text: document.getElementById('inputCounterText').value
            });
          } catch (e) {
            errBox.textContent = e.message;
            errBox.classList.remove('hidden');
          }
        });
      }
      return;
    }

    // АКТ III — Голосование за посты
    if (phase === 'act3_vote') {
      const liked = s.self ? s.self.likedPostStudentIds : [];
      el.stageBody.innerHTML = `
        <h2 class="pixel-heading">ДОСКА КОНТР-ПОСТОВ ГРУППЫ</h2>
        <p>${s.self ? `Поддержите до 2 лучших ответов одногруппников (осталось голосов: ${2 - liked.length}).` : 'Посты студентов в реальном времени:'}</p>
        <div class="posts-gallery">
          ${s.counterPosts.map((post) => {
            const isMine = s.self && post.studentId === s.self.id;
            const isLiked = liked.includes(post.studentId);
            return `
              <div class="post-card">
                <div>
                  <span class="pillar-tag">${escapeHtml(post.pillarTitle)}</span>
                  <p style="margin:8px 0">${escapeHtml(post.text)}</p>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <small>${escapeHtml(post.authorName)} • ★ ${post.likes}</small>
                  ${s.self && !isMine ? `<button class="mini-btn" data-like="${post.studentId}" ${isLiked || liked.length >= 2 ? 'disabled' : ''}>${isLiked ? '✓ Поддержано' : '👍 Убедительно'}</button>` : ''}
                </div>
              </div>
            `;
          }).join('') || '<span class="muted-note">Пока нет опубликованных постов.</span>'}
        </div>
      `;
      if (s.self) {
        el.stageBody.querySelectorAll('[data-like]').forEach((btn) => {
          btn.addEventListener('click', () => sendStudentAction({ type: 'act3_like', targetStudentId: btn.dataset.like }));
        });
      }
      return;
    }

    // ФИНАЛ + Свиток СДО
    const myScore = s.self ? s.self.score : 0;
    const starsCount = myScore >= 85 ? 3 : myScore >= 45 ? 2 : 1;
    const starsHtml = '★'.repeat(starsCount) + '☆'.repeat(3 - starsCount);
    el.stageBody.innerHTML = `
      <div class="score-shield">
        <div class="pixel-heading" style="margin-bottom:4px">ИТОГИ СЕМИНАРА №6 • SCORE</div>
        <div class="score-stars">${starsHtml}</div>
        ${s.self ? `<div style="font-size:1.3rem;font-weight:700">${myScore} очков</div>` : ''}
      </div>
      <div class="players-grid" style="margin-bottom:16px">
        ${s.leaderboard.slice(0, 8).map((p, idx) => `
          <div class="player-pill">
            <span>#${idx + 1}</span>
            <span>${escapeHtml(p.name)}</span>
            <strong>${p.score}</strong>
          </div>
        `).join('')}
      </div>
      ${s.self ? `
        <p><strong>Ваши знаки отличия:</strong> ${s.self.badges.length ? s.self.badges.map(escapeHtml).join(', ') : 'Участник дискуссии'}</p>
        <p>Скопируйте этот готовый свиток и вставьте его в задание «Семинар 6» в СДО (<code>edu.alt.ranepa.ru</code>):</p>
        <textarea id="lmsReportBox" class="lms-textarea">${escapeHtml(s.self.lmsReport || '')}</textarea>
        <div class="btn-row">
          <button id="btnCopyLms" class="pixel-btn primary" type="button">📋 Скопировать ответ для СДО</button>
        </div>
        <div id="copyOk" class="feedback-box hidden">Текст скопирован! Можно вставлять в «Добавить ответ на задание».</div>
      ` : '<p>Каждый студент получил на своём компьютере готовый «Свиток рефлексии» для загрузки в СДО РАНХиГС.</p>'}
    `;
    if (s.self) {
      document.getElementById('btnCopyLms').addEventListener('click', async () => {
        const box = document.getElementById('lmsReportBox');
        box.select();
        try {
          await navigator.clipboard.writeText(box.value);
        } catch {
          document.execCommand('copy');
        }
        document.getElementById('copyOk').classList.remove('hidden');
      });
    }
  }

  // Инициализация событий
  async function init() {
    try {
      app.content = await api('/api/content');
      app.transport = 'server';
    } catch {
      app.content = window.ORG_CONTENT;
      app.transport = 'p2p';
    }
    renderAvatarPicker();
    renderPetPicker();
    renderGlossary();
    startSceneLoop();

    el.inputHasCloak.addEventListener('change', () => {
      app.hasCloak = el.inputHasCloak.checked;
      renderAvatarPicker();
    });

    document.getElementById('btnOpenStudentJoin').addEventListener('click', () => showScreen('join'));
    document.getElementById('btnBackFromJoin').addEventListener('click', () => showScreen('menu'));
    document.getElementById('btnMenuGlossary').addEventListener('click', () => el.modalGlossary.classList.remove('hidden'));
    document.getElementById('btnGlossaryOpen').addEventListener('click', () => el.modalGlossary.classList.remove('hidden'));
    document.getElementById('btnCloseGlossary').addEventListener('click', () => el.modalGlossary.classList.add('hidden'));

    document.getElementById('btnExitToMenu').addEventListener('click', () => {
      if (app.eventSource) app.eventSource.close();
      if (app.p2pHost) { app.p2pHost.close(); app.p2pHost = null; }
      if (app.p2pClient) { app.p2pClient.close(); app.p2pClient = null; }
      app.mode = null;
      app.state = null;
      showScreen('menu');
    });

    document.getElementById('btnOpenHostCreate').addEventListener('click', async () => {
      try {
        if (app.transport === 'p2p') {
          const host = window.ORG_P2P.createBrowserRoomHost((st) => {
            app.state = st;
            renderGame();
          });
          app.p2pHost = host;
          app.mode = 'host';
          app.studentId = null;
          const ready = await host.readyPromise;
          app.roomCode = ready.code;
          app.state = ready.state;
          showScreen('game');
          renderGame();
          return;
        }
        const created = await api('/api/room/create', {
          method: 'POST',
          body: JSON.stringify({ hostName: 'Преподаватель' })
        });
        app.mode = 'host';
        app.roomCode = created.code;
        app.hostToken = created.hostToken;
        app.studentId = null;
        app.state = created.state;
        showScreen('game');
        connectSSE();
        renderGame();
      } catch (err) {
        alert(err.message || 'Не удалось создать комнату');
      }
    });

    document.getElementById('btnSubmitJoin').addEventListener('click', async () => {
      el.joinError.classList.add('hidden');
      try {
        if (app.transport === 'p2p') {
          const clientConn = await window.ORG_P2P.joinBrowserRoomP2P(
            el.inputRoomCode.value,
            {
              name: el.inputStudentName.value,
              avatarId: app.selectedAvatar,
              petId: app.selectedPet,
              hasCloak: app.hasCloak
            },
            (st) => {
              app.state = st;
              renderGame();
            }
          );
          app.p2pClient = clientConn;
          app.mode = 'student';
          app.roomCode = clientConn.roomCode;
          app.studentId = clientConn.studentId;
          app.hostToken = null;
          app.state = clientConn.state;
          showScreen('game');
          renderGame();
          return;
        }
        const joined = await api('/api/room/join', {
          method: 'POST',
          body: JSON.stringify({
            code: el.inputRoomCode.value,
            name: el.inputStudentName.value,
            avatarId: app.selectedAvatar,
            petId: app.selectedPet,
            hasCloak: app.hasCloak
          })
        });
        app.mode = 'student';
        app.roomCode = joined.roomCode;
        app.studentId = joined.studentId;
        app.hostToken = null;
        app.state = joined.state;
        showScreen('game');
        connectSSE();
        renderGame();
      } catch (err) {
        el.joinError.textContent = err.message;
        el.joinError.classList.remove('hidden');
      }
    });

    document.getElementById('btnStartDemo').addEventListener('click', () => {
      app.mode = 'demo';
      app.demoEngine = createDemoEngine();
      app.state = app.demoEngine.getState();
      showScreen('game');
      renderGame();
    });

    document.getElementById('btnHostPrev').addEventListener('click', () => sendHostPhase('prev'));
    document.getElementById('btnHostNext').addEventListener('click', () => sendHostPhase('next'));
    document.getElementById('btnHostGoblin').addEventListener('click', () => sendHostGoblin());
  }

  init();
})();
