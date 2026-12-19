/**
 * Браузерный P2P-хост комнат поверх WebRTC (PeerJS).
 * Используется автоматически, когда игра открыта на статическом хостинге (GitHub Pages),
 * где нет собственного Node.js сервера.
 */
(function () {
  const PHASE_ORDER = [
    'lobby',
    'act1_q1',
    'act1_q2',
    'act1_q3',
    'act2_d1_w1',
    'act2_d1_w2',
    'act2_d1_w3',
    'act2_d1_reveal',
    'act2_d2_w1',
    'act2_d2_w2',
    'act2_d2_w3',
    'act2_d2_reveal',
    'act3_m1',
    'act3_m2',
    'act3_steal',
    'act3_counter',
    'act3_vote',
    'final'
  ];

  function genCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function createBrowserRoomHost(onStateUpdate) {
    const data = window.ORG_CONTENT;
    const code = genCode();
    const students = new Map();
    const connections = new Map(); // studentId -> DataConnection
    let phaseIndex = 0;
    let goblinAlert = null;

    function grantBadge(st, badge) {
      if (!st.badges.includes(badge)) st.badges.push(badge);
    }

    function findAct1(phase) {
      if (phase === 'act1_q1') return data.ACT1_CASES[0];
      if (phase === 'act1_q2') return data.ACT1_CASES[1];
      if (phase === 'act1_q3') return data.ACT1_CASES[2];
      return null;
    }

    function buildAnalytics(phase) {
      const arr = Array.from(students.values());
      if (phase.startsWith('act1_')) {
        const c = findAct1(phase);
        const counts = {};
        c.options.forEach((o) => { counts[o.id] = 0; });
        let answered = 0;
        arr.forEach((s) => {
          const ans = s.act1Answers[c.id];
          if (ans && counts[ans] !== undefined) { counts[ans] += 1; answered += 1; }
        });
        return { answered, total: arr.length, counts };
      }
      if (phase.startsWith('act2_')) {
        const did = phase.startsWith('act2_d1') ? 'act2_1' : 'act2_2';
        const dil = data.ACT2_DILEMMAS.find((d) => d.id === did);
        const waves = { w1: {}, w2: {}, w3: {} };
        ['w1', 'w2', 'w3'].forEach((w) => dil.options.forEach((o) => { waves[w][o.id] = 0; }));
        let shiftedCount = 0;
        let totalCompleted = 0;
        arr.forEach((s) => {
          const v = s.act2Votes[did];
          ['w1', 'w2', 'w3'].forEach((w) => { if (v[w]) waves[w][v[w]] += 1; });
          if (v.w1 && v.w3) {
            totalCompleted += 1;
            if (v.w1 !== v.w3) shiftedCount += 1;
          }
        });
        const m = /_w([123])$/.exec(phase);
        const wk = m ? `w${m[1]}` : 'w3';
        const answered = arr.filter((s) => Boolean(s.act2Votes[did][wk])).length;
        return { dilemmaId: did, waves, shiftedCount, totalCompleted, answered, total: arr.length };
      }
      if (phase === 'act3_m1' || phase === 'act3_m2') {
        const mObj = data.ACT3_MANIPULATIONS[phase === 'act3_m1' ? 0 : 1];
        const counts = {};
        mObj.options.forEach((o) => { counts[o.id] = 0; });
        let answered = 0;
        arr.forEach((s) => {
          const ans = s.act3Manipulations[mObj.id];
          if (ans && counts[ans] !== undefined) { counts[ans] += 1; answered += 1; }
        });
        return { answered, total: arr.length, counts };
      }
      if (phase === 'act3_steal') {
        return { answered: arr.filter((s) => Boolean(s.act3Steal)).length, total: arr.length };
      }
      if (phase === 'act3_counter') {
        return { answered: arr.filter((s) => Boolean(s.counterPost)).length, total: arr.length };
      }
      return { answered: arr.length, total: arr.length };
    }

    function buildLmsReport(st) {
      const d1 = st.act2Votes.act2_1;
      const d2 = st.act2Votes.act2_2;
      const lbl = (did, oid) => {
        if (!oid) return 'нет ответа';
        const d = data.ACT2_DILEMMAS.find((x) => x.id === did);
        return (d.options.find((o) => o.id === oid) || {}).label || oid;
      };
      const act1Ok = data.ACT1_CASES.filter((c) => {
        const o = c.options.find((x) => x.id === st.act1Answers[c.id]);
        return o && o.correct;
      }).length;
      const act3Ok = data.ACT3_MANIPULATIONS.filter((m) => {
        const o = m.options.find((x) => x.id === st.act3Manipulations[m.id]);
        return o && o.correct;
      }).length;
      return [
        `ОРГ — Семинар 6. Ценностные вызовы современной политики`,
        `Студент: ${st.name} | Итоговые баллы: ${st.score}`,
        `Полученные знаки: ${st.badges.length ? st.badges.join(', ') : 'Участник дискуссии'}`,
        ``,
        `1. Тема 1 (Социально-философские проблемы фактора общественного мнения):`,
        `- Верно проанализировано кейсов: ${act1Ok} из ${data.ACT1_CASES.length}.`,
        ``,
        `2. Тема 2 (Индивидуальное, групповое, массовое сознание):`,
        `- Дилемма 1: личное «Я» — [${lbl('act2_1', d1.w1)}] -> группа «Мы» — [${lbl('act2_1', d1.w2)}] -> масса — [${lbl('act2_1', d1.w3)}].`,
        `- Дилемма 2: личное «Я» — [${lbl('act2_2', d2.w1)}] -> группа «Мы» — [${lbl('act2_2', d2.w2)}] -> масса — [${lbl('act2_2', d2.w3)}].`,
        ``,
        `3. Тема 3 (Социальные медиа):`,
        `- Распознано манипуляций: ${act3Ok} из ${data.ACT3_MANIPULATIONS.length}.`,
        st.counterPost ? `- Контр-пост («${st.counterPost.pillarTitle}»): «${st.counterPost.text}» (оценка: ${st.counterPost.likes}).` : ''
      ].filter((x) => x !== '').join('\n');
    }

    function getState(studentId = null) {
      const phase = PHASE_ORDER[phaseIndex];
      const arr = Array.from(students.values());
      const leaderboard = arr.map((s) => ({
        id: s.id,
        name: s.name,
        avatarId: s.avatarId,
        petId: s.petId,
        hasCloak: s.hasCloak,
        groupId: s.groupId,
        score: s.score,
        badges: s.badges
      })).sort((a, b) => b.score - a.score);
      const self = studentId ? students.get(studentId) : null;
      return {
        code,
        hostName: 'Преподаватель (P2P)',
        phase,
        phaseIndex,
        totalPhases: PHASE_ORDER.length,
        goblinAlert,
        studentCount: arr.length,
        leaderboard,
        analytics: buildAnalytics(phase),
        counterPosts: arr.filter((s) => s.counterPost).map((s) => ({
          studentId: s.id,
          authorName: s.name,
          avatarId: s.avatarId,
          petId: s.petId,
          text: s.counterPost.text,
          pillarTitle: s.counterPost.pillarTitle,
          likes: s.counterPost.likes
        })),
        self: self ? { ...self, lmsReport: phase === 'final' ? buildLmsReport(self) : null } : null
      };
    }

    function broadcast() {
      onStateUpdate(getState(null));
      for (const [sid, conn] of connections.entries()) {
        if (conn.open) {
          conn.send({ type: 'state', state: getState(sid) });
        }
      }
    }

    function handleJoin(msg, conn) {
      const cleanName = String(msg.name || '').trim().slice(0, 24) || 'Студент';
      const sid = `p_${Math.random().toString(36).slice(2, 10)}`;
      const groups = ['trad', 'lib', 'prag'];
      const st = {
        id: sid,
        name: cleanName,
        avatarId: (data.AVATARS.find((a) => a.id === msg.avatarId) || data.AVATARS[0]).id,
        petId: (data.PETS.find((p) => p.id === msg.petId) || data.PETS[0]).id,
        hasCloak: Boolean(msg.hasCloak),
        groupId: groups[students.size % groups.length],
        score: 0,
        badges: [],
        act1Answers: {},
        act2Votes: { act2_1: { w1: null, w2: null, w3: null }, act2_2: { w1: null, w2: null, w3: null } },
        act3Manipulations: {},
        act3Steal: null,
        counterPost: null,
        likedPostStudentIds: []
      };
      students.set(sid, st);
      connections.set(sid, conn);
      conn.send({ type: 'joined', studentId: sid, state: getState(sid) });
      broadcast();
      return sid;
    }

    function handleAction(studentId, payload) {
      const st = students.get(studentId);
      if (!st) return;
      const phase = PHASE_ORDER[phaseIndex];
      const { type } = payload || {};

      if (type === 'act1_answer') {
        const c = findAct1(phase);
        if (c && !st.act1Answers[c.id]) {
          const opt = c.options.find((o) => o.id === payload.optionId);
          if (opt) {
            st.act1Answers[c.id] = opt.id;
            if (opt.correct) st.score += 15;
          }
        }
      } else if (type === 'act2_vote') {
        const m = /^act2_d([12])_w([123])$/.exec(phase);
        if (m) {
          const did = `act2_${m[1]}`;
          const wk = `w${m[2]}`;
          const dil = data.ACT2_DILEMMAS.find((d) => d.id === did);
          if (!st.act2Votes[did][wk]) st.score += 5;
          st.act2Votes[did][wk] = payload.optionId;
          if (wk === 'w3' && st.act2Votes[did].w1 === payload.optionId && payload.optionId !== dil.crowdBiasOption) {
            grantBadge(st, 'Иммунитет к толпе');
          }
        }
      } else if (type === 'act3_manipulation') {
        const mObj = phase === 'act3_m1' ? data.ACT3_MANIPULATIONS[0] : phase === 'act3_m2' ? data.ACT3_MANIPULATIONS[1] : null;
        if (mObj && !st.act3Manipulations[mObj.id]) {
          const opt = mObj.options.find((o) => o.id === payload.optionId);
          if (opt) {
            st.act3Manipulations[mObj.id] = opt.id;
            if (opt.correct) { st.score += 15; grantBadge(st, 'Детектор фейков'); }
          }
        }
      } else if (type === 'act3_steal' && phase === 'act3_steal' && !st.act3Steal) {
        const opt = data.ACT3_STEAL_IDEA.options.find((o) => o.id === payload.optionId);
        if (opt) {
          const prevOk = Array.from(students.values()).filter((x) => x.act3Steal && x.act3Steal.correct).length;
          st.act3Steal = { optionId: opt.id, correct: opt.correct, rank: opt.correct ? prevOk + 1 : null };
          if (opt.correct) {
            st.score += prevOk < 3 ? 25 : 15;
            if (prevOk === 0) grantBadge(st, 'Быстрее алгоритма');
          }
        }
      } else if (type === 'act3_counter' && phase === 'act3_counter') {
        const text = String(payload.text || '').trim().slice(0, 240);
        const pillar = data.PENTABASIS.find((p) => p.id === payload.pillarId);
        if (text.length >= 10 && pillar) {
          if (!st.counterPost) st.score += 20;
          st.counterPost = { text, pillarId: pillar.id, pillarTitle: pillar.title, likes: st.counterPost ? st.counterPost.likes : 0 };
        }
      } else if (type === 'act3_like' && phase === 'act3_vote') {
        const target = students.get(payload.targetStudentId);
        if (target && target.id !== studentId && target.counterPost && !st.likedPostStudentIds.includes(target.id) && st.likedPostStudentIds.length < 2) {
          st.likedPostStudentIds.push(target.id);
          target.counterPost.likes += 1;
          target.score += 10;
          if (target.counterPost.likes >= 2) grantBadge(target, 'Голос разума');
        }
      }
      broadcast();
    }

    if (!window.Peer) {
      throw new Error('PeerJS не загрузился. Проверьте доступ к интернету или используйте Демо-режим.');
    }

    const peer = new window.Peer(`org6-${code}`);
    const readyPromise = new Promise((resolve, reject) => {
      peer.on('open', () => resolve({ code, state: getState(null) }));
      peer.on('error', (err) => reject(new Error(`Ошибка P2P-комнаты: ${err.type || err.message}`)));
    });

    peer.on('connection', (conn) => {
      let sid = null;
      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'join') {
          sid = handleJoin(msg, conn);
        } else if (msg.type === 'action' && sid) {
          handleAction(sid, msg.payload);
        }
      });
    });

    return {
      code,
      readyPromise,
      setPhase(dir) {
        if (dir === 'next') phaseIndex = Math.min(PHASE_ORDER.length - 1, phaseIndex + 1);
        if (dir === 'prev') phaseIndex = Math.max(0, phaseIndex - 1);
        goblinAlert = null;
        broadcast();
      },
      triggerGoblin() {
        goblinAlert = { id: Date.now(), text: 'Гоблин Инфошума: «Все уже проголосовали иначе! Не отставай от толпы!»' };
        broadcast();
      },
      close() {
        peer.destroy();
      }
    };
  }

  function joinBrowserRoomP2P(code, payload, onStateUpdate) {
    if (!window.Peer) {
      return Promise.reject(new Error('PeerJS не загрузился. Проверьте интернет или используйте Демо-режим.'));
    }
    const cleanCode = String(code || '').trim().toUpperCase();
    const peer = new window.Peer();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Не удалось найти комнату. Проверьте код или доступность WebRTC.')), 10000);
      peer.on('open', () => {
        const conn = peer.connect(`org6-${cleanCode}`, { reliable: true });
        conn.on('open', () => {
          conn.send({ type: 'join', ...payload });
        });
        conn.on('data', (msg) => {
          if (msg.type === 'joined') {
            clearTimeout(timeout);
            resolve({
              roomCode: cleanCode,
              studentId: msg.studentId,
              state: msg.state,
              sendAction(actPayload) {
                conn.send({ type: 'action', payload: actPayload });
              },
              close() {
                peer.destroy();
              }
            });
          } else if (msg.type === 'state') {
            onStateUpdate(msg.state);
          }
        });
        conn.on('error', (err) => {
          clearTimeout(timeout);
          reject(new Error(`Ошибка подключения: ${err.message || err.type}`));
        });
      });
      peer.on('error', (err) => {
        clearTimeout(timeout);
        reject(new Error(`Комната не найдена (${err.type || 'P2P'}).`));
      });
    });
  }

  window.ORG_P2P = {
    createBrowserRoomHost,
    joinBrowserRoomP2P
  };
})();
