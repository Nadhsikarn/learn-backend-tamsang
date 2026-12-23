// ตัวรัน server ฝึก: เขียนไฟล์ของผู้เล่นลง workspace/ แล้วเปิดเป็นโปรแกรม Node จริง
import { fork } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspace = process.env.TAMSANG_WORKSPACE || path.join(root, 'workspace');
const firstPort = Number(process.env.TAMSANG_LAB_PORT) || 3000;
const preload = pathToFileURL(path.join(root, 'server', 'preload.js')).href;

let current = null; // { stepId, child, port, logs }

export const labInfo = () => current && { stepId: current.stepId, port: current.port, logs: current.logs };

export async function stopLab() {
  const lab = current;
  current = null;
  if (!lab || lab.child.exitCode !== null || lab.child.signalCode !== null) return;
  await new Promise((resolve) => {
    lab.child.once('exit', resolve);
    lab.child.kill();
  });
}

const labDir = (stepId) => path.join(workspace, stepId);

// ให้ตัวตรวจแก้ database ฝึกเองได้ จะได้รู้ว่าโค้ดอ่านจาก database จริงหรือพิมพ์คำตอบค้างไว้
export function changeLabDb(sql) {
  const db = new DatabaseSync(path.join(labDir(current.stepId), 'shop.db'));
  try { db.exec(sql); } finally { db.close(); }
}

export async function readFiles(step) {
  const files = {};
  for (const [name, file] of Object.entries(step.files)) {
    files[name] = file.code;
    if (file.locked) continue;
    try {
      files[name] = await readFile(path.join(labDir(step.id), name), 'utf8');
    } catch {
      // ยังไม่เคยบันทึก ใช้โค้ดตั้งต้น
    }
  }
  return files;
}

export async function writeFiles(step, files) {
  const dir = labDir(step.id);
  await mkdir(path.join(dir, 'public'), { recursive: true });
  for (const [name, file] of Object.entries(step.files)) {
    let text = file.locked ? file.code : (files?.[name] ?? file.code);
    if (name === 'public/index.html') {
      // ตัวช่วยให้เกมมองเห็นหน้าเว็บของผู้เล่น ต้องโหลดก่อน app.js
      text = text.replace('</head>', '  <script src="/__helper.js"></script>\n</head>');
      await writeFile(path.join(dir, 'public/__helper.js'), await readFile(path.join(root, 'public/lab-helper.js')));
    }
    await writeFile(path.join(dir, name), text);
  }
}

function isFree(port) {
  return new Promise((resolve) => {
    const tryListen = () => {
      socket.destroy();
      const probe = net.createServer();
      probe.once('error', () => resolve(false));
      probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)));
    };
    // บน Windows การต่อพอร์ตที่ว่างใช้เวลา 2 วินาทีกว่าจะบอกว่าไม่มีใครรับ จึงรอแค่ 150 ms
    const socket = net.connect({ port, host: '127.0.0.1', timeout: 150 });
    socket.once('connect', () => { socket.destroy(); resolve(false); });
    socket.once('timeout', tryListen);
    socket.once('error', tryListen);
  });
}

async function findPort() {
  for (let port = firstPort; port < firstPort + 50; port++) if (await isFree(port)) return port;
  throw new Error(`หาพอร์ตว่างระหว่าง ${firstPort}-${firstPort + 49} ไม่เจอ`);
}

async function launch(stepId) {
  await stopLab();
  const port = await findPort();
  const child = fork('server.js', [], {
    cwd: labDir(stepId),
    execArgv: ['--disable-warning=ExperimentalWarning', '--import', preload],
    env: { ...process.env, LAB_PORT: String(port) },
    silent: true,
  });
  const lab = { stepId, child, port, logs: '' };
  const collect = (chunk) => { lab.logs = (lab.logs + chunk).slice(-6000); };
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  current = lab;

  const result = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve('timeout'), 6000);
    const finish = (value) => { clearTimeout(timer); resolve(value); };
    child.once('message', () => finish('ready'));
    child.once('close', () => finish('exit'));
    child.once('error', () => finish('exit'));
  });
  if (result === 'ready') return { ok: true, port };

  await stopLab();
  return {
    ok: false,
    problem: explainError(lab.logs, result),
    logs: lab.logs,
  };
}

// เปิด server ของด่าน; fresh = ลบ database ฝึกก่อน เพื่อให้ตรวจแล้วได้ผลเหมือนเดิมทุกครั้ง
export async function startLab(step, files, { fresh = false } = {}) {
  await stopLab();
  await writeFiles(step, files);
  if (fresh) await rm(path.join(labDir(step.id), 'shop.db'), { force: true, maxRetries: 5, retryDelay: 100 });
  return launch(step.id);
}

export const restartLab = () => launch(current.stepId);

// ยิง request จริงไปที่ server ฝึก
export function sendToLab({ method = 'GET', path: url = '/', body }) {
  const lab = current;
  if (!lab) return Promise.reject(new Error('server ฝึกยังไม่เปิด'));
  return new Promise((resolve, reject) => {
    const headers = body === undefined ? {} : { 'Content-Type': 'application/json' };
    const text = body === undefined ? '' : typeof body === 'string' ? body : JSON.stringify(body);
    if (text) headers['Content-Length'] = Buffer.byteLength(text);
    const req = http.request(
      { host: '127.0.0.1', port: lab.port, method, path: encodeURI(decodeURI(url)), headers, agent: false, timeout: 1200 },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          let json;
          try { json = JSON.parse(data); } catch { /* ไม่ใช่ JSON */ }
          resolve({ method, path: url, status: res.statusCode, type: res.headers['content-type'] || '', text: data, json });
        });
      },
    );
    req.on('timeout', () => req.destroy(new Error('server รับ request แล้วแต่ไม่ตอบกลับ น่าจะลืมสั่ง res.json(...) หรือ res.send(...)')));
    req.on('error', (error) =>
      reject(error.code ? new Error('server ฝึกปิดไประหว่างทำงาน ดูข้อความจาก server ด้านล่าง') : error));
    req.end(text);
  });
}

// แปล error ที่มือใหม่เจอบ่อยเป็นภาษาคน
export function explainError(logs, reason = 'exit') {
  const line = logs.match(/server\.js:(\d+)/)?.[1];
  const where = line ? ` (ดูแถวบรรทัดที่ ${line} ของ server.js)` : '';
  const missing = logs.match(/ReferenceError: (\S+) is not defined/);
  if (missing) return `ใช้ชื่อ "${missing[1]}" แต่ยังไม่เคยประกาศ เช็กตัวสะกด หรือถ้าตั้งใจให้เป็นข้อความต้องมีเครื่องหมายคำพูด${where}`;
  if (/SyntaxError/.test(logs)) return `พิมพ์ผิดรูปแบบภาษา มักเป็นวงเล็บ ปีกกา หรือเครื่องหมายคำพูดที่ลืมปิด${where}`;
  if (/ERR_MODULE_NOT_FOUND/.test(logs)) return 'หาแพ็กเกจที่ import ไม่เจอ เช็กชื่อหลังคำว่า from';
  const notFn = logs.match(/TypeError: (\S+) is not a function/);
  if (notFn) return `"${notFn[1]}" ไม่ใช่คำสั่งที่มีอยู่ เช็กตัวสะกด${where}`;
  const sql = logs.match(/Error: (near .*|no such .*|table .*)/);
  if (sql) return `คำสั่ง SQL มีปัญหา: ${sql[1]}${where}`;
  if (!logs.trim() || reason === 'timeout') return 'โค้ดรันได้ แต่ server ไม่ได้เปิดรับ request เช็กว่ายังมี app.listen(3000) อยู่ท้ายไฟล์';
  return `server เปิดไม่ขึ้น อ่านข้อความจาก server ด้านล่าง${where}`;
}
