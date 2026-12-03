// Chooses the questions for one quiz attempt:
//  1. questions the student hasn't answered before (bank first, then new generated ones),
//  2. Medium first, then Hard, spread across the chosen sub-topics,
//  3. only when new questions run out: review questions, missed ones first.
// Math.random() only decides which questions and option order, never a score.

const crypto = require('crypto');
const { generatorsFor, generate } = require('./questionGenerators');
const { translationsFor } = require('./i18n');

// Share of Hard questions for each difficulty setting.
const HARD_SHARE = { medium: 0.2, mixed: 0.4, hard: 0.8 };
const SKILL_ORDER = { recall: 0, application: 1, reasoning: 2 };

const normalise = (text) => text.trim().toLowerCase().replace(/\s+/g, ' ');

function questionId(subtopicId, text) {
  return crypto.createHash('sha1').update(`${subtopicId}|${normalise(text)}`).digest('hex').slice(0, 16);
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Firestore quiz documents -> usable bank questions grouped by sub-topic.
function bankFromQuizzes(quizzes, subtopicNames = {}) {
  const bank = new Map();
  for (const quiz of quizzes) {
    for (const q of quiz.questions || []) {
      const options = Array.isArray(q.options) ? q.options : [];
      if (!q.question || options.length < 2 || !(q.correctAnswer >= 0 && q.correctAnswer < options.length)) continue;
      const list = bank.get(quiz.subtopicId) || [];
      const id = questionId(quiz.subtopicId, q.question);
      if (list.some((item) => item.id === id)) continue;
      list.push({
        id,
        subtopicId: quiz.subtopicId,
        question: q.question,
        options,
        correctAnswer: q.correctAnswer,
        difficulty: q.difficulty === 'hard' ? 'hard' : 'medium',
        tagged: q.difficulty === 'medium' || q.difficulty === 'hard',
        skill: SKILL_ORDER[q.skill] !== undefined ? q.skill : 'recall',
        concept: q.concept || subtopicNames[quiz.subtopicId] || 'General',
        explanation: q.explanation || null,
        translations: translationsFor(q),
        source: 'bank',
      });
      bank.set(quiz.subtopicId, list);
    }
  }
  return bank;
}

// Bank questions usable in adaptive quizzes. Where we can generate questions,
// the old untagged (very easy) demo questions are left out.
function usableBank(bank, subtopic) {
  const list = bank.get(subtopic.id) || [];
  return generatorsFor(subtopic.name).length ? list.filter((q) => q.tagged) : list;
}

// The English options and every translation are reordered the same way, so one
// answer index is correct in all languages.
function shuffleOptions(question) {
  const order = shuffle(question.options.map((_, i) => i));
  const reorder = (options) => order.map((i) => options[i]);
  const translations = question.translations && Object.fromEntries(
    Object.entries(question.translations).map(([lang, t]) => [lang, { ...t, options: reorder(t.options) }]),
  );
  return {
    ...question,
    options: reorder(question.options),
    translations: translations || null,
    correctAnswer: order.indexOf(question.correctAnswer),
  };
}

// subtopics: [{id, name}], history: Map(questionId -> {correct, at}) of answered questions.
function selectQuestions({ subtopics, bank, history, count, difficulty }) {
  const used = new Set();
  const chosen = [];
  const pools = shuffle(subtopics).map((s) => {
    const list = usableBank(bank, s);
    return {
      ...s,
      fresh: shuffle(list.filter((q) => !history.has(q.id))),
      answered: list.filter((q) => history.has(q.id)),
    };
  });

  // Worked solutions already in this quiz: two generated questions with the same one would give each
  // other away (for example "find x" and "find y" for the same pair of equations).
  const solved = new Set();

  const takeFresh = (pool, level) => {
    const index = pool.fresh.findIndex((q) => q.difficulty === level && !used.has(q.id));
    if (index >= 0) return pool.fresh.splice(index, 1)[0];
    for (let attempt = 0; attempt < 60; attempt++) {
      const made = generate(pool.name, level);
      if (!made) return null;
      const id = questionId(pool.id, made.question);
      if (!history.has(id) && !used.has(id) && !solved.has(made.explanation)) {
        solved.add(made.explanation);
        const { params, ...question } = made;
        return { ...question, id, subtopicId: pool.id, translations: translationsFor(question), source: 'generated' };
      }
    }
    return null;
  };

  // Round-robin over sub-topics so each one is covered; returns how many are missing.
  let turn = 0;
  const fill = (level, wanted) => {
    let missing = wanted;
    const empty = new Set();
    while (missing > 0 && empty.size < pools.length) {
      const pool = pools[turn++ % pools.length];
      if (empty.has(pool.id)) continue;
      const question = takeFresh(pool, level);
      if (!question) { empty.add(pool.id); continue; }
      used.add(question.id);
      chosen.push({ ...question, isRepeat: false });
      missing--;
    }
    return missing;
  };

  const hard = Math.round(count * (HARD_SHARE[difficulty] ?? HARD_SHARE.mixed));
  const shortMedium = fill('medium', count - hard);
  const shortHard = fill('hard', hard);
  if (shortMedium) fill('hard', shortMedium);
  if (shortHard) fill('medium', shortHard);

  if (chosen.length < count) {
    const review = pools
      .flatMap((p) => p.answered)
      .filter((q) => !used.has(q.id))
      .sort((a, b) => {
        const x = history.get(a.id), y = history.get(b.id);
        return Number(x.correct) - Number(y.correct) || String(x.at).localeCompare(String(y.at));
      });
    for (const question of review) {
      if (chosen.length >= count) break;
      used.add(question.id);
      chosen.push({ ...question, isRepeat: true });
    }
  }

  chosen.sort((a, b) =>
    (a.difficulty === 'hard') - (b.difficulty === 'hard') || SKILL_ORDER[a.skill] - SKILL_ORDER[b.skill]);

  return chosen.map(({ tagged, ...q }) => shuffleOptions(q));
}

module.exports = { selectQuestions, bankFromQuizzes, usableBank, questionId, HARD_SHARE };
