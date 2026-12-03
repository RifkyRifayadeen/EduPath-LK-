// Reads the questions out of an AI's answer and checks each one. Never trusts the AI:
// every question is checked here, then reviewed by an admin before students can see it.

const { LANGS, translationProblems } = require('../i18n');

const LIMITS = { reply: 200000, items: 50, question: 600, option: 200, concept: 120, explanation: 800, point: 600 };
// Sinhala and Tamil need more characters than English for the same text.
const TRANSLATED_LIMITS = { question: 900, option: 300, concept: 160, explanation: 1200 };
const SKILLS = { recall: 'recall', application: 'application', reasoning: 'reasoning', 'problem solving': 'application', 'critical thinking': 'reasoning' };

// The quiz shuffles the options, so options that point at other options would break.
const BROKEN_WHEN_SHUFFLED = [
  /\b(all|none|both|either|neither) of (the )?(above|below|these)\b/i,
  /\b(all|none) of the (options|answers)\b/i,
  /^(both\s+)?\(?[a-d]\)?\s*(and|&|or)\s*\(?[a-d]\)?(\s+only)?\.?$/i,
  /^(only\s+)?\(?[a-d]\)?\s+only\.?$/i,
];

const text = (value, max) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, max + 1) : '');
const plain = (value) => String(value).toLowerCase().replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();

// Finds the matching "]" for the "[" at start, ignoring brackets inside strings.
function closingBracket(source, start) {
  let depth = 0;
  let inString = false;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

function tryParse(candidate) {
  try { return JSON.parse(candidate); } catch { /* try small repairs below */ }
  try {
    return JSON.parse(candidate.replace(/[“”]/g, '"').replace(/,(\s*[}\]])/g, '$1'));
  } catch { return undefined; }
}

const looksLikeQuestions = (value) => Array.isArray(value) && value.some((v) => v && typeof v === 'object' && ('question' in v));

// The first list of questions in the text: a code block first, then any [...] in the text.
function findQuestionList(reply) {
  const blocks = [...reply.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)].map((m) => m[1]);
  for (const source of [...blocks, reply]) {
    const whole = tryParse(source.trim());
    if (looksLikeQuestions(whole)) return whole;
    if (looksLikeQuestions(whole?.questions)) return whole.questions;
    for (let start = source.indexOf('['); start >= 0; start = source.indexOf('[', start + 1)) {
      const end = closingBracket(source, start);
      if (end < 0) continue;
      const value = tryParse(source.slice(start, end + 1));
      if (looksLikeQuestions(value)) return value;
    }
  }
  return null;
}

// Removes "A) ", "B. " ... labels, only when every option has its own matching letter.
function stripLabels(options) {
  const label = (i) => new RegExp(`^\\(?${'ABCDEF'[i]}\\s*[).:]\\s+`, 'i');
  return options.length > 1 && options.every((o, i) => label(i).test(o)) ? options.map((o, i) => o.replace(label(i), '').trim()) : options;
}

// The AI is asked for the exact text of the right option; a letter A-D is also accepted.
function answerIndex(answer, options, rawOptions) {
  if (typeof answer !== 'string') return null;
  const wanted = plain(answer);
  for (const list of [options, rawOptions]) {
    const matches = list.map((o, i) => (plain(o) === wanted ? i : -1)).filter((i) => i >= 0);
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) return null;
  }
  const letter = answer.trim().match(/^(?:option\s+|answer\s+)?\(?([a-d])\)?\s*[.)]?$/i)?.[1];
  const index = letter ? 'abcd'.indexOf(letter.toLowerCase()) : -1;
  return index >= 0 && index < options.length ? index : null;
}

const optionList = (item) => {
  const raw = item.options ?? item.choices;
  if (raw && !Array.isArray(raw) && typeof raw === 'object') return Object.keys(raw).sort().map((k) => raw[k]);
  return Array.isArray(raw) ? raw : [];
};

// One language of an item, with its options in the order the AI gave them (the English order).
function toTranslation(value) {
  if (!value || typeof value !== 'object') return null;
  const cut = (v, max) => text(v, max).slice(0, max);
  return {
    question: cut(value.question, TRANSLATED_LIMITS.question).replace(/^\d{1,2}\s*[).:]\s+/, ''),
    options: stripLabels(optionList(value).slice(0, 8).map((o) => cut(o, TRANSLATED_LIMITS.option))),
    explanation: cut(value.explanation, TRANSLATED_LIMITS.explanation),
    concept: cut(value.concept, TRANSLATED_LIMITS.concept),
  };
}

function toDraft(item) {
  const rawOptions = optionList(item).slice(0, 8).map((o) => text(o, LIMITS.option));
  const options = stripLabels(rawOptions);
  const difficulty = text(item.difficulty, 20).toLowerCase();
  return {
    question: text(item.question, LIMITS.question).replace(/^(?:q(?:uestion)?\s*)?\d{1,2}\s*[).:]\s+/i, ''),
    options,
    correctAnswer: answerIndex(item.answer ?? item.correct_answer ?? item.correctAnswer, options, rawOptions),
    difficulty: ['medium', 'hard'].includes(difficulty) ? difficulty : null,
    skill: SKILLS[text(item.skill, 30).toLowerCase()] || 'recall',
    concept: text(item.concept, LIMITS.concept).slice(0, LIMITS.concept),
    explanation: text(item.explanation, LIMITS.explanation).slice(0, LIMITS.explanation),
    syllabusPoint: text(item.syllabus_point ?? item.syllabusPoint, LIMITS.point).slice(0, LIMITS.point),
    translations: Object.fromEntries(LANGS.map((lang) => [lang, toTranslation(item[lang] ?? item.translations?.[lang])])),
  };
}

// Reasons a question can't be approved yet. An empty list means it passes the checks.
function checkQuestion(q) {
  const problems = [];
  if (!q.question || q.question.length < 8) problems.push('The question text is missing or too short.');
  else if (q.question.length > LIMITS.question) problems.push(`The question is longer than ${LIMITS.question} characters.`);
  const options = Array.isArray(q.options) ? q.options : [];
  if (options.length !== 4 || options.some((o) => !o || !String(o).trim())) problems.push('It needs exactly 4 options, all filled in.');
  else {
    if (new Set(options.map(plain)).size !== 4) problems.push('Two options are the same.');
    if (options.some((o) => o.length > LIMITS.option)) problems.push(`An option is longer than ${LIMITS.option} characters.`);
    if (options.some((o) => BROKEN_WHEN_SHUFFLED.some((pattern) => pattern.test(o.trim())))) {
      problems.push('Options like "All of the above" or "A and B" break because the quiz shuffles options.');
    }
  }
  if (!Number.isInteger(q.correctAnswer) || q.correctAnswer < 0 || q.correctAnswer > 3) problems.push('Choose the one correct answer.');
  if (!['medium', 'hard'].includes(q.difficulty)) problems.push('The level must be Medium or Hard.');
  // Students can choose Sinhala or Tamil, so a question needs both before they see it.
  if (q.question && options.length === 4) {
    for (const lang of LANGS) problems.push(...translationProblems(q, q.translations?.[lang], lang).map((p) => `${p}.`));
  }
  return problems;
}

// reply -> { items: [draft], skipped: number } or { error: message }
function parseReply(reply) {
  if (typeof reply !== 'string' || !reply.trim()) return { error: 'Paste the AI’s answer first.' };
  if (reply.length > LIMITS.reply) return { error: 'The pasted text is too long.' };
  const list = findQuestionList(reply);
  if (!list) {
    return { error: 'No questions were found. Copy the whole code box from the AI’s answer, starting with [ and ending with ].' };
  }
  const items = list.slice(0, LIMITS.items).filter((v) => v && typeof v === 'object').map(toDraft).filter((q) => q.question);
  return { items, skipped: list.length - items.length };
}

module.exports = { parseReply, checkQuestion, plain, LIMITS };
