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

// Full quiz analysis (scores, topics, gaps, study plan) computed by the AI engine.
async function analyzeAttempt(payload) {
  try {
    const res = await fetch(`${AI_SERVICE_URL}/analyze-attempt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      console.warn('AI analysis failed:', res.status);
      return { ok: false, error: `AI service responded ${res.status}` };
    }
    return { ok: true, data: await res.json() };
  } catch (err) {
    console.warn('AI service unreachable:', err.message);
    return { ok: false, error: err.message };
  }
}

module.exports = { notifyAiEngine, analyzeAttempt, AI_SERVICE_URL };
