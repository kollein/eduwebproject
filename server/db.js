import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let db;

export async function initDB() {
  db = await open({
    filename: path.join(__dirname, 'eduverse.db'),
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS lesson_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level TEXT,
      grade TEXT,
      subject TEXT,
      lesson_name TEXT,
      duration TEXT,
      goal TEXT,
      content TEXT,
      source_url TEXT,
      generated_content TEXT,
      template TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS ocr_cache (
      url TEXT PRIMARY KEY,
      content TEXT NOT NULL,
      model TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS ocr_cache_meta (
      url TEXT PRIMARY KEY,
      label TEXT
    );
    CREATE TABLE IF NOT EXISTS practice_sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      level TEXT,
      grade TEXT,
      subject TEXT,
      lesson_name TEXT NOT NULL,
      source_urls TEXT,
      generated_content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  const cols = await db.all('PRAGMA table_info(lesson_plans)');
  if (!cols.some((c) => c.name === 'template')) {
    await db.exec('ALTER TABLE lesson_plans ADD COLUMN template TEXT');
  }
  console.log('SQLite database initialized');
}

export async function savePracticeSet(data) {
  const stmt = await db.prepare(`
    INSERT INTO practice_sets (level, grade, subject, lesson_name, source_urls, generated_content)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const result = await stmt.run(data.level, data.grade, data.subject, data.lesson_name, data.source_urls, data.generated_content);
  await stmt.finalize();
  await db.run(`
    DELETE FROM practice_sets
    WHERE id NOT IN (SELECT id FROM practice_sets ORDER BY created_at DESC, id DESC LIMIT 100)
  `);
  return result.lastID;
}

export async function getPracticeSets() {
  return await db.all('SELECT * FROM practice_sets ORDER BY created_at DESC, id DESC');
}

export async function getPracticeSet(id) {
  return await db.get('SELECT * FROM practice_sets WHERE id = ?', id);
}

export async function updatePracticeSet(id, data) {
  const result = await db.run(`
    UPDATE practice_sets
    SET level = ?, grade = ?, subject = ?, lesson_name = ?, source_urls = ?, generated_content = ?
    WHERE id = ?
  `, data.level, data.grade, data.subject, data.lesson_name, data.source_urls, data.generated_content, id);
  return result.changes;
}

export async function deletePracticeSet(id) {
  const result = await db.run('DELETE FROM practice_sets WHERE id = ?', id);
  return result.changes;
}

export async function getOcrCache(urls) {
  if (!urls.length) return {};
  const placeholders = urls.map(() => '?').join(',');
  const rows = await db.all(
    `SELECT url, content, updated_at FROM ocr_cache WHERE url IN (${placeholders})`,
    urls
  );
  return Object.fromEntries(rows.map((r) => [r.url, r]));
}

export async function upsertOcrCache(url, content, model) {
  const stmt = await db.prepare(`
    INSERT INTO ocr_cache (url, content, model, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(url) DO UPDATE SET content = excluded.content, model = excluded.model, updated_at = CURRENT_TIMESTAMP
  `);
  await stmt.run(url, content, model || null);
  await stmt.finalize();
}

export async function deleteOcrCache(url) {
  await db.run('DELETE FROM ocr_cache WHERE url = ?', url);
}

export async function updateOcrContent(url, content) {
  const stmt = await db.prepare(`
    UPDATE ocr_cache SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE url = ?
  `);
  const result = await stmt.run(content, url);
  await stmt.finalize();
  return result.changes;
}

export async function renameOcrCache(url, label) {
  const stmt = await db.prepare(`
    INSERT INTO ocr_cache_meta (url, label) VALUES (?, ?)
    ON CONFLICT(url) DO UPDATE SET label = excluded.label
  `);
  await stmt.run(url, label || null);
  await stmt.finalize();
}

export async function getAllOcrCache() {
  return await db.all(`
    SELECT c.url, c.content, c.model, c.updated_at, m.label
    FROM ocr_cache c
    LEFT JOIN ocr_cache_meta m ON m.url = c.url
    ORDER BY c.updated_at DESC
  `);
}

export async function saveLessonPlan(data) {
  const stmt = await db.prepare(`
    INSERT INTO lesson_plans (level, grade, subject, lesson_name, duration, goal, content, source_url, generated_content, template)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = await stmt.run(
    data.level, data.grade, data.subject, data.lesson_name, data.duration,
    data.goal, data.content, data.source_url, data.generated_content, data.template || null
  );
  await stmt.finalize();
  return result.lastID;
}

export async function getLessonPlans() {
  return await db.all('SELECT * FROM lesson_plans ORDER BY created_at DESC');
}

export async function getLessonPlan(id) {
  return await db.get('SELECT * FROM lesson_plans WHERE id = ?', id);
}

export async function updateLessonPlan(id, data) {
  const stmt = await db.prepare(`
    UPDATE lesson_plans
    SET level = ?, grade = ?, subject = ?, lesson_name = ?, duration = ?,
        goal = ?, content = ?, source_url = ?, generated_content = ?, template = ?
    WHERE id = ?
  `);
  const result = await stmt.run(
    data.level, data.grade, data.subject, data.lesson_name, data.duration,
    data.goal, data.content, data.source_url, data.generated_content, data.template || null, id
  );
  await stmt.finalize();
  return result.changes;
}

export async function deleteLessonPlan(id) {
  const result = await db.run('DELETE FROM lesson_plans WHERE id = ?', id);
  return result.changes;
}