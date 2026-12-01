// Stops the same question being saved twice: identical wording, or a close rewording in the same topic.

const STOP_WORDS = new Set(('a an the of in on at to for is are was were be been being which what who whom whose where when why how '
  + 'do does did this that these those it its and or but with from by as into following statement statements correct true best most '
  + 'likely would could should can will one used').split(' '));
const NEGATIONS = ['not', 'no', 'never', 'except', 'cannot'];

// Lower case without sentence punctuation. Maths signs and decimals are kept, because they change the question.
const normalise = (value) => String(value || '').toLowerCase()
  .replace(/["'“”‘’?!;:]/g, ' ')
  .replace(/[,.](?=\s|$)/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const stem = (word) => {
  const cut = word.replace(/(ing|ed|es|s)$/, '');
  return (cut.length >= 3 ? cut : word).replace(/e$/, '');
};

const words = (value) => new Set(normalise(value).split(/[^\p{L}\p{M}\p{N}]+/u)
  .filter((w) => w && !STOP_WORDS.has(w)).map(stem));

// Numbers and maths signs in order: "x² - 3x - 54" and "x² + 3x - 54" are different questions.
const mathSignature = (value) => (normalise(value).match(/\d+(?:\.\d+)?|[+\-−×÷=<>^²³√%°]|\//g) || []).join(' ');
const negated = (value) => NEGATIONS.some((n) => new RegExp(`\\b${n}\\b`).test(normalise(value)));
const answerOf = (q) => normalise(q.options?.[q.correctAnswer]);
const optionSet = (q) => (q.options || []).map(normalise).sort().join('|');

function similarity(a, b) {
  const x = words(a);
  const y = words(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  const total = new Set([...x, ...y]).size;
  return total ? shared / total : 0;
}

// Is `candidate` a repeat of `other`? sameTopic: both belong to the same sub-topic.
function isDuplicate(candidate, other, sameTopic) {
  if (normalise(candidate.question) === normalise(other.question)) {
    // The same general wording may be used in two topics with different options.
    return sameTopic || optionSet(candidate) === optionSet(other);
  }
  if (!sameTopic) return false;
  if (mathSignature(candidate.question) !== mathSignature(other.question)) return false;
  if (negated(candidate.question) !== negated(other.question)) return false;
  const score = similarity(candidate.question, other.question);
  const sameAnswer = answerOf(candidate) !== '' && answerOf(candidate) === answerOf(other);
  return score >= 0.8 || (sameAnswer && score >= 0.6);
}

// others: [{question, options, correctAnswer, subtopicId}] -> the first repeat, or null.
function findDuplicate(candidate, subtopicId, others) {
  return others.find((other) => isDuplicate(candidate, other, other.subtopicId === subtopicId)) || null;
}

module.exports = { findDuplicate, isDuplicate, normalise, words, similarity };
