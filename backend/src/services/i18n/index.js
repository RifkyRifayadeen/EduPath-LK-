// Tamil and Sinhala versions of quiz questions. A translation comes from, in this order:
//  1. the question itself (q.translations, saved when an AI draft is approved or by an admin),
//  2. the checked translation files for the question bank (./bank),
//  3. the sentence rules for generated Maths and Physics questions (./generated).
// Options are always returned in the same order as the English ones, so the correct
// answer index is the same in every language.

const crypto = require('crypto');
const { bank } = require('../../db/question_bank');
const { translateGenerated } = require('./generated');

const LANGS = ['si', 'ta'];
const SCRIPTS = { si: /[඀-෿]/, ta: /[஀-௿]/ };

const clean = (text) => String(text ?? '').trim().replace(/\s+/g, ' ');
const hash = (value) => crypto.createHash('sha1').update(JSON.stringify(value)).digest('hex').slice(0, 16);

// Identify the English text a saved translation was written for. If an admin later changes
// the English, the old translation no longer matches and is not shown.
const fingerprint = (q) => hash([clean(q.question), ...q.options.map(clean)]);
const explanationFingerprint = (q) => (q.explanation ? hash(clean(q.explanation)) : null);

// ---------- translation files ----------

const files = { ...require('./bank/biology'), ...require('./bank/history'), ...require('./bank/maths') };
const english = new Map(); // question text -> {options: correct answer first, explanation}
for (const list of Object.values(bank)) {
  for (const q of list) english.set(clean(q.question), { options: [q.correct, ...q.wrong], explanation: q.explanation });
}
const fileEntries = new Map();
for (const [question, entry] of Object.entries(files)) {
  const source = entry.en || english.get(clean(question));
  if (source) fileEntries.set(clean(question), { ...entry, source });
}

function fromFiles(q, lang) {
  const entry = fileEntries.get(clean(q.question));
  if (!entry || !entry[lang]) return null;
  const [question, options, explanation] = entry[lang];
  // Match by option text: the database stores the options in its own order.
  const positions = q.options.map((o) => entry.source.options.map(clean).indexOf(clean(o)));
  if (positions.includes(-1) || new Set(positions).size !== positions.length) return null;
  const sameExplanation = q.explanation && clean(q.explanation) === clean(entry.source.explanation);
  return {
    question,
    options: positions.map((i) => options[i]),
    explanation: (sameExplanation && explanation) || null,
  };
}

// ---------- translations saved on the question ----------

function saved(q, lang) {
  const t = q.translations?.[lang];
  if (!t || t.source !== fingerprint(q) || !clean(t.question)) return null;
  if (!Array.isArray(t.options) || t.options.length !== q.options.length || !t.options.every(clean)) return null;
  const explanationMatches = t.explanationSource && t.explanationSource === explanationFingerprint(q);
  return {
    question: t.question,
    options: t.options,
    explanation: (explanationMatches && t.explanation) || null,
    concept: t.concept || null,
  };
}

// A translation sent by the admin's browser, reduced to the known text fields.
function readTranslation(value) {
  const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  return {
    question: text(value?.question, 900),
    options: (Array.isArray(value?.options) ? value.options : []).slice(0, 8).map((o) => text(o, 300)),
    explanation: text(value?.explanation, 1200),
    concept: text(value?.concept, 160),
  };
}

// The form in which a translation is stored on a question.
function stamp(q, { question, options, explanation, concept }) {
  return {
    question: clean(question),
    options: options.map(clean),
    explanation: q.explanation && clean(explanation) ? clean(explanation) : null,
    concept: clean(concept) || null,
    source: fingerprint(q),
    explanationSource: q.explanation && clean(explanation) ? explanationFingerprint(q) : null,
  };
}

// Is this text usable as the translation of an English text? Maths-only strings need no script.
const needsScript = (text) => /[A-Za-z]{3}/.test(text);

// Problems with a translation typed or pasted by someone, as readable sentences.
function translationProblems(q, t, lang) {
  const name = lang === 'ta' ? 'Tamil' : 'Sinhala';
  const other = SCRIPTS[lang === 'ta' ? 'si' : 'ta'];
  if (!t || !clean(t.question)) return [`${name} question is missing`];
  const problems = [];
  const options = Array.isArray(t.options) ? t.options : [];
  if (options.length !== q.options.length || !options.every(clean)) problems.push(`${name} needs all ${q.options.length} options`);
  else if (new Set(options.map(clean)).size !== options.length) problems.push(`${name} options must be different from each other`);
  if (!SCRIPTS[lang].test(t.question) && needsScript(q.question)) problems.push(`${name} question is not written in ${name}`);
  if (q.explanation && !clean(t.explanation)) problems.push(`${name} explanation is missing`);
  // The other language's letters are only right where the English question itself uses them
  // (for example a Tamil language question that quotes Tamil words).
  const quoted = other.test([q.question, ...q.options, q.explanation].join(' '));
  if (!quoted && [t.question, ...options, t.explanation, t.concept].some((text) => other.test(String(text ?? '')))) {
    problems.push(`${name} text contains letters from the wrong script`);
  }
  return problems;
}

// {si?, ta?} for a question {question, options, explanation, translations?}, or null.
function translationsFor(q) {
  if (!q?.question || !Array.isArray(q.options)) return null;
  const result = {};
  for (const lang of LANGS) {
    const found = [saved(q, lang), fromFiles(q, lang), translateGenerated(q, lang)].filter(Boolean);
    if (!found.length) continue;
    const [first] = found;
    result[lang] = {
      question: first.question,
      options: first.options,
      explanation: found.find((t) => t.explanation)?.explanation || null,
      concept: first.concept || null,
    };
  }
  return Object.keys(result).length ? result : null;
}

module.exports = { LANGS, translationsFor, translationProblems, readTranslation, stamp, fingerprint };
