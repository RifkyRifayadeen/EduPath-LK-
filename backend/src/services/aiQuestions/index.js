// The AI question module's on/off switch. In backend/.env:
//   AI_QUESTIONS=off            turns the feature off (the button disappears; saved questions stay)
//   AI_PROVIDER=gemini-website  which helper writes the questions (more can be added in ./providers)
const providers = { 'gemini-website': require('./providers/geminiWebsite') };

function aiStatus(env = process.env) {
  const switchedOn = !['off', 'false', '0', 'no'].includes(String(env.AI_QUESTIONS || 'on').trim().toLowerCase());
  const provider = providers[String(env.AI_PROVIDER || 'gemini-website').trim()] || null;
  return {
    enabled: switchedOn && Boolean(provider),
    provider: provider && { id: provider.id, name: provider.name, mode: provider.mode, url: provider.url },
  };
}

const getProvider = (env = process.env) => {
  const status = aiStatus(env);
  return status.enabled ? providers[status.provider.id] : null;
};

module.exports = { aiStatus, getProvider };
