// ตรวจงานของผู้เล่น: ยิง request จริงหรือรัน SQL จริง แล้วดูว่าได้ผลตามโจทย์ไหม
import { DatabaseSync } from 'node:sqlite';
import { labInfo, restartLab, sendToLab, startLab } from './runner.js';

const PROBLEM = Symbol('problem');
const fail = (message) => Object.assign(new Error(message), { [PROBLEM]: true });

export async function checkLab(step, files) {
  const started = await startLab(step, files, { fresh: true });
  if (!started.ok) return { ok: false, started, results: [], calls: [] };

  const calls = [];
  const send = async (method, path, body) => {
    const res = await sendToLab({ method, path, body });
    calls.push({ method, path, status: res.status });
    return res;
  };
  const tools = {
    send,
    get: (path) => send('GET', path),
    restart: async () => {
      const again = await restartLab();
      if (!again.ok) throw fail(again.problem);
    },
    need: (condition, message) => { if (!condition) throw fail(message); },
  };

  const results = [];
  for (const check of step.checks || []) {
    try {
      await check.run(tools);
      results.push({ label: check.label, ok: true });
    } catch (error) {
      results.push({ label: check.label, ok: false, message: error.message });
    }
  }
  const lab = labInfo();
  return { ok: results.every((r) => r.ok), started: { ok: true, port: lab?.port }, results, calls, logs: lab?.logs || '' };
}

// แยกคำสั่ง SQL ด้วย ; โดยไม่ตัดกลางข้อความในเครื่องหมายคำพูดหรือคอมเมนต์
export function splitSql(text) {
  const parts = text.match(/(?:'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|[^;'"]|['"])+/g) || [];
  return parts.map((s) => s.trim()).filter((s) => s.replace(/--[^\n]*/g, '').trim());
}

export function runSql(step, text) {
  if (!splitSql(text).length) return { ok: false, message: 'ยังไม่ได้เขียนคำสั่ง ลองนึกก่อนว่าโจทย์ให้ดู เพิ่ม แก้ หรือลบ', rows: [], table: [], error: 'ว่างเปล่า' };
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(step.seed);
    let rows = [];
    for (const sql of splitSql(text)) rows = db.prepare(sql).all();
    const message = step.check(rows, db);
    const table = db.prepare(`SELECT * FROM ${step.table}`).all();
    return { ok: !message, message: message || '', rows, table };
  } catch (error) {
    return { ok: false, error: error.message, message: explainSql(error.message), rows: [], table: [] };
  } finally {
    db.close();
  }
}

function explainSql(message) {
  const column = message.match(/no such column: (\S+)/);
  if (column) return `ไม่มีคอลัมน์ชื่อ ${column[1]} ถ้าตั้งใจให้เป็นข้อความ ต้องครอบด้วย ' '`;
  const table = message.match(/no such table: (\S+)/);
  if (table) return `ไม่มีตารางชื่อ ${table[1]} เช็กตัวสะกดอีกที`;
  const near = message.match(/near "(.*?)"/);
  if (near) return `อ่านคำสั่งไม่เข้าใจตรงแถว ๆ "${near[1]}" ดูคำก่อนหน้านั้นด้วย มักสะกดผิดหรือลืมลูกน้ำ`;
  if (/incomplete input/.test(message)) return 'คำสั่งยังไม่จบ อาจลืมวงเล็บปิดหรือเขียนไม่ครบ';
  return 'คำสั่งนี้รันไม่ได้ อ่านข้อความจาก database แล้วลองแก้ดู';
}
