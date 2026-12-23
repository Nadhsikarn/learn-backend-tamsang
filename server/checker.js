// ตรวจงานของผู้เล่น: ยิง request จริงหรือรัน SQL จริง แล้วดูว่าได้ผลตามโจทย์ไหม
import { DatabaseSync } from 'node:sqlite';
import { changeLabDb, labInfo, restartLab, sendToLab, startLab } from './runner.js';

const PROBLEM = Symbol('problem');
const fail = (message) => Object.assign(new Error(message), { [PROBLEM]: true });

// โจทย์ที่สอน res.json ต้องใช้ res.json จริง ถึง res.send จะได้ผลเหมือนกันเพราะ Express แปลงให้
function jsonHabit(step, files) {
  const solution = step.files['server.js']?.solution ?? '';
  if (!solution.includes('res.json(') || solution.includes('.send(')) return null;
  const code = String(files?.['server.js'] ?? '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return /\.\s*send\s*\(/.test(code)
    ? { label: 'ส่งข้อมูลด้วยคำสั่งสำหรับ JSON', ok: false, message: 'ยังมี res.send อยู่ ที่มันส่งออกไปได้เพราะ Express เดาชนิดข้อมูลให้ ข้อนี้ให้ใช้คำสั่งที่ตั้งใจส่ง JSON โดยตรง' }
    : null;
}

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
    db: changeLabDb,
    need: (condition, message) => { if (!condition) throw fail(message); },
  };

  const results = [];
  let answeredTwice = false;
  for (const check of step.checks || []) {
    try {
      await check.run(tools);
      results.push({ label: check.label, ok: true });
    } catch (error) {
      results.push({ label: check.label, ok: false, message: error.message });
    }
    await new Promise((resolve) => setTimeout(resolve, 20)); // รอ log ของ server มาถึง
    answeredTwice ||= /Cannot set headers after they are sent|\[ตามสั่ง\] ตอบซ้ำ/.test(labInfo()?.logs ?? '');
  }
  if (answeredTwice) results.push({ label: 'ตอบลูกค้าครั้งเดียวต่อหนึ่งคำขอ', ok: false, message: 'มี route ที่ตอบไปแล้วแต่โค้ดยังทำต่อจนตอบซ้ำ เช็กว่าลืม return ตอนตอบ 400 หรือ 404 ไหม' });
  const habit = jsonHabit(step, files);
  if (habit) results.push(habit);
  const lab = labInfo();
  return { ok: results.every((r) => r.ok), started: { ok: true, port: lab?.port }, results, calls, logs: lab?.logs || '' };
}

// แยกคำสั่ง SQL ด้วย ; โดยไม่ตัดกลางข้อความในเครื่องหมายคำพูดหรือคอมเมนต์
export function splitSql(text) {
  const parts = text.match(/(?:'(?:[^']|'')*'|"(?:[^"]|"")*"|--[^\n]*|[^;'"]|['"])+/g) || [];
  return parts.map((s) => s.trim()).filter((s) => s.replace(/--[^\n]*/g, '').trim());
}

// เมนูที่เพิ่มเข้ามาทีหลัง ใช้ตรวจว่าเขียนเงื่อนไขจริง ไม่ได้ล็อก id หรือจำนวนแถวให้พอดีกับข้อมูลที่เห็น
const MORE = "INSERT INTO menu (id, name, price) VALUES (101,'ต้มยำกุ้ง',150),(102,'ข้าวต้มกุ้ง',60),(103,'โจ๊ก',45),(104,'ปูผัดผงกะหรี่',200),(105,'ราดหน้า',75);";

function worksWithMoreData(step, text) {
  const run = (sql) => {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec(step.seed + MORE);
      let rows = [];
      for (const s of splitSql(sql)) rows = db.prepare(s).all();
      return { rows, table: db.prepare('SELECT name, price FROM menu ORDER BY name, price').all() };
    } finally { db.close(); }
  };
  const mine = run(text);
  const want = run(step.solution);
  if (JSON.stringify(mine.table) !== JSON.stringify(want.table)) return false;
  if (!/^\s*SELECT/i.test(step.solution)) return true;
  if (mine.rows.length !== want.rows.length) return false;
  // ผู้เล่นเลือกคอลัมน์ต่างจากเฉลยได้ จึงเทียบเฉพาะคอลัมน์ที่มีทั้งคู่
  const shared = Object.keys(mine.rows[0] ?? {}).filter((c) => c in want.rows[0]);
  const list = (rows) => {
    const lines = rows.map((r) => shared.map((c) => r[c]).join('|'));
    return (/ORDER BY/i.test(step.solution) ? lines : lines.sort()).join('\n');
  };
  return list(mine.rows) === list(want.rows);
}

export function runSql(step, text) {
  if (!splitSql(text).length) return { ok: false, message: 'ยังไม่ได้เขียนคำสั่ง ลองนึกก่อนว่าโจทย์ให้ดู เพิ่ม แก้ หรือลบ', rows: [], table: [], error: 'ว่างเปล่า' };
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(step.seed);
    let rows = [];
    for (const sql of splitSql(text)) rows = db.prepare(sql).all();
    const message = step.check(rows, db)
      || (worksWithMoreData(step, text) ? '' : 'ถูกกับข้อมูลชุดนี้ แต่พอร้านมีเมนูเพิ่ม คำสั่งนี้จะให้ผลผิด เขียนเงื่อนไขตามที่โจทย์บอก ไม่ล็อก id หรือจำนวนแถวไว้');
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
