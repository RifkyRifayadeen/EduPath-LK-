// Picks the parts of the syllabus PDF that talk about the topic, and checks that a question points back to the syllabus.
const { words } = require('./duplicates');

const CHUNK = 1200;

function chunks(textValue) {
  const parts = [];
  let current = '';
  for (const line of String(textValue).split('\n')) {
    if (current && current.length + line.length > CHUNK) { parts.push(current.trim()); current = ''; }
    for (let i = 0; i < line.length; i += CHUNK) current += `${line.slice(i, i + CHUNK)}\n`;
    if (!line) current += '\n';
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

// -> { text, matched }. matched = false means no part mentions the topic words (only the start is used).
function selectExcerpt(pdfText, keywords, maxChars = 12000) {
  const full = String(pdfText || '').trim();
  if (!full) return { text: '', matched: false };
  const wanted = words(keywords);
  const all = chunks(full);
  const scored = all.map((text, index) => {
    const found = words(text);
    return { index, text, score: [...wanted].filter((w) => found.has(w)).length };
  });
  const matched = scored.filter((c) => c.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);
  if (full.length <= maxChars) return { text: full, matched: matched.length > 0 };
  const picked = [];
  let size = 0;
  for (const chunk of matched.length ? matched : scored) {
    if (size + chunk.text.length > maxChars) continue;
    picked.push(chunk);
    size += chunk.text.length;
  }
  return { text: picked.sort((a, b) => a.index - b.index).map((c) => c.text).join('\n[...]\n'), matched: matched.length > 0 };
}

// Does the sentence the AI says it used really come from the saved syllabus? A warning only, not proof.
function syllabusMatch(point, content) {
  const wanted = [...words(point)];
  if (!wanted.length) return 'none';
  const found = words(content);
  return wanted.filter((w) => found.has(w)).length / wanted.length >= 0.6 ? 'found' : 'not-found';
}

module.exports = { selectExcerpt, syllabusMatch };
