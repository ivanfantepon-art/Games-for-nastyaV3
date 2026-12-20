const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const gameData = require('../src/gameData');
const {
  MAX_HEARTS,
  POINTS_CORRECT,
  drawRandomRun,
  drawSingleRandomQuestion,
  evaluateAnswer,
  calculateResult,
  LeaderboardStore
} = require('../src/gameEngine');

test('drawRandomRun формирует 6 спрятанных злодеев с уникальными случайными вопросами', () => {
  const run = drawRandomRun(6);
  assert.equal(run.length, 6);
  const questionIds = new Set(run.map((item) => item.question.id));
  assert.equal(questionIds.size, 6);
});

test('drawSingleRandomQuestion возвращает новый вопрос, исключая уже использованные', () => {
  const lastIdx = gameData.QUESTION_BANK.length - 1;
  const used = gameData.QUESTION_BANK.slice(0, lastIdx).map((q) => q.id);
  const next = drawSingleRandomQuestion(used);
  assert.equal(next.id, gameData.QUESTION_BANK[lastIdx].id);
});

test('evaluateAnswer корректно проверяет ответ и начисляет баллы', () => {
  const q = gameData.QUESTION_BANK[0];
  const ok = evaluateAnswer(q.id, q.correctId);
  assert.equal(ok.isCorrect, true);
  assert.equal(ok.points, POINTS_CORRECT);

  const wrongId = q.options.find((o) => o.id !== q.correctId).id;
  const bad = evaluateAnswer(q.id, wrongId);
  assert.equal(bad.isCorrect, false);
  assert.equal(bad.points, 0);
  assert.ok(bad.explanation.length > 10);
});

test('calculateResult и LeaderboardStore ставят выше тех, кто нейтрализовал всех и не потерял сердца', () => {
  const board = new LeaderboardStore();
  board.addEntry({
    name: 'С потерями',
    neutralizedCount: 6,
    totalVillains: 6,
    heartsLeft: 3,
    maxHearts: MAX_HEARTS
  });
  board.addEntry({
    name: 'Без потерь',
    neutralizedCount: 6,
    totalVillains: 6,
    heartsLeft: MAX_HEARTS,
    maxHearts: MAX_HEARTS
  });
  board.addEntry({
    name: 'Частично',
    neutralizedCount: 4,
    totalVillains: 6,
    heartsLeft: 5,
    maxHearts: MAX_HEARTS
  });

  const top = board.getTop(10);
  assert.equal(top[0].name, 'Без потерь');
  assert.equal(top[0].flawless, true);
  assert.equal(top[0].gradeLabel, 'Отлично (5+)');
  assert.equal(top[1].name, 'С потерями');
  assert.equal(top[2].name, 'Частично');

  const defeated = calculateResult({
    name: 'Проигравший',
    neutralizedCount: 2,
    totalVillains: 6,
    heartsLeft: 0,
    maxHearts: MAX_HEARTS
  });
  assert.equal(defeated.gradeLabel, 'Поражение (2)');
});

test('Статический бандл gameDataBrowser.js синхронизирован с src/gameData.js', () => {
  const code = fs.readFileSync(path.join(__dirname, '../public/js/gameDataBrowser.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  assert.deepEqual(
    JSON.parse(JSON.stringify(sandbox.window.ORG_CONTENT)),
    JSON.parse(JSON.stringify(gameData))
  );
});
