// API ของตัวเกม (อ่านได้เลย ใช้ความรู้เดียวกับที่สอนในบทเรียน)
import express from 'express';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stepById, cardById, lessonOfStep } from '../content/index.js';
import { fieldIds } from '../content/workbook.js';
import { dayString, openDb } from './db.js';
import { checkLab, runSql } from './checker.js';
import { labInfo, readFiles, sendToLab, startLab, writeFiles } from './runner.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// ไฟล์เกมถูกแก้หลังจากเปิด server หรือเปล่า ถ้าใช่ต้องเปิดเกมใหม่ถึงจะรู้จักโจทย์ใหม่
const startedAt = Date.now();
const isStale = () => ['server', 'content'].some((dir) =>
  readdirSync(path.join(root, dir)).some((file) => statSync(path.join(root, dir, file)).mtimeMs > startedAt));

// กล่องทบทวน: ยิ่งจำได้หลายรอบ ยิ่งเว้นนาน (หน่วยเป็นวัน)
const REVIEW_DAYS = [1, 2, 4, 8, 16, 30];

export function createApp(port, dbFile = path.join(root, 'data', 'progress.db')) {
  const db = openDb(dbFile);
  const app = express();
  app.disable('x-powered-by');

  // เกมรันโค้ดในเครื่องได้ จึงต้องกันเว็บอื่นแอบยิง request เข้ามา
  const hosts = [`localhost:${port}`, `127.0.0.1:${port}`];
  app.use((req, res, next) => {
    const { host, origin } = req.headers;
    const allowed = hosts.includes(host) && (!origin || hosts.some((h) => origin === `http://${h}`));
    if (!allowed) return res.status(403).json({ error: 'เปิดเกมจาก localhost เท่านั้น' });
    res.set('Content-Security-Policy',
      "default-src 'self'; frame-src http://127.0.0.1:*; img-src 'self' data:; frame-ancestors 'none'");
    res.set('Cache-Control', 'no-cache');
    next();
  });

  app.use(express.json({ limit: '300kb' }));
  app.use(express.static(path.join(root, 'public')));
  app.use('/content', express.static(path.join(root, 'content')));

  const markToday = () => db.prepare('INSERT OR IGNORE INTO days (day) VALUES (?)').run(dayString());
  const doneIds = () => db.prepare('SELECT step_id FROM done_steps').all().map((r) => r.step_id);

  function readState() {
    const fields = db.prepare('SELECT field, value FROM workbook').all();
    return {
      today: dayString(),
      stale: isStale(),
      done: doneIds(),
      days: db.prepare('SELECT day FROM days ORDER BY day').all().map((r) => r.day),
      cards: db.prepare('SELECT card_id AS id, box, due FROM cards').all(),
      workbook: Object.fromEntries(fields.map((f) => [f.field, f.value])),
    };
  }

  app.get('/api/state', (req, res) => res.json(readState()));

  app.post('/api/steps/:id/done', (req, res) => {
    const step = stepById[req.params.id];
    if (!step) return res.status(404).json({ error: 'ไม่มีขั้นนี้' });
    db.prepare('INSERT OR IGNORE INTO done_steps (step_id, done_on) VALUES (?, ?)').run(step.id, dayString());
    markToday();

    // จบทั้งบทแล้ว: เอาบัตรทบทวนของบทนั้นเข้ากล่อง เริ่มทบทวนพรุ่งนี้
    const lesson = lessonOfStep(step.id);
    const done = new Set(doneIds());
    if (lesson.steps.every((s) => done.has(s.id))) {
      const add = db.prepare('INSERT OR IGNORE INTO cards (card_id, box, due) VALUES (?, 0, ?)');
      for (const card of lesson.cards) add.run(card.id, dayString(1));
    }
    res.json(readState());
  });

  app.post('/api/cards/:id/answer', (req, res) => {
    const card = db.prepare('SELECT box FROM cards WHERE card_id = ?').get(req.params.id);
    if (!card || !cardById[req.params.id]) return res.status(404).json({ error: 'ไม่มีบัตรใบนี้' });
    if (typeof req.body?.remembered !== 'boolean') return res.status(400).json({ error: 'ต้องบอกว่าจำได้หรือไม่' });
    const box = req.body.remembered ? Math.min(card.box + 1, REVIEW_DAYS.length - 1) : 0;
    db.prepare('UPDATE cards SET box = ?, due = ? WHERE card_id = ?').run(box, dayString(REVIEW_DAYS[box]), req.params.id);
    markToday();
    res.json(readState());
  });

  app.put('/api/workbook/:field', (req, res) => {
    const value = req.body?.value;
    if (!fieldIds.includes(req.params.field)) return res.status(404).json({ error: 'ไม่มีช่องนี้' });
    if (typeof value !== 'string') return res.status(400).json({ error: 'ต้องเป็นข้อความ' });
    db.prepare(`INSERT INTO workbook (field, value) VALUES (?, ?)
                ON CONFLICT(field) DO UPDATE SET value = excluded.value`).run(req.params.field, value);
    res.json({ ok: true });
  });

  // ---- ห้องฝึก ----
  // server ฝึกเปิดได้ทีละตัว จึงเข้าคิวให้ทำทีละงาน
  let queue = Promise.resolve();
  const oneAtATime = (job) => {
    const result = queue.then(job);
    queue = result.catch(() => {});
    return result;
  };
  const labStep = (req, res) => {
    const step = stepById[req.params.id];
    if (step?.files) return step;
    res.status(404).json({ error: 'ไม่มีห้องฝึกนี้' });
  };

  app.get('/api/labs/:id/files', async (req, res) => {
    const step = labStep(req, res);
    if (step) res.json(await readFiles(step));
  });

  // บันทึกระหว่างพิมพ์ ปิดหน้าไปแล้วโค้ดไม่หาย
  app.put('/api/labs/:id/files', async (req, res) => {
    const step = labStep(req, res);
    if (!step) return;
    await oneAtATime(() => writeFiles(step, req.body?.files));
    res.json({ ok: true });
  });

  app.post('/api/labs/:id/check', async (req, res) => {
    const step = labStep(req, res);
    if (step) res.json(await oneAtATime(() => checkLab(step, req.body?.files)));
  });

  app.post('/api/labs/:id/send', async (req, res) => {
    const step = labStep(req, res);
    if (!step) return;
    const { files, fresh, method, path: url, body } = req.body || {};
    if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method) || typeof url !== 'string' || !url.startsWith('/')) {
      return res.status(400).json({ error: 'ที่อยู่ต้องขึ้นต้นด้วย / เช่น /api/menu' });
    }
    const answer = await oneAtATime(async () => {
      // files ส่งมาเฉพาะตอนโค้ดเปลี่ยน ถ้าไม่เปลี่ยนก็ใช้ server ตัวเดิมต่อ
      if (files || labInfo()?.stepId !== step.id) {
        const started = await startLab(step, files ?? (await readFiles(step)), { fresh });
        if (!started.ok) return { started };
      }
      try {
        const response = await sendToLab({ method, path: url, body });
        return { started: { ok: true, port: labInfo().port }, response, logs: labInfo().logs };
      } catch (error) {
        return { started: { ok: true }, problem: error.message, logs: labInfo()?.logs || '' };
      }
    });
    res.json(answer);
  });

  app.post('/api/sql/:id', (req, res) => {
    const step = stepById[req.params.id];
    if (step?.type !== 'sql') return res.status(404).json({ error: 'ไม่มีโจทย์นี้' });
    res.json(runSql(step, String(req.body?.sql ?? '')));
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'ไม่มี API นี้' }));
  app.use((error, req, res, next) => {
    if (error.status) return res.status(error.status).json({ error: 'ข้อมูลที่ส่งมาอ่านไม่ได้' });
    console.error(error);
    res.status(500).json({ error: 'เกมมีปัญหา ดูข้อความในหน้าต่างที่เปิดเกมไว้' });
  });
  return app;
}
