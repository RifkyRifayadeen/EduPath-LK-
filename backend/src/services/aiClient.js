// Thin client that hands quiz results off to the separate Python AI service
// (see /ai-engine). The Node API never runs the weakness/priority logic itself.

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

async function notifyAiEngine(payload) {
  try {
    const res = await fetch(`${AI_SERVICE_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, error: `AI service responded ${res.status}` };
    return { ok: true, data: await res.json() };
  } catch (err) {
    // AI service not running yet — quiz attempt is still saved, just not re-analyzed.
    console.warn('AI service unreachable:', err.message);
    return { ok: false, error: err.message };
  }
}

module.exports = { notifyAiEngine, AI_SERVICE_URL };
