// Rule-based study recommendations from the student's real quiz results.
// No database or network here: links are checked by the verify function passed in.
const { resourcesFor, ALL } = require('../db/resource_catalog');

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const READING = ['article', 'pdf', 'lesson', 'notes'];
const SLOTS = [
  { kind: 'video', types: ['video'], limit: 2 },
  { kind: 'reading', types: READING, limit: 3 },
  { kind: 'interactive', types: ['interactive'], limit: 1 },
];
const PRIORITY_ORDER = { high: 0, medium: 1, next: 2 };
const PRACTICE_ID = 'practice';
const PRACTICE_LEVEL = { beginner: 'medium', intermediate: 'mixed', advanced: 'hard' };
const RETAKE_MINUTES = 15;

const percent = (part, whole) => (whole ? Math.floor((100 * part) / whole + 0.5) : null);
const priorityFor = (accuracy) => (accuracy < 50 ? 'high' : accuracy < 75 ? 'medium' : 'next');
const targetLevelFor = (accuracy) => (accuracy < 50 ? 'beginner' : accuracy < 75 ? 'intermediate' : 'advanced');

// The quizzes (oldest first) that included this sub-topic, with the student's result for it.
function quizzesFor(attempts, subtopicId) {
  return attempts
    .map((a) => {
      const mine = (a.results || []).filter((r) => r.subtopicId === subtopicId);
      if (!mine.length) return null;
      const correct = mine.filter((r) => r.correct).length;
      return {
        id: a.id, attemptedAt: a.attemptedAt, results: mine, correct, total: mine.length,
        accuracy: percent(correct, mine.length),
        mastery: a.analysis?.topics?.find((t) => t.subtopicId === subtopicId)?.mastery ?? null,
      };
    })
    .filter(Boolean)
    .sort((a, b) => String(a.attemptedAt).localeCompare(String(b.attemptedAt)));
}

// Concepts behind wrong or skipped answers, most missed first.
function gapsFrom(results) {
  const gaps = new Map();
  for (const r of results) {
    if (r.correct || !r.concept) continue;
    const gap = gaps.get(r.concept) || { concept: r.concept, missed: 0, hardMissed: 0 };
    gap.missed += 1;
    if (r.difficulty === 'hard') gap.hardMissed += 1;
    gaps.set(r.concept, gap);
  }
  return [...gaps.values()].sort((a, b) => b.missed - a.missed || b.hardMissed - a.hardMissed);
}

const matchesFor = (resource, gaps) => gaps.filter((g) => resource.concepts.includes(g.concept)).map((g) => g.concept);

// Best first: resources about the missed concepts, then the closest level.
function rank(resources, gaps, targetLevel) {
  const target = LEVELS.indexOf(targetLevel);
  return resources
    .map((resource, position) => {
      const matches = gaps.filter((g) => resource.concepts.includes(g.concept));
      const weight = matches.reduce((sum, g) => sum + g.missed, 0);
      const distance = resource.level === ALL ? 1 : Math.abs(LEVELS.indexOf(resource.level) - target);
      return { resource, matches: matches.map((g) => g.concept), score: weight * 10 - distance * 4, distance, position };
    })
    // A struggling student isn't sent advanced material (or a strong one basics) unless it covers a missed concept.
    .filter((r) => r.matches.length || r.distance < 2)
    .sort((a, b) => b.score - a.score || a.position - b.position);
}

// Takes the best-ranked resources whose links pass the check, so a broken link is replaced by the next one.
async function pickVerified(ranked, limit, verify) {
  const chosen = [];
  let rejected = 0;
  let index = 0;
  while (chosen.length < limit && index < ranked.length) {
    const batch = ranked.slice(index, index + (limit - chosen.length));
    index += batch.length;
    const checks = await Promise.all(batch.map(({ resource }) => (resource.url ? verify(resource) : { ok: true })));
    batch.forEach((item, i) => (checks[i].ok ? chosen.push(item) : (rejected += 1)));
  }
  return { chosen, rejected };
}

const toCard = ({ resource, matches }) => ({
  id: resource.id,
  type: resource.type,
  title: resource.title,
  provider: resource.provider,
  url: resource.url || null,
  content: resource.url ? null : resource.content || null,
  thumbnail: resource.thumbnail || null,
  description: resource.description,
  level: resource.level === ALL ? 'all' : resource.level,
  minutes: resource.minutes,
  matches,
});

// progress: Map(resourceId -> {startedAt, completedAt}) for this sub-topic.
function withProgress(card, progress, quizzes) {
  const saved = progress.get(card.id) || {};
  let completedAt = saved.completedAt || null;
  // Practice counts as done once a quiz on this sub-topic is submitted after starting it.
  if (card.id === PRACTICE_ID && !completedAt && saved.startedAt) {
    completedAt = quizzes.find((q) => String(q.attemptedAt) > saved.startedAt)?.attemptedAt || null;
  }
  return { ...card, startedAt: saved.startedAt || null, completedAt };
}

function studyPlan(cards, quizzes, studiedSince) {
  const first = (types, skip = []) => {
    const list = cards.filter((c) => types.includes(c.type) && !skip.includes(c.id));
    return list.find((c) => c.completedAt) || list[0] || null; // one finished item completes the step
  };
  const step = (kind, card) => (card
    ? { kind, resourceId: card.id, title: card.title, minutes: card.minutes, done: Boolean(card.completedAt) }
    : { kind, missing: true, minutes: 0, done: false });

  const steps = [step('video', first(['video']))];
  steps.push(step('read', first(READING, ['lk-textbooks']) || first(READING)));
  const interactive = first(['interactive']);
  if (interactive) steps.push(step('explore', interactive));
  const practice = cards.find((c) => c.id === PRACTICE_ID);
  if (practice) steps.push(step('practice', practice));
  steps.push({
    kind: 'retake', minutes: RETAKE_MINUTES,
    done: Boolean(studiedSince && quizzes.some((q) => String(q.attemptedAt) > studiedSince)),
  });
  return { minutes: steps.reduce((sum, s) => sum + s.minutes, 0), steps };
}

// Score on this sub-topic before the student started studying, compared with the latest score after.
function comparison(quizzes, studiedSince) {
  if (!studiedSince) return { before: null, after: null, change: null };
  const before = [...quizzes].reverse().find((q) => String(q.attemptedAt) < studiedSince)?.accuracy ?? null;
  const after = [...quizzes].reverse().find((q) => String(q.attemptedAt) > studiedSince)?.accuracy ?? null;
  return { before, after, change: before !== null && after !== null ? after - before : null };
}

/**
 * subtopics: [{id, name, hasQuestions, extra: [admin-approved resources]}]
 * attempts: all of the student's quizzes [{id, attemptedAt, results, analysis}]
 * sessionId: the quiz being viewed; progress: Map(subtopicId -> Map(resourceId -> {startedAt, completedAt}))
 */
async function recommend({ subtopics, attempts, sessionId, progress, verify }) {
  const topics = await Promise.all(subtopics.map(async (subtopic) => {
    const quizzes = quizzesFor(attempts, subtopic.id);
    if (!quizzes.length) return null;
    const latest = quizzes[quizzes.length - 1];
    const gaps = gapsFrom(latest.results);
    const priority = priorityFor(latest.accuracy);
    const targetLevel = targetLevelFor(latest.accuracy);
    const mine = progress.get(subtopic.id) || new Map();

    const candidates = [...resourcesFor(subtopic.name), ...(subtopic.extra || [])];
    const ranked = rank(candidates, gaps, targetLevel);
    const picks = [];
    const missing = [];
    let rejected = 0;
    for (const slot of SLOTS) {
      const ofType = ranked.filter((r) => slot.types.includes(r.resource.type) && r.resource.id !== 'lk-textbooks');
      const result = await pickVerified(ofType, slot.limit, verify);
      rejected += result.rejected;
      if (!result.chosen.length && slot.kind !== 'interactive') missing.push(slot.kind);
      picks.push(...result.chosen);
    }
    // Every missed concept gets a resource when a working one exists, even if the slots are full.
    for (const gap of gaps) {
      const isPicked = (r) => picks.some((p) => p.resource.id === r.resource.id);
      if (picks.some((p) => p.resource.concepts.includes(gap.concept))) continue;
      const extra = await pickVerified(ranked.filter((r) => r.matches.includes(gap.concept) && !isPicked(r)), 1, verify);
      picks.push(...extra.chosen);
    }
    // The official textbook page, plus anything the student already used.
    const keep = candidates.filter((r) => (r.id === 'lk-textbooks' || mine.has(r.id)) && !picks.some((p) => p.resource.id === r.id));
    const kept = await pickVerified(keep.map((resource) => ({ resource, matches: matchesFor(resource, gaps) })), keep.length, verify);
    picks.push(...kept.chosen);

    const cards = picks.map(toCard);
    if (subtopic.hasQuestions) {
      cards.push({
        id: PRACTICE_ID, type: 'practice', title: null, provider: 'EduPath LK', url: null, content: null,
        thumbnail: null, description: null, level: targetLevel, minutes: 15,
        matches: gaps.map((g) => g.concept).slice(0, 3), practiceDifficulty: PRACTICE_LEVEL[targetLevel],
      });
    }
    const resources = cards.map((c) => withProgress(c, mine, quizzes));

    const studied = resources.filter((r) => r.completedAt && r.id !== PRACTICE_ID).map((r) => r.completedAt).sort()[0] || null;
    const done = resources.filter((r) => r.completedAt).length;
    const covered = new Set(candidates.filter((r) => resources.some((c) => c.id === r.id)).flatMap((r) => r.concepts));
    const mastery = latest.mastery ?? latest.accuracy;

    return {
      subtopicId: subtopic.id,
      name: subtopic.name,
      priority,
      targetLevel,
      accuracy: latest.accuracy,
      correct: latest.correct,
      total: latest.total,
      mastery,
      fromNewerQuiz: latest.id !== sessionId,
      urgency: Math.round((100 - latest.accuracy) * 0.7 + (100 - mastery) * 0.3),
      gaps: gaps.map((g) => ({ ...g, covered: covered.has(g.concept) })),
      resources,
      missing,
      unverifiedHidden: rejected + kept.rejected,
      plan: studyPlan(resources, quizzes, studied),
      progress: {
        done,
        total: resources.length,
        percent: percent(done, resources.length) ?? 0,
        studiedSince: studied,
        ...comparison(quizzes, studied),
        scores: quizzes.slice(-6).map((q) => ({ attemptedAt: q.attemptedAt, accuracy: q.accuracy })),
      },
    };
  }));

  return topics
    .filter(Boolean)
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.urgency - a.urgency || a.name.localeCompare(b.name));
}

module.exports = { recommend, rank, gapsFrom, quizzesFor, PRACTICE_ID };
