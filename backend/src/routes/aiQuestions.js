// Admin only: AI-drafted quiz questions with human review.
// Drafts live in "questionDrafts", which students can never read. Only approved questions are
// copied into the normal "quizzes" collection that the student quiz already uses.
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const FormData = require('form-data');
const { db } = require('../db/firestore');
const { readAll } = require('../services/catalog');
const { requireAdmin } = require('../middleware/auth');
const { AI_SERVICE_URL } = require('../services/aiClient');
const { aiStatus, getProvider } = require('../services/aiQuestions');
const { parseReply, checkQuestion, LIMITS } = require('../services/aiQuestions/parseReply');
const { findDuplicate, normalise } = require('../services/aiQuestions/duplicates');
const { selectExcerpt, syllabusMatch } = require('../services/aiQuestions/syllabus');
const { LANGS, stamp, readTranslation } = require('../services/i18n');

const router = express.Router();
const drafts = db.collection('questionDrafts');
const syllabusStore = db.collection('syllabusContent');
const quizzes = db.collection('quizzes');

const GRADES = ['Grade 10', 'Grade 11'];
const COUNTS = [5, 10, 15];
const SKILLS = ['recall', 'application', 'reasoning'];
const MAX_POINTS = 20000;
const MAX_AVOID = 60;

const docs = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const savedQuestions = (quizDocs) => quizDocs.flatMap((quiz) => (quiz.questions || []).map((q) => ({ ...q, subtopicId: quiz.subtopicId })));
const byCreation = (a, b) => String(a.createdAt).localeCompare(String(b.createdAt)) || (a.position || 0) - (b.position || 0);

router.use(requireAdmin);

// GET /api/admin/ai-questions/status -> whether the module is switched on
router.get('/status', (req, res) => res.json(aiStatus()));

router.use((req, res, next) => (aiStatus().enabled ? next() : res.status(403).json({ error: 'AI questions are turned off.' })));

router.param('id', (req, res, next, id) => (/^[\w-]{1,100}$/.test(id) ? next() : res.status(404).json({ error: 'Not found' })));

async function loadTopic(subtopicId) {
  const subtopicDoc = await db.collection('subtopics').doc(subtopicId).get();
  if (!subtopicDoc.exists) return null;
  const subtopic = subtopicDoc.data();
  const topicDoc = await db.collection('topics').doc(subtopic.topicId).get();
  const subjectId = subtopic.subjectId || topicDoc.data()?.subjectId;
  const subjectDoc = await db.collection('subjects').doc(subjectId).get();
  return {
    subtopic: { id: subtopicId, name: subtopic.name },
    topic: { id: subtopic.topicId, name: topicDoc.data()?.name || '' },
    subject: { id: subjectId, name: subjectDoc.data()?.name || '', grade: subjectDoc.data()?.grade || null },
  };
}

// Middleware for /topics/:id routes: finds the sub-topic with its unit and subject.
async function withTopic(req, res, next) {
  try {
    req.topicData = await loadTopic(req.params.id);
    if (!req.topicData) return res.status(404).json({ error: 'Topic not found' });
    return next();
  } catch (err) { return next(err); }
}

const readContent = async (subtopicId) => (await syllabusStore.doc(subtopicId).get()).data() || {};
const contentText = (content) => [content.learningPoints, content.pdfText].filter(Boolean).join('\n');

const contentView = (content) => ({
  learningPoints: content.learningPoints || '',
  pdf: content.pdfText
    ? {
      name: content.pdfName, pages: content.pdfPages, chars: content.pdfChars, truncated: Boolean(content.pdfTruncated),
      preview: content.pdfText.slice(0, 600),
    }
    : null,
  updatedAt: content.updatedAt || null,
});

async function saveContent(subtopicId, userId, changes) {
  const content = { ...(await readContent(subtopicId)), ...changes, subtopicId, updatedAt: new Date().toISOString(), updatedBy: userId };
  await syllabusStore.doc(subtopicId).set(content);
  return content;
}

// What the admin sees: the draft plus everything the automatic checks found.
function draftView(draft, saved, earlierDrafts, content) {
  const inSaved = findDuplicate(draft, draft.subtopicId, saved);
  const inDrafts = !inSaved && findDuplicate(draft, draft.subtopicId, earlierDrafts);
  return {
    id: draft.id,
    grade: draft.grade,
    question: draft.question,
    options: draft.options,
    correctAnswer: draft.correctAnswer,
    difficulty: draft.difficulty,
    skill: draft.skill,
    concept: draft.concept,
    explanation: draft.explanation,
    syllabusPoint: draft.syllabusPoint,
    translations: draft.translations || {},
    syllabusMatch: syllabusMatch(draft.syllabusPoint, contentText(content)),
    problems: checkQuestion(draft),
    duplicate: inSaved ? { where: 'saved', question: inSaved.question } : inDrafts ? { where: 'draft', question: inDrafts.question } : null,
  };
}

// GET /topics/:id -> syllabus content, number of saved questions and drafts waiting for review
router.get('/topics/:id', withTopic, async (req, res, next) => {
  try {
    const subtopicId = req.params.id;
    const [content, quizSnap, draftSnap] = await Promise.all([
      readContent(subtopicId), readAll('quizzes'), drafts.where('subtopicId', '==', subtopicId).get(),
    ]);
    const saved = savedQuestions(docs(quizSnap));
    const all = docs(draftSnap).sort(byCreation);
    const pending = all.filter((d) => d.status === 'pending');
    res.json({
      ...req.topicData,
      content: contentView(content),
      savedCount: saved.filter((q) => q.subtopicId === subtopicId).length,
      approvedCount: all.filter((d) => d.status === 'approved').length,
      rejectedCount: all.filter((d) => d.status === 'rejected').length,
      drafts: pending.map((draft, i) => draftView(draft, saved, pending.slice(0, i), content)),
    });
  } catch (err) { next(err); }
});

router.put('/topics/:id/content', withTopic, async (req, res, next) => {
  try {
    const { learningPoints } = req.body || {};
    if (typeof learningPoints !== 'string' || learningPoints.length > MAX_POINTS) {
      return res.status(400).json({ error: `Learning points must be text of at most ${MAX_POINTS} characters.` });
    }
    res.json(contentView(await saveContent(req.params.id, req.user.id, { learningPoints: learningPoints.trim() })));
  } catch (err) { next(err); }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => (file.mimetype === 'application/pdf' ? cb(null, true) : cb(new Error('Only PDF files are supported.'))),
});
const pdfUpload = (req, res, next) => upload.single('file')(req, res, (err) => {
  if (!err) return next();
  const tooBig = err.code === 'LIMIT_FILE_SIZE';
  return res.status(tooBig ? 413 : 400).json({ error: tooBig ? 'The PDF is larger than 25 MB.' : err.message });
});

// POST /topics/:id/pdf -> the AI engine reads the PDF's text, which becomes syllabus content
router.post('/topics/:id/pdf', pdfUpload, withTopic, async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Choose a PDF file.' });
    const form = new FormData();
    form.append('file', req.file.buffer, { filename: req.file.originalname, contentType: 'application/pdf' });
    let aiRes;
    try {
      aiRes = await fetch(`${AI_SERVICE_URL}/extract-text`, {
        method: 'POST', body: form.getBuffer(), headers: form.getHeaders(), signal: AbortSignal.timeout(60000),
      });
    } catch {
      return res.status(503).json({ error: 'The AI engine did not respond. Check that it is running, then try again.' });
    }
    const data = await aiRes.json().catch(() => ({}));
    if (!aiRes.ok || typeof data.text !== 'string') {
      return res.status(aiRes.status === 422 ? 422 : 502).json({ error: data.error || 'The AI engine could not read the PDF. Restart the AI engine and try again.' });
    }
    const content = await saveContent(req.params.id, req.user.id, {
      pdfText: data.text, pdfName: String(req.file.originalname).slice(0, 200),
      pdfPages: data.pages, pdfChars: data.chars, pdfTruncated: Boolean(data.truncated),
    });
    res.status(201).json(contentView(content));
  } catch (err) { next(err); }
});

router.delete('/topics/:id/pdf', withTopic, async (req, res, next) => {
  try {
    const content = await saveContent(req.params.id, req.user.id, {
      pdfText: null, pdfName: null, pdfPages: null, pdfChars: null, pdfTruncated: false,
    });
    res.json(contentView(content));
  } catch (err) { next(err); }
});

// POST /topics/:id/prompt {grade, count, mix} -> the instructions to give the AI ("AI Search Questions")
router.post('/topics/:id/prompt', withTopic, async (req, res, next) => {
  try {
    const provider = getProvider();
    const { grade, count, mix } = req.body || {};
    if (!GRADES.includes(grade) || !COUNTS.includes(count) || !provider.mixes.includes(mix)) {
      return res.status(400).json({ error: 'Choose the grade, number of questions and level.' });
    }
    const subtopicId = req.params.id;
    const [content, quizSnap, draftSnap] = await Promise.all([
      readContent(subtopicId), readAll('quizzes'), drafts.where('subtopicId', '==', subtopicId).get(),
    ]);
    if (!content.learningPoints && !content.pdfText) {
      return res.status(400).json({ error: 'Add syllabus content first: learning points or a syllabus PDF.' });
    }
    const { subject, topic, subtopic } = req.topicData;
    const excerpt = selectExcerpt(content.pdfText, `${subtopic.name} ${content.learningPoints || ''}`);
    const existing = [
      ...docs(draftSnap).sort(byCreation).reverse().map((d) => d.question),
      ...savedQuestions(docs(quizSnap)).filter((q) => q.subtopicId === subtopicId).map((q) => q.question),
    ];
    const avoid = [...new Set(existing.map((q) => String(q).replace(/\s+/g, ' ').slice(0, 160)))].slice(0, MAX_AVOID);
    const prompt = provider.buildPrompt({
      grade, subject: subject.name, unit: topic.name, topic: subtopic.name,
      learningPoints: content.learningPoints || '', excerpt: excerpt.text, count, mix, avoid,
    });
    res.json({
      prompt,
      pdf: content.pdfText ? { included: excerpt.text.length, total: content.pdfText.length, matched: excerpt.matched } : null,
      avoided: avoid.length,
    });
  } catch (err) { next(err); }
});

// POST /topics/:id/import {grade, reply} -> checks the AI's answer and keeps the questions as drafts
router.post('/topics/:id/import', withTopic, async (req, res, next) => {
  try {
    const { grade, reply } = req.body || {};
    if (!GRADES.includes(grade)) return res.status(400).json({ error: 'Choose the grade.' });
    const parsed = parseReply(reply);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const subtopicId = req.params.id;
    const waiting = docs(await drafts.where('subtopicId', '==', subtopicId).get()).filter((d) => d.status === 'pending');
    const seen = new Set(waiting.map((d) => normalise(d.question)));
    const fresh = parsed.items.filter((q) => !seen.has(normalise(q.question)) && seen.add(normalise(q.question)));

    const { subject, topic } = req.topicData;
    const createdAt = new Date().toISOString();
    const batch = db.batch();
    fresh.forEach((q, position) => batch.set(drafts.doc(), {
      ...q, subjectId: subject.id, topicId: topic.id, subtopicId, grade,
      status: 'pending', provider: getProvider().id, createdBy: req.user.id, createdAt, position,
    }));
    if (fresh.length) await batch.commit();

    res.status(201).json({ added: fresh.length, alreadyListed: parsed.items.length - fresh.length, unreadable: parsed.skipped });
  } catch (err) { next(err); }
});

// Runs `work` on a draft that is still waiting, inside a transaction, so two clicks can't both act on it.
async function reviewDraft(id, work) {
  const ref = drafts.doc(id);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return { status: 404, error: 'Question not found.' };
    if (snap.data().status !== 'pending') return { status: 409, error: 'This question was already reviewed.' };
    return work(tx, ref, { id, ...snap.data() });
  });
}

const reply = (res, { status, error, ...body }) => res.status(status).json(error ? { error } : body);

const cleanText = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : null);

// PATCH /drafts/:id -> the admin's edits
router.patch('/drafts/:id', async (req, res, next) => {
  try {
    const body = req.body || {};
    const question = cleanText(body.question, LIMITS.question);
    const options = Array.isArray(body.options) && body.options.length === 4 ? body.options.map((o) => cleanText(o, LIMITS.option)) : null;
    const correctAnswer = Number.isInteger(body.correctAnswer) && body.correctAnswer >= 0 && body.correctAnswer < 4 ? body.correctAnswer : null;
    if (question === null || !options || options.includes(null) || !['medium', 'hard'].includes(body.difficulty) || !SKILLS.includes(body.skill)) {
      return res.status(400).json({ error: 'Fill in the question, four options, the level and the skill.' });
    }
    const changes = {
      question, options, correctAnswer, difficulty: body.difficulty, skill: body.skill,
      concept: cleanText(body.concept, LIMITS.concept) || '', explanation: cleanText(body.explanation, LIMITS.explanation) || '',
      editedBy: req.user.id,
    };
    if (body.translations) {
      changes.translations = Object.fromEntries(LANGS.map((lang) => [lang, readTranslation(body.translations[lang])]));
    }
    reply(res, await reviewDraft(req.params.id, (tx, ref) => {
      tx.update(ref, changes);
      return { status: 200, saved: true };
    }));
  } catch (err) { next(err); }
});

// Shuffles the options before saving, so the right answer isn't always in the same place.
function shuffled(options, correctAnswer) {
  const order = options.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { order, options: order.map((i) => options[i]), correctAnswer: order.indexOf(correctAnswer) };
}

// POST /drafts/:id/approve -> check again, refuse repeats, then save to the quiz questions
router.post('/drafts/:id/approve', async (req, res, next) => {
  try {
    reply(res, await reviewDraft(req.params.id, async (tx, ref, draft) => {
      const problems = checkQuestion(draft);
      if (problems.length) return { status: 400, error: `Not saved. ${problems.join(' ')}` };
      // All reads come before the first write, as Firestore transactions require.
      const subtopicDoc = await tx.get(db.collection('subtopics').doc(draft.subtopicId));
      if (!subtopicDoc.exists) return { status: 404, error: 'Not saved: this topic was deleted.' };
      const quizDocs = docs(await tx.get(quizzes));
      const duplicate = findDuplicate(draft, draft.subtopicId, savedQuestions(quizDocs));
      if (duplicate) return { status: 409, error: `Not saved: the quiz already has this question: "${duplicate.question}"` };

      const now = new Date().toISOString();
      const mixed = shuffled(draft.options, draft.correctAnswer);
      const english = { question: draft.question, options: mixed.options, explanation: draft.explanation || '' };
      const entry = {
        question: draft.question,
        options: mixed.options,
        correctAnswer: mixed.correctAnswer,
        // Each translation is reordered exactly like the English options.
        translations: Object.fromEntries(LANGS.map((lang) => {
          const t = draft.translations[lang];
          return [lang, stamp(english, { ...t, options: mixed.order.map((i) => t.options[i]) })];
        })),
        difficulty: draft.difficulty,
        skill: draft.skill,
        concept: draft.concept || subtopicDoc.data().name,
        explanation: draft.explanation || '',
        grade: draft.grade,
        source: 'ai-draft',
        draftId: draft.id,
        approvedBy: req.user.id,
        approvedAt: now,
      };
      const target = quizDocs.filter((q) => q.subtopicId === draft.subtopicId).sort(byCreation)[0];
      const quizRef = target ? quizzes.doc(target.id) : quizzes.doc();
      if (target) tx.update(quizRef, { questions: [...(target.questions || []), entry] });
      else {
        tx.set(quizRef, {
          subjectId: draft.subjectId, topicId: draft.topicId, subtopicId: draft.subtopicId,
          questions: [entry], createdBy: req.user.id, createdAt: now,
        });
      }
      tx.update(ref, { status: 'approved', reviewedBy: req.user.id, reviewedAt: now, quizId: quizRef.id });
      return { status: 200, approved: true, quizId: quizRef.id };
    }));
  } catch (err) { next(err); }
});

router.post('/drafts/:id/reject', async (req, res, next) => {
  try {
    reply(res, await reviewDraft(req.params.id, (tx, ref) => {
      tx.update(ref, { status: 'rejected', reviewedBy: req.user.id, reviewedAt: new Date().toISOString() });
      return { status: 200, rejected: true };
    }));
  } catch (err) { next(err); }
});

module.exports = router;
