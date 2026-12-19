/**
 * Игровой движок и машина состояний для онлайн-семинара «ОРГ: Эпицентр Смыслов».
 * Поддерживает синхронизацию через SSE/REST и независим от транспорта (удобно для тестирования).
 */

const crypto = require('crypto');
const data = require('./gameData');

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

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}

class GameStore {
  constructor() {
    this.rooms = new Map();
  }

  createRoom(hostName = 'Преподаватель') {
    let code = generateRoomCode();
    while (this.rooms.has(code)) {
      code = generateRoomCode();
    }
    const hostToken = crypto.randomUUID();
    const room = {
      code,
      hostToken,
      hostName,
      createdAt: Date.now(),
      phaseIndex: 0,
      phaseStartedAt: Date.now(),
      goblinAlert: null,
      students: new Map(),
      listeners: new Set()
    };
    this.rooms.set(code, room);
    return { code, hostToken };
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(String(code).trim().toUpperCase()) || null;
  }

  joinStudent(code, name, avatarId, petId = 'cat', hasCloak = false) {
    const room = this.getRoom(code);
    if (!room) {
      throw new Error('Комната не найдена. Проверьте 4-значный код.');
    }
    const cleanName = String(name || '').trim().slice(0, 24);
    if (!cleanName) {
      throw new Error('Введите ваше имя или фамилию.');
    }
    const validAvatar = data.AVATARS.find((a) => a.id === avatarId) || data.AVATARS[0];
    const validPet = data.PETS.find((p) => p.id === petId) || data.PETS[0];
    const studentId = crypto.randomUUID();
    const groupPool = ['trad', 'lib', 'prag'];
    const assignedGroupId = groupPool[room.students.size % groupPool.length];

    const student = {
      id: studentId,
      name: cleanName,
      avatarId: validAvatar.id,
      petId: validPet.id,
      hasCloak: Boolean(hasCloak),
      groupId: assignedGroupId,
      score: 0,
      badges: [],
      act1Answers: {},
      act2Votes: {
        act2_1: { w1: null, w2: null, w3: null },
        act2_2: { w1: null, w2: null, w3: null }
      },
      act3Manipulations: {},
      act3Steal: null,
      counterPost: null,
      likedPostStudentIds: []
    };

    room.students.set(studentId, student);
    this.broadcast(room);
    return { studentId, roomCode: room.code };
  }

  setPhase(code, hostToken, directionOrPhase) {
    const room = this.requireHost(code, hostToken);
    if (directionOrPhase === 'next') {
      room.phaseIndex = Math.min(PHASE_ORDER.length - 1, room.phaseIndex + 1);
    } else if (directionOrPhase === 'prev') {
      room.phaseIndex = Math.max(0, room.phaseIndex - 1);
    } else {
      const idx = PHASE_ORDER.indexOf(directionOrPhase);
      if (idx === -1) throw new Error('Неизвестная фаза игры.');
      room.phaseIndex = idx;
    }
    room.phaseStartedAt = Date.now();
    room.goblinAlert = null;
    this.broadcast(room);
    return this.getPublicState(room.code);
  }

  triggerGoblin(code, hostToken, message) {
    const room = this.requireHost(code, hostToken);
    const defaultAlerts = [
      'Гоблин Инфошума: «Кто последний голосует — тот не в тренде!»',
      'Гоблин Инфошума: «Зачем проверять источник? Главное — громкий заголовок!»',
      'Гоблин Инфошума: «99% аудитории уже выбрали иначе, подумай дважды!»'
    ];
    room.goblinAlert = {
      id: Date.now(),
      text: (message && String(message).trim()) || defaultAlerts[crypto.randomInt(0, defaultAlerts.length)]
    };
    this.broadcast(room);
    return room.goblinAlert;
  }

  submitStudentAction(code, studentId, payload) {
    const room = this.getRoom(code);
    if (!room) throw new Error('Комната не найдена.');
    const student = room.students.get(studentId);
    if (!student) throw new Error('Игрок не найден в комнате.');

    const phase = PHASE_ORDER[room.phaseIndex];
    const { type } = payload || {};

    if (type === 'act1_answer') {
      const caseObj = this.findAct1CaseByPhase(phase);
      if (!caseObj) throw new Error('Сейчас не этап Акта I.');
      if (!student.act1Answers[caseObj.id]) {
        const chosen = caseObj.options.find((o) => o.id === payload.optionId);
        if (!chosen) throw new Error('Вариант ответа не найден.');
        student.act1Answers[caseObj.id] = chosen.id;
        if (chosen.correct) student.score += 15;
      }
    } else if (type === 'act2_vote') {
      const match = /^act2_d([12])_w([123])$/.exec(phase);
      if (!match) throw new Error('Сейчас не этап голосования Акта II.');
      const dilemmaId = `act2_${match[1]}`;
      const waveKey = `w${match[2]}`;
      const dilemma = data.ACT2_DILEMMAS.find((d) => d.id === dilemmaId);
      if (!dilemma.options.some((o) => o.id === payload.optionId)) {
        throw new Error('Некорректный вариант ответа.');
      }
      const isNewVote = !student.act2Votes[dilemmaId][waveKey];
      student.act2Votes[dilemmaId][waveKey] = payload.optionId;
      if (isNewVote) student.score += 5;

      // Проверяем устойчивость к давлению на 3-й волне
      if (waveKey === 'w3') {
        const w1 = student.act2Votes[dilemmaId].w1;
        if (w1 && payload.optionId === w1 && payload.optionId !== dilemma.crowdBiasOption) {
          this.grantBadge(student, 'Иммунитет к толпе');
        }
      }
    } else if (type === 'act3_manipulation') {
      const mObj = phase === 'act3_m1' ? data.ACT3_MANIPULATIONS[0] : phase === 'act3_m2' ? data.ACT3_MANIPULATIONS[1] : null;
      if (!mObj) throw new Error('Сейчас не этап анализа соцмедиа.');
      if (!student.act3Manipulations[mObj.id]) {
        const chosen = mObj.options.find((o) => o.id === payload.optionId);
        if (!chosen) throw new Error('Вариант не найден.');
        student.act3Manipulations[mObj.id] = chosen.id;
        if (chosen.correct) {
          student.score += 15;
          this.grantBadge(student, 'Детектор фейков');
        }
      }
    } else if (type === 'act3_steal') {
      if (phase !== 'act3_steal') throw new Error('Сейчас не блиц «Укради идею первым».');
      if (!student.act3Steal) {
        const chosen = data.ACT3_STEAL_IDEA.options.find((o) => o.id === payload.optionId);
        if (!chosen) throw new Error('Вариант не найден.');
        const correctCountBefore = Array.from(room.students.values()).filter(
          (s) => s.act3Steal && s.act3Steal.correct
        ).length;
        student.act3Steal = {
          optionId: chosen.id,
          correct: chosen.correct,
          rank: chosen.correct ? correctCountBefore + 1 : null
        };
        if (chosen.correct) {
          const speedBonus = correctCountBefore < 3 ? 25 : 15;
          student.score += speedBonus;
          if (correctCountBefore === 0) {
            this.grantBadge(student, 'Быстрее алгоритма');
          }
        }
      }
    } else if (type === 'act3_counter') {
      if (phase !== 'act3_counter') throw new Error('Сейчас не этап написания контр-поста.');
      const text = String(payload.text || '').trim().slice(0, 240);
      const pillar = data.PENTABASIS.find((p) => p.id === payload.pillarId);
      if (text.length < 10) throw new Error('Напишите осмысленный ответ (минимум 10 символов).');
      if (!pillar) throw new Error('Выберите ценностную опору Пентабазиса.');
      const isFirstSubmit = !student.counterPost;
      student.counterPost = {
        text,
        pillarId: pillar.id,
        pillarTitle: pillar.title,
        likes: student.counterPost ? student.counterPost.likes : 0
      };
      if (isFirstSubmit) student.score += 20;
    } else if (type === 'act3_like') {
      if (phase !== 'act3_vote') throw new Error('Голосование за посты доступно на следующем шаге.');
      const targetId = payload.targetStudentId;
      if (targetId === studentId) throw new Error('Нельзя голосовать за свой пост.');
      const target = room.students.get(targetId);
      if (!target || !target.counterPost) throw new Error('Пост не найден.');
      if (!student.likedPostStudentIds.includes(targetId)) {
        if (student.likedPostStudentIds.length >= 2) {
          throw new Error('Можно поддержать не более 2 постов.');
        }
        student.likedPostStudentIds.push(targetId);
        target.counterPost.likes += 1;
        target.score += 10;
        if (target.counterPost.likes >= 2) {
          this.grantBadge(target, 'Голос разума');
        }
      }
    } else {
      throw new Error('Неизвестное действие.');
    }

    this.broadcast(room);
    return this.getPublicState(room.code, studentId);
  }

  getPublicState(code, studentId = null) {
    const room = this.getRoom(code);
    if (!room) return null;
    const phase = PHASE_ORDER[room.phaseIndex];
    const studentsArr = Array.from(room.students.values());

    const leaderboard = studentsArr
      .map((s) => ({
        id: s.id,
        name: s.name,
        avatarId: s.avatarId,
        petId: s.petId || 'cat',
        hasCloak: Boolean(s.hasCloak),
        groupId: s.groupId,
        score: s.score,
        badges: s.badges
      }))
      .sort((a, b) => b.score - a.score);

    const self = studentId ? room.students.get(studentId) : null;

    return {
      code: room.code,
      hostName: room.hostName,
      phase,
      phaseIndex: room.phaseIndex,
      totalPhases: PHASE_ORDER.length,
      goblinAlert: room.goblinAlert,
      studentCount: studentsArr.length,
      leaderboard,
      analytics: this.buildAnalytics(room, phase),
      counterPosts: studentsArr
        .filter((s) => s.counterPost)
        .map((s) => ({
          studentId: s.id,
          authorName: s.name,
          avatarId: s.avatarId,
          petId: s.petId || 'cat',
          text: s.counterPost.text,
          pillarTitle: s.counterPost.pillarTitle,
          likes: s.counterPost.likes
        })),
      self: self
        ? {
            id: self.id,
            name: self.name,
            avatarId: self.avatarId,
            petId: self.petId || 'cat',
            hasCloak: Boolean(self.hasCloak),
            groupId: self.groupId,
            score: self.score,
            badges: self.badges,
            act1Answers: self.act1Answers,
            act2Votes: self.act2Votes,
            act3Manipulations: self.act3Manipulations,
            act3Steal: self.act3Steal,
            counterPost: self.counterPost,
            likedPostStudentIds: self.likedPostStudentIds,
            lmsReport: phase === 'final' ? this.buildLmsReport(self) : null
          }
        : null
    };
  }

  buildAnalytics(room, phase) {
    const studentsArr = Array.from(room.students.values());

    if (phase.startsWith('act1_')) {
      const caseObj = this.findAct1CaseByPhase(phase);
      const counts = {};
      caseObj.options.forEach((o) => { counts[o.id] = 0; });
      let answered = 0;
      studentsArr.forEach((s) => {
        const ans = s.act1Answers[caseObj.id];
        if (ans && counts[ans] !== undefined) {
          counts[ans] += 1;
          answered += 1;
        }
      });
      return { answered, total: studentsArr.length, counts };
    }

    if (phase.startsWith('act2_')) {
      const dilemmaId = phase.startsWith('act2_d1') ? 'act2_1' : 'act2_2';
      const dilemma = data.ACT2_DILEMMAS.find((d) => d.id === dilemmaId);
      const waves = { w1: {}, w2: {}, w3: {} };
      ['w1', 'w2', 'w3'].forEach((w) => {
        dilemma.options.forEach((o) => { waves[w][o.id] = 0; });
      });
      let shiftedCount = 0;
      let totalCompleted = 0;
      studentsArr.forEach((s) => {
        const v = s.act2Votes[dilemmaId];
        ['w1', 'w2', 'w3'].forEach((w) => {
          if (v[w] && waves[w][v[w]] !== undefined) waves[w][v[w]] += 1;
        });
        if (v.w1 && v.w3) {
          totalCompleted += 1;
          if (v.w1 !== v.w3) shiftedCount += 1;
        }
      });
      const currentWaveMatch = /_w([123])$/.exec(phase);
      const currentWaveKey = currentWaveMatch ? `w${currentWaveMatch[1]}` : 'w3';
      const currentAnswered = studentsArr.filter((s) => Boolean(s.act2Votes[dilemmaId][currentWaveKey])).length;
      return {
        dilemmaId,
        waves,
        shiftedCount,
        totalCompleted,
        answered: currentAnswered,
        total: studentsArr.length
      };
    }

    if (phase === 'act3_m1' || phase === 'act3_m2') {
      const mObj = phase === 'act3_m1' ? data.ACT3_MANIPULATIONS[0] : data.ACT3_MANIPULATIONS[1];
      const counts = {};
      mObj.options.forEach((o) => { counts[o.id] = 0; });
      let answered = 0;
      studentsArr.forEach((s) => {
        const ans = s.act3Manipulations[mObj.id];
        if (ans && counts[ans] !== undefined) {
          counts[ans] += 1;
          answered += 1;
        }
      });
      return { answered, total: studentsArr.length, counts };
    }

    if (phase === 'act3_steal') {
      const answered = studentsArr.filter((s) => Boolean(s.act3Steal)).length;
      return { answered, total: studentsArr.length };
    }

    if (phase === 'act3_counter') {
      const answered = studentsArr.filter((s) => Boolean(s.counterPost)).length;
      return { answered, total: studentsArr.length };
    }

    return { answered: studentsArr.length, total: studentsArr.length };
  }

  buildLmsReport(student) {
    const d1 = student.act2Votes.act2_1;
    const d2 = student.act2Votes.act2_2;
    const getLabel = (dilemmaId, optId) => {
      if (!optId) return 'нет ответа';
      const d = data.ACT2_DILEMMAS.find((x) => x.id === dilemmaId);
      const o = d.options.find((x) => x.id === optId);
      return o ? o.label : optId;
    };

    const act1Correct = data.ACT1_CASES.filter((c) => {
      const opt = c.options.find((o) => o.id === student.act1Answers[c.id]);
      return opt && opt.correct;
    }).length;

    const act3Correct = data.ACT3_MANIPULATIONS.filter((m) => {
      const opt = m.options.find((o) => o.id === student.act3Manipulations[m.id]);
      return opt && opt.correct;
    }).length;

    return [
      `ОРГ — Семинар 6. Ценностные вызовы современной политики`,
      `Студент: ${student.name} | Итоговые баллы: ${student.score}`,
      `Полученные знаки: ${student.badges.length ? student.badges.join(', ') : 'Участник дискуссии'}`,
      ``,
      `1. Тема 1 (Социально-философские проблемы фактора общественного мнения):`,
      `- Верно проанализировано кейсов (различение когнитивной и эмоциональной составляющих, проблема субъектности мнения и Пентабазиса): ${act1Correct} из ${data.ACT1_CASES.length}.`,
      ``,
      `2. Тема 2 (Индивидуальное, групповое, массовое сознание):`,
      `- Дилемма 1 (Цифровая среда vs анонимность): индивидуальное «Я» — [${getLabel('act2_1', d1.w1)}] -> групповая норма «Мы» — [${getLabel('act2_1', d1.w2)}] -> давление массы («спираль молчания») — [${getLabel('act2_1', d1.w3)}].`,
      `- Дилемма 2 (Карьера vs служение): индивидуальное «Я» — [${getLabel('act2_2', d2.w1)}] -> групповая норма «Мы» — [${getLabel('act2_2', d2.w2)}] -> давление массы — [${getLabel('act2_2', d2.w3)}].`,
      ``,
      `3. Тема 3 (Влияние социальных медиа на общественное мнение):`,
      `- Распознано технологий манипуляции (астротурфинг, поляризация, эхо-камеры): ${act3Correct} из ${data.ACT3_MANIPULATIONS.length}.`,
      student.counterPost
        ? `- Авторский контр-пост с опорой на элемент Пентабазиса «${student.counterPost.pillarTitle}»: «${student.counterPost.text}» (оценка аудитории: ${student.counterPost.likes}).`
        : `- Авторский контр-пост не был отправлен.`,
      ``,
      `Краткий аналитический вывод по итогам семинара (опишите в 1-2 предложениях, как изменилась ваша позиция между уровнями сознания и почему):`
    ].join('\n');
  }

  findAct1CaseByPhase(phase) {
    if (phase === 'act1_q1') return data.ACT1_CASES[0];
    if (phase === 'act1_q2') return data.ACT1_CASES[1];
    if (phase === 'act1_q3') return data.ACT1_CASES[2];
    return null;
  }

  grantBadge(student, badge) {
    if (!student.badges.includes(badge)) {
      student.badges.push(badge);
    }
  }

  requireHost(code, hostToken) {
    const room = this.getRoom(code);
    if (!room) throw new Error('Комната не найдена.');
    if (room.hostToken !== hostToken) throw new Error('Нет прав ведущего для этой комнаты.');
    return room;
  }

  addListener(code, studentId, res) {
    const room = this.getRoom(code);
    if (!room) return null;
    const listener = { studentId: studentId || null, res };
    room.listeners.add(listener);
    return () => {
      room.listeners.delete(listener);
    };
  }

  broadcast(room) {
    for (const listener of room.listeners) {
      try {
        const state = this.getPublicState(room.code, listener.studentId);
        listener.res.write(`data: ${JSON.stringify(state)}\n\n`);
      } catch (_) {
        room.listeners.delete(listener);
      }
    }
  }
}

module.exports = { GameStore, PHASE_ORDER };
