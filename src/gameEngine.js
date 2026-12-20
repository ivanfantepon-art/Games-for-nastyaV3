/**
 * Движок платформера-викторины «ОРГ: Тени Леса» (Семинар 6):
 * - Случайный подбор вопросов из банка (для каждого забега и при повторной попытке)
 * - Проверка ответов
 * - Система оценивания и Табель результатов (сортировка по верным ответам и сохранённым сердцам)
 */

const crypto = require('crypto');
const data = require('./gameData');

const MAX_HEARTS = 5;
const POINTS_CORRECT = 100;

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function drawRandomRun(villainCount = data.VILLAINS.length, excludeIds = []) {
  const count = Math.min(villainCount, data.VILLAINS.length, data.QUESTION_BANK.length);
  const villains = data.VILLAINS.slice(0, count);
  const freshPool = shuffleArray(data.QUESTION_BANK.filter((q) => !excludeIds.includes(q.id)));
  const fallbackPool = shuffleArray(data.QUESTION_BANK.filter((q) => excludeIds.includes(q.id)));
  const pickedQuestions = [...freshPool, ...fallbackPool].slice(0, count);
  const shuffledQuestions = shuffleArray(pickedQuestions);

  return villains.map((villain, idx) => ({
    villain,
    question: {
      ...shuffledQuestions[idx],
      options: shuffleArray(shuffledQuestions[idx].options)
    }
  }));
}

function drawSingleRandomQuestion(excludeIds = []) {
  const pool = data.QUESTION_BANK.filter((q) => !excludeIds.includes(q.id));
  const source = pool.length ? pool : data.QUESTION_BANK;
  const picked = source[crypto.randomInt(0, source.length)];
  return {
    ...picked,
    options: shuffleArray(picked.options)
  };
}

function evaluateAnswer(questionId, optionId) {
  const q = data.QUESTION_BANK.find((item) => item.id === questionId);
  if (!q) {
    throw new Error('Вопрос не найден.');
  }
  const correctOpt = q.options.find((o) => o.id === q.correctId);
  const isCorrect = optionId === q.correctId;

  return {
    isCorrect,
    points: isCorrect ? POINTS_CORRECT : 0,
    correctOptionId: q.correctId,
    correctOptionText: correctOpt ? correctOpt.text : '',
    explanation: q.explanation
  };
}

function calculateResult({
  name,
  neutralizedCount = 0,
  totalVillains = data.VILLAINS.length,
  heartsLeft = 0,
  maxHearts = MAX_HEARTS,
  wrongAttempts = 0
}) {
  const safeTotal = Math.max(1, Number(totalVillains) || data.VILLAINS.length);
  const safeCleared = Math.max(0, Math.min(safeTotal, Number(neutralizedCount) || 0));
  const safeHearts = Math.max(0, Math.min(maxHearts, Number(heartsLeft) || 0));
  const safeWrong = Math.max(0, Number(wrongAttempts) || 0);

  const accuracy = safeCleared / safeTotal;
  const heartBonus = safeHearts * 25;
  const score = Math.max(0, safeCleared * POINTS_CORRECT + heartBonus - safeWrong * 10);
  const flawless = safeHearts === maxHearts && safeCleared === safeTotal;

  let gradeLabel = 'Незачёт (2)';
  let rankTitle = 'Заблудился во тьме';

  if (safeHearts === 0) {
    gradeLabel = 'Поражение (2)';
    rankTitle = 'Тьма поглотила силы';
  } else if (flawless) {
    gradeLabel = 'Отлично (5+)';
    rankTitle = 'Рассеявший тьму без потерь';
  } else if (accuracy >= 0.85) {
    gradeLabel = 'Отлично (5)';
    rankTitle = 'Хранитель света смыслов';
  } else if (accuracy >= 0.65) {
    gradeLabel = 'Хорошо (4)';
    rankTitle = 'Уверенный следопыт';
  } else if (accuracy >= 0.45) {
    gradeLabel = 'Удовлетворительно (3)';
    rankTitle = 'Вышел к опушке';
  }

  return {
    id: crypto.randomUUID(),
    name: String(name || 'Игрок').trim().slice(0, 24) || 'Игрок',
    neutralizedCount: safeCleared,
    totalVillains: safeTotal,
    heartsLeft: safeHearts,
    maxHearts,
    wrongAttempts: safeWrong,
    score,
    flawless,
    gradeLabel,
    rankTitle,
    createdAt: Date.now()
  };
}

class LeaderboardStore {
  constructor() {
    this.entries = [];
  }

  addEntry(payload) {
    const record = calculateResult(payload);
    this.entries.push(record);
    this.entries.sort((a, b) => {
      if (b.neutralizedCount !== a.neutralizedCount) return b.neutralizedCount - a.neutralizedCount;
      if (b.heartsLeft !== a.heartsLeft) return b.heartsLeft - a.heartsLeft;
      return b.score - a.score;
    });
    if (this.entries.length > 50) {
      this.entries.length = 50;
    }
    return record;
  }

  getTop(limit = 20) {
    return this.entries.slice(0, limit);
  }
}

module.exports = {
  MAX_HEARTS,
  POINTS_CORRECT,
  drawRandomRun,
  drawSingleRandomQuestion,
  evaluateAnswer,
  calculateResult,
  LeaderboardStore
};
