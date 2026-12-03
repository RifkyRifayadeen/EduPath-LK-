// Admin analytics: turns database records into the numbers behind the dashboard charts.
// No database access happens here, so every calculation can be checked against known data.

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const PASS_MARK = 35; // O/L simple pass (S). The bands match the student Predictions page.
const SCORE_BANDS = [
  { key: 'W', min: 0, range: 'below 35%' },
  { key: 'S', min: 35, range: '35–54%' },
  { key: 'C', min: 55, range: '55–64%' },
  { key: 'B', min: 65, range: '65–74%' },
  { key: 'A', min: 75, range: '75% or more' },
];

const GRADES = ['Grade 10', 'Grade 11'];
const NO_GRADE = 'Not set';
const UNKNOWN_SUBJECT = 'unknown';

const INTERVALS = ['hour', 'day', 'week', 'month'];
const MAX_DAYS = 1096;
const MIN_TOPIC_ANSWERS = 3;
const WEAK_TOPIC_COUNT = 8;

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });
const dayText = (ms) => new Date(ms).toISOString().slice(0, 10);

function parseDay(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(text || ''))) return null;
  const ms = Date.parse(`${text}T00:00:00Z`);
  return Number.isNaN(ms) || dayText(ms) !== text ? null : ms;
}

function defaultInterval(days) {
  if (days === 1) return 'hour';
  if (days <= 45) return 'day';
  if (days <= 200) return 'week';
  return 'month';
}

// Reads ?from&to&interval&tz. `from` and `to` are calendar days where the admin is;
// `tz` is how many minutes that place is ahead of UTC (Sri Lanka = 330).
function parseRange(query = {}) {
  const offset = query.tz === undefined || query.tz === '' ? 330 : Number(query.tz);
  if (!Number.isInteger(offset) || Math.abs(offset) > 14 * 60) throw badRequest('tz must be the time zone offset in minutes.');
  const first = parseDay(query.from);
  const last = parseDay(query.to);
  if (first === null || last === null) throw badRequest('from and to must be dates such as 2026-12-31.');
  if (first > last) throw badRequest('The start date is after the end date.');
  const days = (last - first) / DAY + 1;
  if (days > MAX_DAYS) throw badRequest('Please choose a range of 3 years or less.');
  const interval = !query.interval || query.interval === 'auto' ? defaultInterval(days) : query.interval;
  if (!INTERVALS.includes(interval)) throw badRequest('interval must be hour, day, week or month.');
  if (interval === 'hour' && days > 2) throw badRequest('Hourly grouping works for ranges of up to 2 days.');
  const start = first - offset * 60000; // the moment the first day begins
  const end = last + DAY - offset * 60000; // the moment after the last day ends
  return { from: query.from, to: query.to, days, interval, offset, start, end, previousStart: start - days * DAY };
}

// The start of the hour/day/week/month that holds a time on the admin's local clock.
function bucketStart(local, interval) {
  if (interval === 'hour') return Math.floor(local / HOUR) * HOUR;
  const day = Math.floor(local / DAY) * DAY;
  if (interval === 'week') return day - ((new Date(day).getUTCDay() + 6) % 7) * DAY; // weeks start on Monday
  if (interval === 'month') {
    const date = new Date(day);
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  }
  return day;
}

function nextBucket(start, interval) {
  if (interval === 'hour') return start + HOUR;
  if (interval === 'week') return start + 7 * DAY;
  if (interval === 'month') {
    const date = new Date(start);
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  }
  return start + DAY;
}

// Every bucket in the range, including empty ones. The first and last may be cut short by the range.
function makeBuckets(range) {
  const shift = range.offset * 60000;
  const first = range.start + shift;
  const after = range.end + shift;
  const buckets = [];
  for (let key = bucketStart(first, range.interval); key < after; key = nextBucket(key, range.interval)) {
    const begin = Math.max(key, first);
    buckets.push({
      key,
      begins: begin - shift,
      from: dayText(begin),
      to: dayText(Math.min(nextBucket(key, range.interval), after) - 1),
      hour: range.interval === 'hour' ? new Date(key).getUTCHours() : null,
    });
  }
  return buckets;
}

// Students can edit their grade as free text ("Grade 11", "11", "11A"...).
function normaliseGrade(value) {
  const match = String(value ?? '').match(/(?<!\d)(10|11)(?!\d)/);
  return match ? `Grade ${match[1]}` : NO_GRADE;
}

// One saved quiz attempt, in the current or the older format.
function toAttempt(record, lookups) {
  const at = Date.parse(record.attemptedAt);
  const score = Number(record.accuracy);
  if (Number.isNaN(at) || record.accuracy === null || !Number.isFinite(score)) return null;
  const results = Array.isArray(record.results) ? record.results : null;
  const answers = Array.isArray(record.answers) ? record.answers : null;
  const questions = results ? results.length : answers ? answers.length : Number(record.total) || 0;
  let topics = [];
  if (results) {
    topics = results.map((r) => ({ id: r.subtopicId || record.subtopicId, answered: 1, correct: r.correct ? 1 : 0 }));
  } else if (record.subtopicId && questions) {
    const correct = Math.min(Math.max(Number(record.score) || 0, 0), questions);
    topics = [{ id: record.subtopicId, answered: questions, correct }];
  }
  return {
    userId: record.userId,
    at,
    accuracy: Math.min(Math.max(score, 0), 100),
    subjectId: lookups.subjectId(record),
    questions,
    topics: topics.filter((t) => t.id),
  };
}

const sum = (values) => values.reduce((total, v) => total + v, 0);
const average = (values) => (values.length ? Math.round(sum(values) / values.length) : null);
// Multiplying before dividing keeps exact halves exact (23 of 40 is 57.5, so 58).
const percentOf = (part, whole) => (whole ? Math.round((part * 100) / whole) : null);

// The measures shown everywhere, for any set of attempts. Scores are null when there are none.
function measure(attempts) {
  const passed = attempts.filter((a) => a.accuracy >= PASS_MARK).length;
  return {
    quizzes: attempts.length,
    questionsAnswered: sum(attempts.map((a) => a.questions)),
    activeStudents: new Set(attempts.map((a) => a.userId)).size,
    averageScore: average(attempts.map((a) => a.accuracy)),
    passRate: percentOf(passed, attempts.length),
  };
}

function groupBy(list, keyOf) {
  const groups = new Map();
  for (const item of list) {
    const key = keyOf(item);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

const bandOf = (accuracy) => [...SCORE_BANDS].reverse().find((band) => accuracy >= band.min).key;

function buildAnalytics({ range, now = Date.now(), students, attempts, quizzes, drafts, subjects, topics, subtopics }) {
  const shift = range.offset * 60000;
  const byId = (list) => new Map(list.map((item) => [item.id, item]));
  const subjectById = byId(subjects);
  const topicById = byId(topics);
  const subtopicById = byId(subtopics);
  const quizById = byId(quizzes);

  // Which subject a record belongs to, even when it only names a quiz or a sub-topic.
  const subjectIdOf = (record) => {
    const candidates = [
      record.subjectId,
      quizById.get(record.quizId)?.subjectId,
      subtopicById.get(record.subtopicId)?.subjectId,
    ];
    return candidates.find((id) => subjectById.has(id)) || UNKNOWN_SUBJECT;
  };

  const people = new Map(students.map((s) => [s.id, { grade: normaliseGrade(s.grade), joined: Date.parse(s.createdAt) }]));

  // Only quizzes taken by current student accounts are counted.
  const counted = attempts
    .map((record) => toAttempt(record, { subjectId: subjectIdOf }))
    .filter((a) => a && people.has(a.userId));
  const between = (from, to) => counted.filter((a) => a.at >= from && a.at < to);
  const current = between(range.start, range.end);
  const previous = between(range.previousStart, range.start);
  const joinedBetween = (from, to) => [...people.values()].filter((p) => p.joined >= from && p.joined < to);
  const joined = joinedBetween(range.start, range.end);

  const attemptsByBucket = groupBy(current, (a) => bucketStart(a.at + shift, range.interval));
  const joinsByBucket = groupBy(joined, (p) => bucketStart(p.joined + shift, range.interval));
  const trend = makeBuckets(range).map(({ key, begins, ...bucket }) => {
    // Time that has not happened yet is left blank instead of being drawn as zero.
    if (begins > now) {
      return { ...bucket, quizzes: null, questionsAnswered: null, activeStudents: null, averageScore: null, passRate: null, newStudents: null };
    }
    return { ...bucket, ...measure(attemptsByBucket.get(key) || []), newStudents: (joinsByBucket.get(key) || []).length };
  });

  const bandCounts = groupBy(current, (a) => bandOf(a.accuracy));
  const scoreBands = SCORE_BANDS.map(({ key, range: scores }) => ({ key, range: scores, count: (bandCounts.get(key) || []).length }));

  const gradeOf = (attempt) => people.get(attempt.userId).grade;
  const hasNoGrade = [...people.values()].some((p) => p.grade === NO_GRADE);
  const grades = [...GRADES, ...(hasNoGrade ? [NO_GRADE] : [])].map((grade) => ({
    grade,
    students: [...people.values()].filter((p) => p.grade === grade).length,
    ...measure(current.filter((a) => gradeOf(a) === grade)),
  }));

  // The question bank. Approved questions are the ones saved in quizzes; approved AI drafts are
  // copied there, so drafts are only counted while they are waiting or after being rejected.
  const approved = quizzes.flatMap((quiz) => (quiz.questions || []).map((q) => ({
    subjectId: subjectIdOf({ subjectId: quiz.subjectId, subtopicId: quiz.subtopicId }),
    difficulty: String(q.difficulty || '').toLowerCase(),
    fromAi: q.source === 'ai-draft',
  })));
  const draftsWith = (status) => drafts.filter((d) => d.status === status).map((d) => ({ subjectId: subjectIdOf(d) }));
  const pending = draftsWith('pending');
  const rejected = draftsWith('rejected');
  const difficulty = (level) => approved.filter((q) => q.difficulty === level).length;
  const questions = {
    total: approved.length + pending.length + rejected.length,
    approved: approved.length,
    pending: pending.length,
    rejected: rejected.length,
    fromAi: approved.filter((q) => q.fromAi).length,
    byDifficulty: {
      easy: difficulty('easy'),
      medium: difficulty('medium'),
      hard: difficulty('hard'),
      notSet: approved.length - difficulty('easy') - difficulty('medium') - difficulty('hard'),
    },
  };

  const attemptsBySubject = groupBy(current, (a) => a.subjectId);
  const countBySubject = (list) => {
    const groups = groupBy(list, (q) => q.subjectId);
    return (id) => (groups.get(id) || []).length;
  };
  const approvedIn = countBySubject(approved);
  const pendingIn = countBySubject(pending);
  const rejectedIn = countBySubject(rejected);
  const nameCounts = groupBy(subjects, (s) => s.name);
  const subjectList = subjects.map((s) => ({
    id: s.id,
    // Two subjects may share a name (one per grade).
    name: nameCounts.get(s.name).length > 1 && s.grade ? `${s.name} (${s.grade})` : s.name,
  }));
  if (attemptsBySubject.has(UNKNOWN_SUBJECT) || approvedIn(UNKNOWN_SUBJECT) || pendingIn(UNKNOWN_SUBJECT) || rejectedIn(UNKNOWN_SUBJECT)) {
    subjectList.push({ id: UNKNOWN_SUBJECT, name: 'Deleted or unknown subject' });
  }
  const subjectRows = subjectList
    .map(({ id, name }) => {
      const list = attemptsBySubject.get(id) || [];
      return {
        id,
        name,
        ...measure(list),
        scoreByGrade: Object.fromEntries(grades.map(({ grade }) => [grade, average(list.filter((a) => gradeOf(a) === grade).map((a) => a.accuracy))])),
        quizzesByGrade: Object.fromEntries(grades.map(({ grade }) => [grade, list.filter((a) => gradeOf(a) === grade).length])),
        questions: { approved: approvedIn(id), pending: pendingIn(id), rejected: rejectedIn(id) },
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const topicTotals = new Map();
  for (const item of current.flatMap((a) => a.topics)) {
    const total = topicTotals.get(item.id) || { answered: 0, correct: 0 };
    topicTotals.set(item.id, { answered: total.answered + item.answered, correct: total.correct + item.correct });
  }
  const weakTopics = [...topicTotals]
    .filter(([id, total]) => subtopicById.has(id) && total.answered >= MIN_TOPIC_ANSWERS)
    .map(([id, total]) => {
      const subtopic = subtopicById.get(id);
      return {
        id,
        name: subtopic.name,
        topic: topicById.get(subtopic.topicId)?.name || '',
        subject: subjectById.get(subtopic.subjectId)?.name || '',
        ...total,
        percent: percentOf(total.correct, total.answered),
      };
    })
    .sort((a, b) => a.percent - b.percent || b.answered - a.answered || a.name.localeCompare(b.name))
    .slice(0, WEAK_TOPIC_COUNT);

  return {
    generatedAt: new Date(now).toISOString(),
    passMark: PASS_MARK,
    range: {
      from: range.from,
      to: range.to,
      days: range.days,
      interval: range.interval,
      previousFrom: dayText(range.previousStart + shift),
      previousTo: dayText(range.start + shift - 1),
    },
    totalStudents: people.size,
    summary: {
      current: { ...measure(current), newStudents: joined.length },
      previous: { ...measure(previous), newStudents: joinedBetween(range.previousStart, range.start).length },
    },
    trend,
    scoreBands,
    grades,
    subjects: subjectRows,
    questions,
    weakTopics,
    minTopicAnswers: MIN_TOPIC_ANSWERS,
  };
}

module.exports = { parseRange, makeBuckets, bucketStart, normaliseGrade, buildAnalytics, PASS_MARK, SCORE_BANDS };
