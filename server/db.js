// ตู้เย็นของเกม: เก็บความคืบหน้าของผู้เล่นใน data/progress.db
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export function openDb(file) {
  if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS done_steps (step_id TEXT PRIMARY KEY, done_on TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS days       (day TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS cards      (card_id TEXT PRIMARY KEY, box INTEGER NOT NULL, due TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS workbook   (field TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  return db;
}

// วันที่ตามเวลาในเครื่อง รูปแบบ 2026-01-31
export function dayString(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
