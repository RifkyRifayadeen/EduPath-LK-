-- EduPath LK — Local Database Schema (SQLite)
-- Mirrors the Firestore collection design so the API layer doesn't change
-- when this is later swapped for Firebase Firestore.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student', 'admin')),
  language      TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'si', 'ta')),
  grade         TEXT,
  school        TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_permissions (
  user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  permissions TEXT NOT NULL DEFAULT '[]', -- JSON array
  added_by    TEXT REFERENCES users(id),
  status      TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive'))
);

CREATE TABLE IF NOT EXISTS subjects (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT
);

CREATE TABLE IF NOT EXISTS topics (
  id         TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subtopics (
  id          TEXT PRIMARY KEY,
  topic_id    TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  subject_id  TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  exam_weight REAL DEFAULT 1.0
);

CREATE TABLE IF NOT EXISTS quizzes (
  id          TEXT PRIMARY KEY,
  subject_id  TEXT NOT NULL REFERENCES subjects(id),
  topic_id    TEXT NOT NULL REFERENCES topics(id),
  subtopic_id TEXT NOT NULL REFERENCES subtopics(id),
  questions   TEXT NOT NULL, -- JSON array [{question, options[], correctAnswer}]
  created_by  TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quiz_id     TEXT NOT NULL REFERENCES quizzes(id),
  subtopic_id TEXT NOT NULL REFERENCES subtopics(id),
  score       INTEGER NOT NULL,
  accuracy    REAL NOT NULL,
  answers     TEXT NOT NULL DEFAULT '[]', -- JSON array
  attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS weaknesses (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id        TEXT NOT NULL REFERENCES subjects(id),
  topic_id          TEXT NOT NULL REFERENCES topics(id),
  subtopic_id       TEXT NOT NULL REFERENCES subtopics(id),
  accuracy          REAL NOT NULL,
  severity          TEXT NOT NULL CHECK (severity IN ('High', 'Medium', 'Low')),
  priority_score    REAL NOT NULL,
  recommended_hours REAL NOT NULL DEFAULT 1,
  last_updated      TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS learning_path_items (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subtopic_id TEXT NOT NULL REFERENCES subtopics(id),
  priority    INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'done')),
  generated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS study_schedule (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week        TEXT NOT NULL, -- ISO week label e.g. '2026-W34'
  day         TEXT NOT NULL, -- Mon..Sun
  subtopic_id TEXT NOT NULL REFERENCES subtopics(id),
  hours       REAL NOT NULL,
  completed   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS resources (
  id          TEXT PRIMARY KEY,
  subject_id  TEXT NOT NULL REFERENCES subjects(id),
  topic_id    TEXT REFERENCES topics(id),
  subtopic_id TEXT REFERENCES subtopics(id),
  title       TEXT NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('video', 'notes', 'pastPaper')),
  language    TEXT NOT NULL DEFAULT 'en',
  url         TEXT,
  source      TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'api', 'ai_generated')),
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('approved', 'pending')),
  added_by    TEXT REFERENCES users(id),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS progress (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id      TEXT NOT NULL REFERENCES subjects(id),
  week            TEXT NOT NULL,
  accuracy        REAL NOT NULL,
  study_hours     REAL NOT NULL DEFAULT 0,
  quizzes_taken   INTEGER NOT NULL DEFAULT 0,
  streak          INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS achievements (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id   TEXT NOT NULL,
  title      TEXT NOT NULL,
  earned_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
