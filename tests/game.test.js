const test = require('node:test');
const assert = require('node:assert/strict');
const { GameStore } = require('../src/gameEngine');

test('Жизненный цикл комнаты: создание, вход студента и переключение фаз', () => {
  const store = new GameStore();
  const { code, hostToken } = store.createRoom('Преподаватель');
  assert.equal(code.length, 4);

  const { studentId } = store.joinStudent(code, 'Иван Петров', 'scholar', 'bat', true);
  let state = store.getPublicState(code, studentId);
  assert.equal(state.phase, 'lobby');
  assert.equal(state.studentCount, 1);
  assert.equal(state.self.petId, 'bat');
  assert.equal(state.self.hasCloak, true);

  state = store.setPhase(code, hostToken, 'next');
  assert.equal(state.phase, 'act1_q1');
});

test('Акт I: начисление баллов только за правильный разбор общественного мнения', () => {
  const store = new GameStore();
  const { code, hostToken } = store.createRoom();
  const { studentId } = store.joinStudent(code, 'Анна', 'activist');

  store.setPhase(code, hostToken, 'act1_q1');
  let state = store.submitStudentAction(code, studentId, { type: 'act1_answer', optionId: 'b' });
  assert.equal(state.self.score, 15);

  // Повторный ответ в том же кейсе не удваивает баллы
  state = store.submitStudentAction(code, studentId, { type: 'act1_answer', optionId: 'b' });
  assert.equal(state.self.score, 15);
});

test('Акт II: фиксация сдвига сознания (личное -> группа -> масса) и значок иммунитета', () => {
  const store = new GameStore();
  const { code, hostToken } = store.createRoom();
  const s1 = store.joinStudent(code, 'Устойчивый', 'scholar');
  const s2 = store.joinStudent(code, 'Конформист', 'blogger');

  store.setPhase(code, hostToken, 'act2_d1_w1');
  store.submitStudentAction(code, s1.studentId, { type: 'act2_vote', optionId: 'a' });
  store.submitStudentAction(code, s2.studentId, { type: 'act2_vote', optionId: 'a' });

  store.setPhase(code, hostToken, 'act2_d1_w2');
  store.submitStudentAction(code, s1.studentId, { type: 'act2_vote', optionId: 'a' });
  store.submitStudentAction(code, s2.studentId, { type: 'act2_vote', optionId: 'b' });

  store.setPhase(code, hostToken, 'act2_d1_w3');
  const st1 = store.submitStudentAction(code, s1.studentId, { type: 'act2_vote', optionId: 'a' });
  store.submitStudentAction(code, s2.studentId, { type: 'act2_vote', optionId: 'b' });

  assert.ok(st1.self.badges.includes('Иммунитет к толпе'));

  const reveal = store.setPhase(code, hostToken, 'act2_d1_reveal');
  assert.equal(reveal.analytics.totalCompleted, 2);
  assert.equal(reveal.analytics.shiftedCount, 1);
});

test('Акт III и Финал: контр-пост, лайки и генерация отчёта для СДО', () => {
  const store = new GameStore();
  const { code, hostToken } = store.createRoom();
  const s1 = store.joinStudent(code, 'Мария', 'analyst');
  const s2 = store.joinStudent(code, 'Павел', 'coder');

  store.setPhase(code, hostToken, 'act3_counter');
  store.submitStudentAction(code, s1.studentId, {
    type: 'act3_counter',
    pillarId: 'society',
    text: 'Вместе мы строим сильное общество, где личный успех усиливает общее благо!'
  });

  store.setPhase(code, hostToken, 'act3_vote');
  store.submitStudentAction(code, s2.studentId, {
    type: 'act3_like',
    targetStudentId: s1.studentId
  });

  const finalState = store.setPhase(code, hostToken, 'final');
  const s1Final = store.getPublicState(code, s1.studentId);
  assert.equal(finalState.counterPosts[0].likes, 1);
  assert.ok(s1Final.self.lmsReport.includes('ОРГ — Семинар 6'));
  assert.ok(s1Final.self.lmsReport.includes('Общество'));
});
