// Lists that many pages need but that change rarely. Firestore's free plan counts every
// document read (50,000 a day), so these are read once and kept in memory for a few minutes.
//
// A change made through this server drops the kept lists (see server.js), so it shows at once.
// A change made on another computer shows here within MAX_AGE.
const { db } = require('../db/firestore');

const MAX_AGE = 10 * 60 * 1000;
const kept = new Map();

// Returns the saved result of load(), or calls it again when the saved one is too old.
function cached(key, load, maxAge = MAX_AGE) {
  const hit = kept.get(key);
  if (hit && Date.now() < hit.until) return hit.value;
  const value = load();
  kept.set(key, { value, until: Date.now() + maxAge });
  value.catch(() => kept.delete(key)); // never keep an error
  return value;
}

// Every document of a collection (a normal Firestore snapshot).
const readAll = (name) => cached(name, () => db.collection(name).get());

// Only the documents whose fields equal the given values. An empty value means "any".
async function readWhere(name, fields) {
  const docs = (await readAll(name)).docs.filter((d) => {
    const data = d.data();
    return Object.entries(fields).every(([field, value]) => !value || data[field] === value);
  });
  return { docs, size: docs.length };
}

// id -> document, for looking up names.
async function byId(name) {
  return new Map((await readAll(name)).docs.map((d) => [d.id, d.data()]));
}

// Forget one list, or all of them.
function forget(key) {
  if (key) kept.delete(key);
  else kept.clear();
}

module.exports = { cached, readAll, readWhere, byId, forget };
