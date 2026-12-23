// ชุดฝึกท้ายบท: ต่อท้ายขั้นเดิมของแต่ละบท (ห้ามแทรกกลาง เพราะเลขขั้นใช้จำความคืบหน้า)
// แต่ละชุดมีสามแนว: ทายผลจุดที่พลาดบ่อย, จับผิดโค้ดที่พัง, เขียนเองจากศูนย์
import { code } from './helpers.js';
import { seed } from './ch3-database.js';
import { liveMenu, loadOrders, orderPage, page, shopServer, submitSolution } from './ch4-connect.js';

const TRAPS = 'จุดที่คนพลาดบ่อย';
const quiz = (questions, title = TRAPS) => ({ type: 'quiz', title, questions });
const server = (start, solution) => ({ 'server.js': { code: start, solution } });
const FIX = '<p>กดตรวจงานแล้วอ่านข้อความที่ได้ แก้ทีละจุด ตรวจใหม่ทุกครั้ง แบบเดียวกับตอนทำงานจริง</p>';
const BLANK = '// เขียนเองทั้งไฟล์ เริ่มจาก import\n';

// ตัวช่วยเขียนตัวตรวจฝั่ง server
const says = (path, want) => ({
  label: `GET ${path} ตอบว่า "${want}"`,
  run: async (t) => {
    const r = await t.get(path);
    t.need(r.status !== 404, `ได้ 404 ยังไม่มี route ไหนเฝ้าประตู ${path}`);
    t.need(r.status === 200, `ได้ ${r.status} ควรเป็น 200`);
    t.need(r.text.includes(want), `ตอนนี้ตอบว่า "${r.text.slice(0, 60)}"`);
  },
});
const gives = (label, path, test, message) => ({
  label,
  run: async (t) => {
    const r = await t.get(path);
    t.need(r.status === 200, `GET ${path} ได้ ${r.status} ควรเป็น 200`);
    t.need(r.json !== undefined, 'คำตอบยังไม่ใช่ JSON');
    t.need(test(r.json), message);
  },
});
const status = (label, method, path, body, want, message) => ({
  label,
  run: async (t) => {
    const r = await t.send(method, path, body);
    t.need(r.status === want, `${method} ${path} ได้ ${r.status} ควรเป็น ${want}${message ? ` ${message}` : ''}`);
  },
});

const newDrink = {
  label: 'เพิ่มเครื่องดื่มใน database แล้วเห็นทันที',
  run: async (t) => {
    t.db("INSERT INTO drinks (id, name, price) VALUES (77, 'น้ำลับ', 5)");
    const list = await t.get('/api/drinks');
    const one = await t.get('/api/drinks/77');
    t.db('DELETE FROM drinks WHERE id = 77');
    t.need(list.json?.some?.((d) => d.name === 'น้ำลับ') && one.json?.name === 'น้ำลับ', 'เกมเพิ่มของใน database แล้ว แต่ route ไม่เห็น ต้องถาม database ใหม่ทุกครั้งใน route');
  },
};
const safeDrinkId = status('id แปลก ๆ หลอกคำสั่ง SQL ไม่ได้', 'GET', '/api/drinks/0 OR 1=1', undefined, 404, 'ใช้ ? แล้วส่งค่าแยก');

const dbSetup = `import express from 'express';
import { DatabaseSync } from 'node:sqlite';

const app = express();
app.use(express.json());

const db = new DatabaseSync('shop.db');
`;
const drinksTable = `
db.exec(\`
  CREATE TABLE IF NOT EXISTS drinks (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    price INTEGER NOT NULL
  )
\`);
if (db.prepare('SELECT * FROM drinks').all().length === 0) {
  db.exec("INSERT INTO drinks (name, price) VALUES ('ชาเย็น', 35), ('น้ำเปล่า', 10), ('โอเลี้ยง', 25)");
}
`;
const ordersTable = `
db.exec(\`
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY,
    customer TEXT NOT NULL,
    dish TEXT NOT NULL,
    qty INTEGER NOT NULL
  )
\`);

app.get('/api/orders', (req, res) => {
  res.json(db.prepare('SELECT * FROM orders').all());
});
`;
const sql = (title, body, solution, hints, check) => ({ type: 'sql', title, body, seed, table: 'menu', starter: '', solution, hints, check });
const allMenu = (db) => db.prepare('SELECT * FROM menu ORDER BY id').all();

const statesPage = page('  <h1>ออเดอร์วันนี้</h1>\n  <button id="reload">โหลดใหม่</button>\n  <p id="status"></p>\n  <ul id="orders"></ul>\n');
const fixSubmit = submitSolution
  .replace('JSON.stringify({ dish, qty })', '{ dish, qty }')
  .replace('if (response.ok)', 'if (response.status === 200)')
  .replace("'สั่งแล้ว';\n    loadOrders();", "'สั่งแล้ว';");

export const drills = {
  request: {
    minutes: 4,
    steps: [quiz([
      { q: 'อยากเพิ่มโต๊ะใหม่ในร้าน ควรส่งใบไหน', options: ['GET /api/tables', 'POST /api/tables', 'POST /api/tables/new-table-please'], answer: 1, why: 'เพิ่มของใหม่ใช้ POST และส่งไปที่ชื่อของนั้น ไม่ต้องเขียนการกระทำลงใน path' },
      { q: 'อยากดูโต๊ะหมายเลข 7 อันเดียว', options: ['GET /api/tables/7', 'GET /api/7/tables', 'GET /api/tables7'], answer: 0, why: 'ชื่อของมาก่อน แล้วคั่นด้วย / ตามด้วย id' },
      { q: 'GET /api/menu กับ POST /api/menu เป็นคำขอเดียวกันไหม', options: ['เหมือนกัน เพราะ path เดียวกัน', 'คนละคำขอ เพราะ method ต่างกัน'], answer: 1, why: 'ครัวดูทั้ง method และ path คู่กันเสมอ' },
      { q: 'ข้อไหนเป็น JSON ที่ถูกต้อง', options: ['{ name: "ฟ้า", stars: 5 }', '{ "name": "ฟ้า", "stars": 5, }', '{ "name": "ฟ้า", "stars": 5 }'], answer: 2, why: 'ชื่อช่องต้องมี " " และห้ามมีลูกน้ำหลังช่องสุดท้าย' },
    ])],
  },
  response: {
    minutes: 4,
    steps: [quiz([
      { q: 'ลูกค้าขอดูออเดอร์ 500 แต่ร้านมีแค่ 20 ออเดอร์ ครัวควรตอบอะไร', options: ['404', '500', '200 พร้อมข้อความว่าไม่มี'], answer: 0, why: 'เลข 500 ในโจทย์เป็น id ไม่ใช่ status ของที่ขอไม่มีอยู่จริงคือ 404' },
      { q: 'ลูกค้าสั่ง -3 จาน ครัวควรตอบอะไร', options: ['201', '400', '404'], answer: 1, why: 'ที่อยู่ถูก แต่ข้อมูลที่ส่งมาใช้ไม่ได้ คือ 400' },
      { q: 'โค้ด backend สะกดชื่อตัวแปรผิด แล้วพังตอนมีคนเรียก ลูกค้าจะเห็นเลขอะไร', options: ['400', '404', '500'], answer: 2, why: 'ลูกค้าไม่ได้ทำอะไรผิด ครัวพังเอง จึงขึ้นต้นด้วย 5' },
      { q: 'ได้ 200 กลับมา แปลว่าข้อมูลถูกต้องตามที่อยากได้แน่นอนใช่ไหม', options: ['ใช่ 200 คือถูกหมด', 'ไม่แน่ ต้องดูเนื้อหาที่ตอบมาด้วย'], answer: 1, why: '200 บอกแค่ว่าครัวตอบได้ แต่อาจส่งรายการว่างหรือผิดจานมาก็ได้' },
    ])],
  },
  'js-basics': {
    minutes: 5,
    steps: [quiz([
      { q: 'บรรทัดสุดท้ายได้ค่าอะไร', code: "const menu = [{ name: 'กะเพรา' }, { name: 'ข้าวผัด' }];\nmenu[1].name", options: ['กะเพรา', 'ข้าวผัด', 'error'], answer: 1, why: 'array นับจาก 0 ตัวที่ [1] จึงเป็นชิ้นที่สอง' },
      { q: 'โค้ดนี้พังเพราะอะไร', code: 'const name = ป้าแจ๋ว;', options: ['ใช้ภาษาไทยไม่ได้', 'ลืมเครื่องหมายคำพูดรอบข้อความ', 'const ใช้กับชื่อไม่ได้'], answer: 1, why: "ถ้าไม่มี ' ' JavaScript จะไปหาตัวแปรชื่อป้าแจ๋ว ซึ่งไม่มี" },
      { q: "'5' + 1 ได้อะไร", options: ['6', "'51'", 'error'], answer: 1, why: "'5' เป็นข้อความ เลยกลายเป็นต่อข้อความ ถ้าอยากบวกเลขต้องแปลงด้วย Number( ) ก่อน" },
      { q: '= กับ === ต่างกันยังไง', options: ['เหมือนกัน', '= คือใส่ค่า ส่วน === คือถามว่าเท่ากันไหม', '=== คือใส่ค่าแบบถาวร'], answer: 1, why: 'ใน if ต้องใช้ === ถ้าเผลอใช้ = จะกลายเป็นเปลี่ยนค่าแทนการเช็ก' },
      { q: 'ตัวแปร dish เป็น undefined แล้วเรียก dish.name จะเกิดอะไร', options: ['ได้ undefined', 'ได้ข้อความว่าง', 'พัง ขึ้น error'], answer: 2, why: 'หยิบของจากกล่องที่ไม่มีอยู่จริงไม่ได้ เป็น error ที่เจอบ่อยที่สุดตัวหนึ่ง' },
    ])],
  },

  'first-server': {
    minutes: 17,
    steps: [
      quiz([
        { q: 'เปิดเบราว์เซอร์ไปที่ http://localhost:3000/about จะได้อะไร', code: "app.get('/', (req, res) => {\n  res.send('หน้าแรก');\n});", options: ['หน้าแรก', '404', '500'], answer: 1, why: 'route นี้เฝ้าแค่ประตู / ไม่ได้เฝ้า /about' },
        { q: 'ส่ง POST / ไปที่ server นี้ จะได้อะไร', code: "app.get('/', (req, res) => {\n  res.send('สวัสดี');\n});", options: ['สวัสดี', '404'], answer: 1, why: 'app.get รับเฉพาะ GET ถ้า method ไม่ตรงก็เหมือนไม่มี route' },
        { q: 'เรียก /hi แล้วหน้าเว็บหมุนค้างไม่จบ เพราะอะไร', code: "app.get('/hi', (req, res) => {\n  const message = 'สวัสดี';\n});", options: ['ลืมส่งคำตอบด้วย res', 'path ผิด', 'ลืม import'], answer: 0, why: 'ครัวรับออเดอร์แล้วแต่ไม่เสิร์ฟ ลูกค้าก็รอไปเรื่อย ๆ ทุก route ต้องจบด้วยการส่ง res' },
        { q: 'แก้โค้ดใน server.js แล้วรีเฟรชหน้าเว็บ แต่ยังเห็นของเก่า เพราะอะไร', options: ['ต้องปิดแล้วเปิด server ใหม่ก่อน', 'ต้องล้างเครื่อง', 'Express จำค่าเก่าตลอดไป'], answer: 0, why: 'server อ่านไฟล์ตอนเปิดครั้งเดียว (ในเกม ปุ่มตรวจงานเปิดใหม่ให้เอง)' },
      ]),
      {
        type: 'code', title: 'ร้านที่มีสามประตู', tryIt: true,
        body: `<p>เขียนสาม route ให้ร้านนี้</p><ul><li>หน้าแรกสุด ตอบ <b>ยินดีต้อนรับ</b></li><li><code>/hours</code> ตอบ <b>เปิด 9 โมง</b></li><li><code>/contact/phone</code> ตอบ <b>02-123-4567</b></li></ul>`,
        files: server("import express from 'express';\n\nconst app = express();\n\n\n\napp.listen(3000);\n",
          "import express from 'express';\n\nconst app = express();\n\napp.get('/', (req, res) => {\n  res.send('ยินดีต้อนรับ');\n});\n\napp.get('/hours', (req, res) => {\n  res.send('เปิด 9 โมง');\n});\n\napp.get('/contact/phone', (req, res) => {\n  res.send('02-123-4567');\n});\n\napp.listen(3000);\n"),
        hints: ['หนึ่งประตูใช้หนึ่ง route สามประตูก็สาม route วางต่อกันได้เลย', 'เบอร์โทรมีขีด ถ้าไม่ใส่เครื่องหมายคำพูดจะกลายเป็นการลบเลข'],
        checks: [says('/', 'ยินดีต้อนรับ'), says('/hours', 'เปิด 9 โมง'), says('/contact/phone', '02-123-4567')],
        after: '<p>จะมีกี่ประตูก็ทำซ้ำแบบเดิม โครงไม่เปลี่ยน เปลี่ยนแค่ path กับคำตอบ</p>',
      },
      {
        type: 'code', title: 'จับผิด: server เปิดไม่ขึ้น', tryIt: true,
        body: `<p>โค้ดนี้มีจุดผิด <b>3 จุด</b> เป้าหมายคือ <code>GET /hours</code> ตอบว่า <b>เปิด 9 โมง</b></p>${FIX}`,
        files: server("import express from 'express';\n\nconst app = express;\n\napp.get('hours', (req, res) => {\n  res.send(เปิด 9 โมง);\n});\n\napp.listen(3000);\n",
          "import express from 'express';\n\nconst app = express();\n\napp.get('/hours', (req, res) => {\n  res.send('เปิด 9 โมง');\n});\n\napp.listen(3000);\n"),
        hints: ['จุดแรก: ข้อความทุกอันต้องมีอะไรครอบ', 'จุดที่สอง: จะเปิดครัวต้อง "เรียก" express ไม่ใช่แค่พูดชื่อ การเรียก function ต้องมีอะไรต่อท้าย', 'จุดที่สาม: path ทุกอันขึ้นต้นด้วยอะไร'],
        checks: [says('/hours', 'เปิด 9 โมง')],
        after: '<p>สังเกตว่า error แต่ละแบบหน้าตาไม่เหมือนกัน พิมพ์ผิดรูปแบบทำให้เปิดไม่ขึ้นเลย ส่วน path ผิดเปิดขึ้นแต่ได้ 404</p>',
      },
      {
        type: 'code', title: 'เขียนเองจากศูนย์', tryIt: true,
        body: '<p>ไฟล์ว่างเปล่า เขียน server ที่</p><ul><li><code>GET /</code> ตอบ <b>ร้านของฉัน</b></li><li><code>GET /menu</code> ตอบ <b>วันนี้มีกะเพรา</b></li></ul><p>ลองนึกสี่ท่อนของ server ให้ครบก่อนกลับไปเปิดดู</p>',
        files: server(BLANK, "import express from 'express';\n\nconst app = express();\n\napp.get('/', (req, res) => {\n  res.send('ร้านของฉัน');\n});\n\napp.get('/menu', (req, res) => {\n  res.send('วันนี้มีกะเพรา');\n});\n\napp.listen(3000);\n"),
        hints: ['สี่ท่อนคือ หยิบเครื่องมือ เปิดครัว ตั้ง route และเริ่มรอรับ', "ท่อนแรกหยิบ express มาจาก 'express' ท่อนสุดท้ายบอกหมายเลข port"],
        checks: [says('/', 'ร้านของฉัน'), says('/menu', 'วันนี้มีกะเพรา')],
        after: '<p>เขียน server ได้ทั้งไฟล์โดยไม่มีโครงแล้ว พรุ่งนี้ลองกด "เริ่มใหม่" แล้วเขียนอีกรอบ จะติดมือ</p>',
      },
    ],
  },

  'json-menu': {
    minutes: 14,
    steps: [
      quiz([
        { q: 'ลูกค้าจะได้อะไร', code: "const menu = [{ name: 'กะเพรา' }];\napp.get('/api/menu', (req, res) => {\n  res.json('menu');\n});", options: ['รายการอาหาร', 'ข้อความคำว่า menu', '404'], answer: 1, why: "'menu' ที่มีเครื่องหมายคำพูดคือข้อความ ไม่ใช่ตัวแปร menu" },
        { q: 'ทำไม res.send(menu) ที่ menu เป็น array ถึงได้ JSON เหมือน res.json(menu)', options: ['Express เห็นว่าเป็น array เลยแปลงให้', 'ทุกอย่างที่ส่งเป็น JSON อยู่แล้ว', 'เบราว์เซอร์แปลงให้เอง'], answer: 0, why: 'res.send เดาจากชนิดข้อมูล ถ้าใส่ข้อความจะไม่ได้ JSON ทำ API จึงใช้ res.json ให้ชัดไปเลย' },
        { q: 'ข้อไหนเป็นรายการอาหารสองจานที่เขียนถูก', options: ["[{ name: 'ก' }, { name: 'ข' }]", "{ name: 'ก' }, { name: 'ข' }", "[ name: 'ก', name: 'ข' ]"], answer: 0, why: 'หลายชิ้นต้องอยู่ใน [ ] แต่ละชิ้นอยู่ใน { } ของตัวเอง คั่นด้วยลูกน้ำ' },
        { q: 'มีสอง route ที่ path เดียวกัน ลูกค้าจะได้อันไหน', code: "app.get('/api/a', (req, res) => { res.json({ n: 1 }); });\napp.get('/api/a', (req, res) => { res.json({ n: 2 }); });", options: ['{ n: 1 }', '{ n: 2 }', 'ได้ทั้งคู่'], answer: 0, why: 'Express ไล่จากบนลงล่าง เจออันแรกที่ตรงแล้วส่งคำตอบ อันหลังจึงไม่ได้ทำงาน' },
      ]),
      {
        type: 'code', title: 'จับผิด: เมนูไม่ออก', tryIt: true,
        body: `<p>มีจุดผิด <b>3 จุด</b></p><ul><li><code>GET /api/menu</code> ต้องได้อาหารทั้ง 2 จาน</li><li><code>GET /api/count</code> ต้องได้ <code>{ "total": 2 }</code></li></ul>${FIX}`,
        files: server("import express from 'express';\n\nconst app = express();\n\nconst menu = [\n  { id: 1, name: 'กะเพรา', price: 50 }\n  { id: 2, name: 'ข้าวผัด', price: 55 },\n];\n\napp.get('/api/menu', (req, res) => {\n  res.json('menu');\n});\n\napp.get('/api/count', (req, res) => {\n  res.json({ total: menu.lenght });\n});\n\napp.listen(3000);\n",
          "import express from 'express';\n\nconst app = express();\n\nconst menu = [\n  { id: 1, name: 'กะเพรา', price: 50 },\n  { id: 2, name: 'ข้าวผัด', price: 55 },\n];\n\napp.get('/api/menu', (req, res) => {\n  res.json(menu);\n});\n\napp.get('/api/count', (req, res) => {\n  res.json({ total: menu.length });\n});\n\napp.listen(3000);\n"),
        hints: ['จุดแรก: ของในรายการต้องคั่นด้วยอะไร', 'จุดที่สอง: กำลังส่งตัวแปร หรือส่งข้อความ', 'จุดที่สาม: ได้ { } ว่าง ๆ เพราะถามช่องที่ไม่มีอยู่จริง เช็กตัวสะกดทีละตัว'],
        checks: [
          gives('GET /api/menu ได้อาหาร 2 จาน', '/api/menu', (j) => Array.isArray(j) && j.length === 2, 'ยังไม่ใช่รายการอาหาร 2 จาน'),
          gives('GET /api/count ได้ total เป็น 2', '/api/count', (j) => j?.total === 2, 'total ยังไม่ใช่ 2 ถ้าได้ { } แปลว่าค่านั้นเป็น undefined'),
        ],
        after: '<p>สะกดชื่อช่องผิด JavaScript ไม่เตือน แค่ให้ undefined มาเงียบ ๆ เวลาข้อมูลหายไปเฉย ๆ ให้เช็กตัวสะกดก่อน</p>',
      },
      {
        type: 'code', title: 'เขียนเองจากศูนย์: ร้านน้ำ', tryIt: true,
        body: '<p>เขียนทั้งไฟล์</p><ul><li><code>GET /api/drinks</code> ส่งรายการเครื่องดื่มอย่างน้อย 2 อย่าง แต่ละอย่างมี <code>name</code> และ <code>price</code> ที่เป็นตัวเลข</li><li><code>GET /api/shop</code> ส่ง object เดียว มี <code>name</code> และ <code>open</code> เป็น <code>true</code></li></ul>',
        files: server(BLANK, "import express from 'express';\n\nconst app = express();\n\nconst drinks = [\n  { name: 'ชาเย็น', price: 35 },\n  { name: 'โอเลี้ยง', price: 25 },\n];\n\napp.get('/api/drinks', (req, res) => {\n  res.json(drinks);\n});\n\napp.get('/api/shop', (req, res) => {\n  res.json({ name: 'ร้านน้ำ', open: true });\n});\n\napp.listen(3000);\n"),
        hints: ['รายการหลายอย่างใช้วงเล็บแบบไหน ของชิ้นเดียวใช้แบบไหน', 'ตัวเลขกับ true ไม่ต้องมีเครื่องหมายคำพูด ถ้าใส่จะกลายเป็นข้อความ'],
        checks: [
          gives('/api/drinks เป็นรายการอย่างน้อย 2 อย่าง', '/api/drinks', (j) => Array.isArray(j) && j.length >= 2, 'ต้องเป็น array ที่มีอย่างน้อย 2 ชิ้น'),
          gives('ทุกอย่างมี name และ price เป็นตัวเลข', '/api/drinks', (j) => Array.isArray(j) && j.every((d) => d?.name && typeof d.price === 'number'), 'มีบางชิ้นขาด name หรือ price เป็นข้อความ (เช็กว่ามีเครื่องหมายคำพูดครอบตัวเลขไหม)'),
          gives('/api/shop เป็น object ที่ open เป็น true', '/api/shop', (j) => !Array.isArray(j) && j?.name && j.open === true, "ต้องมี name และ open เป็น true (ไม่ใช่ข้อความ 'true')"),
        ],
        after: '<p>แยกออกแล้วว่าเมื่อไหร่ใช้ [ ] เมื่อไหร่ใช้ { } และเมื่อไหร่ต้องมีเครื่องหมายคำพูด</p>',
      },
    ],
  },

  'route-params': {
    minutes: 16,
    steps: [
      quiz([
        { q: 'เรียก /api/menu/2 แล้วทำไมไม่เจออาหาร ทั้งที่มี id 2', code: 'const dish = menu.find((d) => d.id === req.params.id);', options: ['find ใช้กับ array ไม่ได้', "req.params.id เป็นข้อความ '2' ไม่เท่ากับเลข 2", 'ต้องเริ่มนับจาก 0'], answer: 1, why: '=== ดูชนิดด้วย ต้องแปลงเป็นตัวเลขก่อนเทียบ' },
        { q: 'เรียก /api/menu/99 (ไม่มีจริง) จะเกิดอะไรฝั่ง server', code: "if (!dish) {\n  res.status(404).json({ error: 'ไม่มี' });\n}\nres.json({ name: dish.name });", options: ['ตอบ 404 แล้วหยุดเรียบร้อย', 'ตอบ 404 แล้วยังทำต่อ จนพังที่ dish.name', 'server ปิดตัว'], answer: 1, why: 'การตอบไม่ได้หยุด function ต้องมี return ลูกค้าได้ 404 แต่ฝั่ง server ขึ้น error เพราะ dish เป็น undefined' },
        { q: 'เรียก /api/menu/popular จะเข้า route ไหน', code: "app.get('/api/menu/:id', ...);        // A\napp.get('/api/menu/popular', ...);    // B", options: ['A', 'B', 'ทั้งคู่'], answer: 0, why: ':id รับอะไรก็ได้ รวมถึงคำว่า popular และอยู่ข้างบนจึงได้ก่อน ให้เอา path ที่เจาะจงไว้บนเสมอ' },
        { q: "path เขียนว่า '/api/tables/:tableId' ต้องอ่านค่าจากไหน", options: ['req.params.id', 'req.params.tableId', 'req.tableId'], answer: 1, why: 'ชื่อหลังเครื่องหมาย : คือชื่อช่องใน req.params ต้องตรงกัน' },
      ]),
      {
        type: 'code', title: 'จับผิด: ขออะไรก็ไม่เจอ', tryIt: true,
        body: `<p>มีจุดผิด <b>3 จุด</b></p><ul><li><code>/api/menu/2</code> ต้องได้ข้าวผัด</li><li><code>/api/menu/popular</code> ต้องได้กะเพรา</li></ul>${FIX}`,
        files: server("import express from 'express';\n\nconst app = express();\n\nconst menu = [\n  { id: 1, name: 'กะเพรา' },\n  { id: 2, name: 'ข้าวผัด' },\n];\n\napp.get('/api/menu/:id', (req, res) => {\n  const dish = menu.find((d) => d.id === req.params.menuId);\n  if (!dish) {\n    return res.status(404).json({ error: 'ไม่มีเมนูนี้' });\n  }\n  res.json(dish);\n});\n\napp.get('/api/menu/popular', (req, res) => {\n  res.json(menu[0]);\n});\n\napp.listen(3000);\n",
          "import express from 'express';\n\nconst app = express();\n\nconst menu = [\n  { id: 1, name: 'กะเพรา' },\n  { id: 2, name: 'ข้าวผัด' },\n];\n\napp.get('/api/menu/popular', (req, res) => {\n  res.json(menu[0]);\n});\n\napp.get('/api/menu/:id', (req, res) => {\n  const dish = menu.find((d) => d.id === Number(req.params.id));\n  if (!dish) {\n    return res.status(404).json({ error: 'ไม่มีเมนูนี้' });\n  }\n  res.json(dish);\n});\n\napp.listen(3000);\n"),
        hints: ['ชื่อช่องใน req.params ตรงกับชื่อหลัง : ใน path ไหม', 'กำลังเทียบข้อความกับตัวเลขอยู่หรือเปล่า', 'popular โดน route ไหนแย่งไป ลำดับบนล่างมีผล'],
        checks: [
          gives('/api/menu/2 ได้ข้าวผัด', '/api/menu/2', (j) => j?.name === 'ข้าวผัด', 'ได้ของผิดจาน'),
          gives('/api/menu/popular ได้กะเพรา', '/api/menu/popular', (j) => j?.name === 'กะเพรา', 'ได้ของผิดจาน'),
          status('/api/menu/99 ยังตอบ 404', 'GET', '/api/menu/99', undefined, 404),
          gives('/api/menu/1 ก็ต้องได้', '/api/menu/1', (j) => j?.name === 'กะเพรา', 'ได้ของผิดจาน'),
        ],
        after: '<p>ลำดับ route เป็นบั๊กที่หายาก เพราะไม่มี error ให้เห็น จำไว้ว่าเจาะจงอยู่บน กว้าง ๆ อยู่ล่าง</p>',
      },
      {
        type: 'code', title: 'เขียนเอง: ตามหาพนักงาน', tryIt: true,
        body: '<p>มีข้อมูลพนักงานให้แล้ว เขียนสอง route เองทั้งหมด</p><ul><li><code>GET /api/staff</code> ส่งทุกคน</li><li><code>GET /api/staff/:id</code> ส่งคนเดียว ถ้าไม่มีตอบ 404 พร้อม <code>error</code></li></ul>',
        files: server("import express from 'express';\n\nconst app = express();\n\nconst staff = [\n  { id: 11, name: 'แจ๋ว', job: 'แม่ครัว' },\n  { id: 12, name: 'ต้น', job: 'เสิร์ฟ' },\n];\n\n\n\napp.listen(3000);\n",
          "import express from 'express';\n\nconst app = express();\n\nconst staff = [\n  { id: 11, name: 'แจ๋ว', job: 'แม่ครัว' },\n  { id: 12, name: 'ต้น', job: 'เสิร์ฟ' },\n];\n\napp.get('/api/staff', (req, res) => {\n  res.json(staff);\n});\n\napp.get('/api/staff/:id', (req, res) => {\n  const person = staff.find((s) => s.id === Number(req.params.id));\n  if (!person) {\n    return res.status(404).json({ error: 'ไม่มีพนักงานคนนี้' });\n  }\n  res.json(person);\n});\n\napp.listen(3000);\n"),
        hints: ['ทำสามจังหวะ: หา เช็กว่าเจอไหม แล้วค่อยส่ง', 'id ในข้อมูลเป็นตัวเลข แต่ค่าจาก path เป็นข้อความ'],
        checks: [
          gives('ส่งพนักงานทุกคน', '/api/staff', (j) => Array.isArray(j) && j.length === 2, 'ต้องได้ 2 คน'),
          gives('/api/staff/12 ได้ต้น', '/api/staff/12', (j) => j?.name === 'ต้น', 'ต้องได้คนเดียว คือต้น'),
          { label: '/api/staff/1 ตอบ 404 พร้อม error', run: async (t) => { const r = await t.get('/api/staff/1'); t.need(r.status === 404, `ได้ ${r.status} id เริ่มที่ 11 จึงไม่มีคนที่ 1 อย่าใช้ลำดับใน array แทน id`); t.need(r.json?.error, 'ยังไม่มี error บอกเหตุผล'); } },
        ],
        after: '<p>id ไม่จำเป็นต้องเริ่มที่ 1 และไม่ใช่ลำดับใน array เสมอหาด้วย find</p>',
      },
    ],
  },

  'post-order': {
    minutes: 17,
    steps: [
      quiz([
        { q: 'ส่ง POST พร้อม JSON ครบ แต่พังว่าอ่านค่าจาก undefined ไม่ได้ เพราะอะไร', code: "app.post('/api/orders', (req, res) => {\n  const { qty } = req.body;\n  res.json({ qty });\n});\napp.use(express.json());", options: ['express.json() อยู่ใต้ route', 'ต้องใช้ app.get', 'qty เป็นคำต้องห้าม'], answer: 0, why: 'Express ทำจากบนลงล่าง ตัวแกะ JSON ต้องอยู่ก่อน route ที่ใช้' },
        { q: 'อยากบังคับให้ส่งครบทั้ง name และ phone เงื่อนไขไหนถูก', options: ['if (!name && !phone)', 'if (!name || !phone)', 'if (name && phone)'], answer: 1, why: 'ขาดอันใดอันหนึ่งก็ไม่รับ จึงใช้ || (หรือ) ถ้าใช้ && จะปล่อยผ่านคนที่ส่งมาแค่ช่องเดียว' },
        { q: 'ลูกค้าส่ง qty เป็น 0 เงื่อนไข if (!qty) จะเป็นยังไง', options: ['ผ่าน เพราะมีค่าส่งมา', 'ไม่ผ่าน เพราะ 0 ถือว่าเป็นเท็จ'], answer: 1, why: 'ใน JavaScript ค่า 0 และข้อความว่างถือเป็นเท็จ กรณีนี้ถูกใจเราพอดี แต่ถ้าช่องไหน 0 เป็นค่าที่ใช้ได้ ต้องเช็กแบบอื่น' },
        { q: 'ลูกค้าส่ง qty: -5 มา เงื่อนไข if (!qty) กันได้ไหม', options: ['กันได้', 'กันไม่ได้ ต้องเช็กว่ามากกว่า 0 ด้วย'], answer: 1, why: '-5 ไม่ใช่ 0 จึงผ่าน ต้องใช้เงื่อนไขอย่าง !(qty > 0)' },
      ]),
      {
        type: 'code', title: 'จับผิด: รับจองมั่ว', tryIt: true,
        body: `<p>ระบบรับจองนี้มีจุดผิด <b>3 จุด</b> ต้องรับ <code>name</code> กับ <code>phone</code> ให้ครบ ขาดช่องใดช่องหนึ่งตอบ 400 สำเร็จตอบ 201</p>${FIX}`,
        files: server("import express from 'express';\n\nconst app = express();\n\nconst bookings = [];\n\napp.post('/api/bookings', (req, res) => {\n  const { name, phone } = req.body;\n\n  if (!name && !phone) {\n    return res.status(400).json({ error: 'ต้องมี name และ phone' });\n  }\n\n  const booking = { id: bookings.length + 1, name, phone };\n  bookings.push(booking);\n  res.json(booking);\n});\n\napp.use(express.json());\n\napp.listen(3000);\n",
          "import express from 'express';\n\nconst app = express();\napp.use(express.json());\n\nconst bookings = [];\n\napp.post('/api/bookings', (req, res) => {\n  const { name, phone } = req.body;\n\n  if (!name || !phone) {\n    return res.status(400).json({ error: 'ต้องมี name และ phone' });\n  }\n\n  const booking = { id: bookings.length + 1, name, phone };\n  bookings.push(booking);\n  res.status(201).json(booking);\n});\n\napp.listen(3000);\n"),
        hints: ['ถ้าได้ 500 แปลว่า req.body ยังว่าง ใครเป็นคนแกะ JSON และเขาทำงานก่อนหรือหลัง route', 'ลองส่งแค่ name อย่างเดียว ทำไมถึงผ่าน ดูเครื่องหมายใน if', 'สร้างของใหม่สำเร็จต้องตอบเลขอะไร'],
        checks: [
          status('ส่งครบ ได้ 201', 'POST', '/api/bookings', { name: 'ฟ้า', phone: '081' }, 201),
          status('ขาด phone ได้ 400', 'POST', '/api/bookings', { name: 'ฟ้า' }, 400),
          status('ขาด name ได้ 400', 'POST', '/api/bookings', { phone: '081' }, 400),
        ],
        after: '<p>เวลาเขียนตัวตรวจ ให้ทดสอบทีละช่องที่ขาด ไม่ใช่แค่ส่งว่างทั้งหมด</p>',
      },
      {
        type: 'code', title: 'เขียนเองจากศูนย์: จองโต๊ะ', tryIt: true,
        body: '<p>เขียนทั้งไฟล์</p><ul><li><code>GET /api/tables</code> ส่งรายการจองทั้งหมด</li><li><code>POST /api/tables</code> รับ <code>name</code> กับ <code>people</code></li><li>ไม่มี <code>name</code> หรือ <code>people</code> ไม่มากกว่า 0 ตอบ 400 พร้อม error</li><li>สำเร็จตอบ 201 พร้อม <code>id</code>, <code>name</code>, <code>people</code></li></ul>',
        files: server(BLANK, "import express from 'express';\n\nconst app = express();\napp.use(express.json());\n\nconst tables = [];\n\napp.get('/api/tables', (req, res) => {\n  res.json(tables);\n});\n\napp.post('/api/tables', (req, res) => {\n  const { name, people } = req.body;\n\n  if (!name || !(people > 0)) {\n    return res.status(400).json({ error: 'ต้องมี name และ people มากกว่า 0' });\n  }\n\n  const table = { id: tables.length + 1, name, people };\n  tables.push(table);\n  res.status(201).json(table);\n});\n\napp.listen(3000);\n"),
        hints: ['ก่อนเขียน route นึกก่อนว่าต้องบอก Express ให้แกะอะไร และต้องมีที่เก็บรายการ', 'สามจังหวะของ POST: หยิบ ตรวจ ทำ', 'เช็กจำนวนคนแบบ !(people > 0) จะกันได้ทั้งไม่ส่งมา ศูนย์ ติดลบ และข้อความ'],
        checks: [
          { label: 'จองสำเร็จ ได้ 201 พร้อม id', run: async (t) => { const r = await t.send('POST', '/api/tables', { name: 'ฟ้า', people: 4 }); t.need(r.status === 201, `ได้ ${r.status} ควรเป็น 201`); t.need(r.json?.id && r.json.name === 'ฟ้า' && r.json.people === 4, 'คำตอบต้องมี id, name, people'); } },
          status('ไม่มีชื่อ ได้ 400', 'POST', '/api/tables', { people: 2 }, 400),
          status('0 คน ได้ 400', 'POST', '/api/tables', { name: 'ต้น', people: 0 }, 400),
          status('ติดลบ ได้ 400', 'POST', '/api/tables', { name: 'ต้น', people: -2 }, 400),
          gives('รายการมีแค่การจองที่ผ่าน', '/api/tables', (j) => Array.isArray(j) && j.length === 1, 'ควรมี 1 รายการ ถ้าเกินแปลว่าลืม return ตอนตอบ 400'),
        ],
        after: '<p>เขียน API รับข้อมูลได้เองทั้งตัวแล้ว นี่คือแกนของ backend เกือบทุกแอป</p>',
      },
    ],
  },

  select: {
    minutes: 11,
    steps: [
      sql('เลือกเฉพาะช่วงราคา', '<p>ขอแค่<b>ชื่อ</b>อาหารที่ราคา<b>มากกว่า 50 แต่ไม่ถึง 100</b></p><p>มีสองเงื่อนไขใช้คำว่า <code>AND</code> คั่นระหว่างเงื่อนไข</p>', 'SELECT name FROM menu WHERE price > 50 AND price < 100;', ['อยากได้แค่ชื่อ หลัง SELECT ควรเป็นอะไร', 'ต้องเขียนชื่อคอลัมน์ซ้ำทั้งสองเงื่อนไข เขียน price > 50 AND < 100 ไม่ได้'],
        (rows) => (rows.length !== 2 ? `ควรได้ 2 อย่าง ตอนนี้ได้ ${rows.length} ("มากกว่า 50" ไม่รวม 50)` : Object.keys(rows[0]).join() !== 'name' ? 'ได้ถูกจานแล้ว แต่โจทย์ขอแค่ชื่อ' : '')),
      sql('จานที่แพงที่สุด', '<p>ขอดูอาหารที่<b>แพงที่สุดจานเดียว</b> ทุกคอลัมน์</p><p><code>LIMIT 3</code> ต่อท้ายคำสั่ง แปลว่าเอาแค่ 3 แถวแรก</p>', 'SELECT * FROM menu ORDER BY price DESC LIMIT 1;', ['ถ้าเรียงถูกทาง จานที่ต้องการจะอยู่แถวแรก', 'ปกติ ORDER BY เรียงจากน้อยไปมาก ต้องเติมคำไหนให้กลับด้าน'],
        (rows) => (rows.length !== 1 ? `ควรได้แถวเดียว ตอนนี้ได้ ${rows.length}` : rows[0].price === 120 ? '' : `ได้ ${rows[0].name ?? 'จานอื่น'} ซึ่งไม่ใช่จานที่แพงที่สุด เช็กทิศทางการเรียง`)),
      sql('ค้นหาจากคำในชื่อ', "<p>หาอาหารที่<b>มีคำว่า กุ้ง</b> อยู่ในชื่อ</p><p><code>LIKE '%ไข่%'</code> แปลว่ามีคำว่าไข่อยู่ตรงไหนก็ได้ เครื่องหมาย <code>%</code> แทนข้อความอะไรก็ได้</p>", "SELECT * FROM menu WHERE name LIKE '%กุ้ง%';", ['ใช้ = ไม่ได้ เพราะ = ต้องตรงทั้งชื่อ', "ถ้าใส่ % แค่ข้างเดียว จะหาเฉพาะที่ขึ้นต้นหรือลงท้าย"],
        (rows) => (rows.length === 1 && rows[0].name === 'ข้าวผัดกุ้ง' ? '' : `ควรได้ข้าวผัดกุ้งจานเดียว ตอนนี้ได้ ${rows.length} แถว`)),
      quiz([
        { q: 'คำสั่งไหนเขียนลำดับถูก', options: ['SELECT * FROM menu ORDER BY price WHERE price < 60', 'SELECT * FROM menu WHERE price < 60 ORDER BY price', 'SELECT * WHERE price < 60 FROM menu'], answer: 1, why: 'ลำดับตายตัว: SELECT, FROM, WHERE, ORDER BY, LIMIT' },
        { q: 'WHERE name = กะเพรา พังเพราะอะไร', options: ["ข้อความต้องอยู่ใน ' '", 'ต้องใช้ ==', 'ค้นหาภาษาไทยไม่ได้'], answer: 0, why: "ไม่มี ' ' database จะคิดว่ากะเพราเป็นชื่อคอลัมน์" },
        { q: 'ค้นแล้วไม่เจอเลยสักแถว database จะทำยังไง', options: ['ขึ้น error', 'ตอบรายการว่าง ไม่ถือว่าผิด', 'ตอบทุกแถวแทน'], answer: 1, why: 'ไม่เจอเป็นเรื่องปกติ backend ต้องเช็กเองว่าว่างหรือเปล่า' },
      ]),
    ],
  },
  'write-sql': {
    minutes: 11,
    steps: [
      sql('เพิ่มสองอย่างในคำสั่งเดียว', '<p>เพิ่ม <b>ชาเย็น 30</b> และ <b>โกโก้ 35</b></p><p>ใส่หลายชุดได้โดยคั่นแต่ละวงเล็บด้วยลูกน้ำ หรือจะเขียนสองคำสั่งก็ได้</p>', "INSERT INTO menu (name, price) VALUES ('ชาเย็น', 30), ('โกโก้', 35);", ['หนึ่งวงเล็บหลัง VALUES คือหนึ่งแถว', 'ค่าต้องเรียงตามลำดับคอลัมน์ในวงเล็บแรก สลับกันแล้วข้อมูลจะผิดช่อง'],
        (rows, db) => { const all = allMenu(db); if (all.length !== 7) return `ตารางควรมี 7 แถว ตอนนี้มี ${all.length}`; const has = (n, p) => all.some((d) => d.name === n && d.price === p); return has('ชาเย็น', 30) && has('โกโก้', 35) ? '' : 'เพิ่มแล้ว แต่ชื่อหรือราคายังไม่ตรง เช็กว่าสลับช่องกันไหม'; }),
      sql('ลดราคาของแพง', '<p>จานที่ราคา<b>เกิน 100</b> ให้ลดลง <b>20 บาท</b> จานอื่นเท่าเดิม</p><p>ใช้ค่าเดิมมาคำนวณได้ เช่น <code>SET qty = qty + 1</code></p>', 'UPDATE menu SET price = price - 20 WHERE price > 100;', ['อย่าพิมพ์ราคาใหม่เอง ให้ database คิดจากราคาเดิม', 'ลืมบอกว่าแถวไหน ทุกจานจะลดราคาหมด'],
        (rows, db) => { const p = allMenu(db).map((d) => d.price).join(); return p === '50,60,55,100,40' ? '' : p === '30,40,35,100,20' ? 'ลดทั้งร้านเลย ลืม WHERE' : 'ราคายังไม่ตรง ดูตารางด้านล่างว่าแถวไหนเปลี่ยน'; }),
      sql('ลบหลายแถวด้วยเงื่อนไข', '<p>เลิกขายทุกจานที่ราคา<b>ไม่เกิน 50</b></p>', 'DELETE FROM menu WHERE price <= 50;', ['"ไม่เกิน 50" รวม 50 ด้วยไหม', 'ก่อนลบจริง คนทำงานมักรัน SELECT ด้วยเงื่อนไขเดียวกันก่อน เพื่อดูว่าจะโดนแถวไหน'],
        (rows, db) => { const ids = allMenu(db).map((d) => d.id).join(); return ids === '2,3,4' ? '' : ids === '1,2,3,4' ? 'จานราคา 50 ยังอยู่ "ไม่เกิน" ต้องรวม 50 ด้วย' : ids === '' ? 'หายทั้งตู้ ลืม WHERE' : 'ยังลบไม่ตรงจาน'; }),
      quiz([
        { q: 'UPDATE menu SET price = 10; จะเกิดอะไร', options: ['error เพราะไม่มี WHERE', 'ทุกจานราคา 10 บาท', 'แก้แค่แถวแรก'], answer: 1, why: 'ไม่มี WHERE ไม่ error แต่โดนทั้งตาราง น่ากลัวกว่า error อีก' },
        { q: "INSERT INTO menu (name, price) VALUES (50, 'กะเพรา') ผิดตรงไหน", options: ['สลับลำดับค่า', 'ลืม id', 'ต้องใช้ SET'], answer: 0, why: 'ค่าต้องเรียงตามคอลัมน์ในวงเล็บแรก' },
        { q: 'ลบแถว id 5 แล้วเพิ่มแถวใหม่ อะไรที่ห้ามคิดเอาเอง', options: ['ว่า id จะเรียงต่อกันไม่มีเว้น', 'ว่าข้อมูลใหม่ถูกเพิ่ม', 'ว่าชื่อคอลัมน์เหมือนเดิม'], answer: 0, why: 'id มีไว้ระบุตัว ไม่ใช่ลำดับ อาจมีช่วงที่หายไปได้' },
      ]),
    ],
  },

  'connect-db': {
    minutes: 14,
    steps: [
      quiz([
        { q: 'ลูกค้าจะได้อาหารไหม', code: "const menu = db.prepare('SELECT * FROM menu');\nres.json(menu);", options: ['ได้ครบ', 'ไม่ได้ เพราะยังไม่ได้สั่ง .all()'], answer: 1, why: 'prepare แค่เตรียมคำสั่ง ต้องตามด้วย .all() .get() หรือ .run() ถึงจะทำจริง' },
        { q: 'อยากได้อาหารจานเดียว แต่ใช้ .all() จะได้อะไร', options: ['object จานนั้น', 'array ที่มีจานนั้นอยู่ข้างใน', 'error'], answer: 1, why: '.all() ได้ array เสมอ แม้มีแถวเดียว ถ้าไม่เจอก็ได้ array ว่าง ซึ่ง if (!dish) จับไม่ได้' },
        { q: 'ทำไมถึงเขียน CREATE TABLE IF NOT EXISTS', options: ['ให้เร็วขึ้น', 'เปิด server รอบสองจะได้ไม่ error ว่ามีตารางแล้ว', 'ให้ลบของเก่าก่อน'], answer: 1, why: 'โค้ดนี้ทำงานทุกครั้งที่เปิด server แต่ตารางสร้างได้ครั้งเดียว' },
      ]),
      {
        type: 'code', db: true, title: 'จับผิด: ตู้เย็นเปิดไม่ออก', tryIt: true,
        body: `<p>มีจุดผิด <b>3 จุด</b></p><ul><li><code>GET /api/drinks</code> ต้องได้ 3 อย่าง</li><li><code>GET /api/drinks/2</code> ต้องได้น้ำเปล่าแบบชิ้นเดียว</li></ul>${FIX}`,
        files: server(`${dbSetup}${drinksTable}
app.get('/api/drinks', (req, res) => {
  const drinks = db.prepare('SELECT * FORM drinks').all();
  res.json(drinks);
});

app.get('/api/drinks/:id', (req, res) => {
  const drink = db.prepare('SELECT * FROM drinks WHERE id = ?').all();
  if (!drink) {
    return res.status(404).json({ error: 'ไม่มีเครื่องดื่มนี้' });
  }
  res.json(drink);
});

app.listen(3000);
`, `${dbSetup}${drinksTable}
app.get('/api/drinks', (req, res) => {
  const drinks = db.prepare('SELECT * FROM drinks').all();
  res.json(drinks);
});

app.get('/api/drinks/:id', (req, res) => {
  const drink = db.prepare('SELECT * FROM drinks WHERE id = ?').get(req.params.id);
  if (!drink) {
    return res.status(404).json({ error: 'ไม่มีเครื่องดื่มนี้' });
  }
  res.json(drink);
});

app.listen(3000);
`),
        hints: ['ได้ 500 ให้เปิด "ข้อความจาก server" แล้วหาคำว่า near', 'คำสั่งมี ? แต่ส่งค่าไปแทนหรือยัง', 'อยากได้แถวเดียวควรลงท้ายด้วยอะไร'],
        checks: [
          gives('GET /api/drinks ได้ 3 อย่าง', '/api/drinks', (j) => Array.isArray(j) && j.length === 3, 'ควรได้ 3 อย่าง'),
          gives('GET /api/drinks/2 ได้น้ำเปล่า', '/api/drinks/2', (j) => j?.name === 'น้ำเปล่า', 'ควรได้น้ำเปล่าชิ้นเดียว ไม่ใช่ array'),
          status('GET /api/drinks/99 ตอบ 404', 'GET', '/api/drinks/99', undefined, 404),
          newDrink, safeDrinkId,
        ],
        after: '<p>SQL อยู่ในเครื่องหมายคำพูด โปรแกรมจึงไม่เตือนตอนสะกดผิด จะรู้ก็ตอนมีคนเรียก ต้องลองยิงทุก route</p>',
      },
      {
        type: 'code', db: true, title: 'เขียนเอง: ร้านน้ำต่อ database', tryIt: true,
        body: '<p>ตาราง <code>drinks</code> พร้อมแล้ว เขียนสาม route เอง</p><ul><li><code>GET /api/drinks</code> ทุกอย่าง <b>เรียงจากถูกไปแพง</b></li><li><code>GET /api/drinks/cheap</code> เฉพาะที่ราคา<b>ต่ำกว่า 30</b></li><li><code>GET /api/drinks/:id</code> ชิ้นเดียว ไม่เจอตอบ 404</li></ul>',
        files: server(`${dbSetup}${drinksTable}


app.listen(3000);
`, `${dbSetup}${drinksTable}
app.get('/api/drinks', (req, res) => {
  res.json(db.prepare('SELECT * FROM drinks ORDER BY price').all());
});

app.get('/api/drinks/cheap', (req, res) => {
  res.json(db.prepare('SELECT * FROM drinks WHERE price < 30').all());
});

app.get('/api/drinks/:id', (req, res) => {
  const drink = db.prepare('SELECT * FROM drinks WHERE id = ?').get(req.params.id);
  if (!drink) {
    return res.status(404).json({ error: 'ไม่มีเครื่องดื่มนี้' });
  }
  res.json(drink);
});

app.listen(3000);
`),
        hints: ['ให้ SQL เรียงและกรองให้ ไม่ต้องทำเองใน JavaScript', 'cheap กับ :id อันไหนควรอยู่บน'],
        checks: [
          gives('ทุกอย่าง เรียงจากถูกไปแพง', '/api/drinks', (j) => Array.isArray(j) && j.map((d) => d.price).join() === '10,25,35', 'ต้องได้ 3 อย่าง ราคา 10, 25, 35 ตามลำดับ'),
          gives('/cheap ได้ 2 อย่าง', '/api/drinks/cheap', (j) => Array.isArray(j) && j.length === 2 && j.every((d) => d.price < 30), 'ควรได้เฉพาะที่ต่ำกว่า 30'),
          gives('/api/drinks/1 ได้ชาเย็น', '/api/drinks/1', (j) => j?.name === 'ชาเย็น', 'ควรได้ชาเย็นชิ้นเดียว'),
          status('/api/drinks/50 ตอบ 404', 'GET', '/api/drinks/50', undefined, 404),
          newDrink, safeDrinkId,
        ],
        after: '<p>เอาเรื่องลำดับ route จากบทก่อนมาใช้ด้วยได้แล้ว ความรู้เริ่มต่อกันเป็นเส้น</p>',
      },
    ],
  },
  'save-order': {
    minutes: 15,
    steps: [
      quiz([
        { q: 'โค้ดนี้จะบันทึกยังไง', code: "db.prepare('INSERT INTO orders (dish, qty) VALUES (?, ?)').run(qty, dish);", options: ['ถูกต้อง', 'ข้อมูลสลับช่อง เพราะลำดับค่าไม่ตรงกับคอลัมน์', 'error เสมอ'], answer: 1, why: '? ตัวแรกได้ค่าแรก ต้องเรียงให้ตรงกับชื่อคอลัมน์' },
        { q: 'ข้อไหนปลอดภัยจาก SQL injection', options: ["prepare('... WHERE name = ?').get(name)", "prepare(\"... WHERE name = '\" + name + \"'\").get()", "prepare(`... WHERE name = '${name}'`).get()"], answer: 0, why: 'สองข้อหลังเอาข้อความลูกค้าไปปนกับคำสั่ง ไม่ว่าจะต่อด้วย + หรือ ${ } ก็เสี่ยงเท่ากัน' },
        { q: 'หลัง INSERT อยากได้ id ของแถวใหม่ ใช้อะไร', options: ['result.id', 'result.lastInsertRowid', 'orders.length'], answer: 1, why: '.run() คืนข้อมูลสรุป มี lastInsertRowid และ changes ไม่ได้คืนทั้งแถว' },
      ]),
      {
        type: 'code', db: true, title: 'จับผิด: ออเดอร์เพี้ยน', tryIt: true,
        body: `<p>รับออเดอร์ได้แต่ข้อมูลเพี้ยน มีจุดผิด <b>3 จุด</b></p>${FIX}`,
        files: server(`${dbSetup}${ordersTable}
app.post('/api/orders', (req, res) => {
  const { customer, dish, qty } = req.body;
  if (!customer || !dish || !qty) {
    return res.status(400).json({ error: 'ข้อมูลไม่ครบ' });
  }
  const result = db
    .prepare("INSERT INTO orders (customer, dish, qty) VALUES ('" + customer + "', ?, ?)")
    .run(qty, dish);
  res.status(201).json({ id: result.id, customer, dish, qty });
});

app.listen(3000);
`, `${dbSetup}${ordersTable}
app.post('/api/orders', (req, res) => {
  const { customer, dish, qty } = req.body;
  if (!customer || !dish || !qty) {
    return res.status(400).json({ error: 'ข้อมูลไม่ครบ' });
  }
  const result = db
    .prepare('INSERT INTO orders (customer, dish, qty) VALUES (?, ?, ?)')
    .run(customer, dish, qty);
  res.status(201).json({ id: result.lastInsertRowid, customer, dish, qty });
});

app.listen(3000);
`),
        hints: ['ดูในรายการออเดอร์ว่า dish กับ qty อยู่ถูกช่องไหม', 'คำตอบไม่มี id เพราะถามผิดชื่อช่อง', 'มีค่าหนึ่งที่ยังต่อข้อความเข้า SQL ตรง ๆ'],
        checks: [
          { label: 'บันทึกถูกช่อง และตอบ id กลับมา', run: async (t) => { const r = await t.send('POST', '/api/orders', { customer: 'ฟ้า', dish: 'สุกี้', qty: 2 }); t.need(r.status === 201, `ได้ ${r.status} ควรเป็น 201`); const list = await t.get('/api/orders'); t.need(list.json?.[0]?.dish === 'สุกี้' && list.json[0].qty === 2, `ใน database เป็น dish: ${list.json?.[0]?.dish}, qty: ${list.json?.[0]?.qty}`); t.need(r.json?.id, 'คำตอบยังไม่มี id'); } },
          { label: "ลูกค้าชื่อ O'Neil ก็สั่งได้", run: async (t) => { const r = await t.send('POST', '/api/orders', { customer: "O'Neil", dish: "Shepherd's pie", qty: 1 }); t.need(r.status === 201, `ได้ ${r.status} เครื่องหมาย ' ในข้อมูลทำให้คำสั่งเพี้ยน`); } },
        ],
        after: '<p>บั๊กสลับช่องไม่มี error ให้เห็น ต้องเปิดดูข้อมูลใน database หลังบันทึกเสมอ</p>',
      },
      {
        type: 'code', db: true, title: 'เขียนเอง: เพิ่มและยกเลิกออเดอร์', tryIt: true,
        body: '<p>เขียนสอง route</p><ul><li><code>POST /api/orders</code> รับ <code>customer</code>, <code>dish</code>, <code>qty</code> ไม่ครบตอบ 400 สำเร็จตอบ 201 พร้อม <code>id</code></li><li><code>DELETE /api/orders/:id</code> ลบออเดอร์นั้น ตอบ <code>{ "ok": true }</code> ถ้าไม่มีตอบ 404</li></ul><p>route ลบใช้ <code>app.delete</code> และดูจำนวนแถวที่โดนได้จาก <code>result.changes</code></p>',
        files: server(`${dbSetup}${ordersTable}


app.listen(3000);
`, `${dbSetup}${ordersTable}
app.post('/api/orders', (req, res) => {
  const { customer, dish, qty } = req.body;
  if (!customer || !dish || !qty) {
    return res.status(400).json({ error: 'ข้อมูลไม่ครบ' });
  }
  const result = db
    .prepare('INSERT INTO orders (customer, dish, qty) VALUES (?, ?, ?)')
    .run(customer, dish, qty);
  res.status(201).json({ id: result.lastInsertRowid, customer, dish, qty });
});

app.delete('/api/orders/:id', (req, res) => {
  const result = db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'ไม่มีออเดอร์นี้' });
  }
  res.json({ ok: true });
});

app.listen(3000);
`),
        hints: ['สามจังหวะเดิม: หยิบ ตรวจ ทำ', 'คำสั่งที่เปลี่ยนข้อมูลลงท้ายด้วยอะไร', 'ลบแล้ว changes เป็น 0 แปลว่าอะไร'],
        checks: [
          { label: 'เพิ่มสองออเดอร์ได้', run: async (t) => { for (const customer of ['ฟ้า', 'ต้น']) { const r = await t.send('POST', '/api/orders', { customer, dish: 'สุกี้', qty: 1 }); t.need(r.status === 201 && r.json?.id, `ได้ ${r.status} ต้องเป็น 201 พร้อม id`); } } },
          status('ไม่มี customer ได้ 400', 'POST', '/api/orders', { dish: 'สุกี้', qty: 1 }, 400),
          status('ไม่มี dish ได้ 400', 'POST', '/api/orders', { customer: 'ฟ้า', qty: 1 }, 400),
          status('ไม่มี qty ได้ 400', 'POST', '/api/orders', { customer: 'ฟ้า', dish: 'สุกี้' }, 400),
          status('id แปลก ๆ ลบของคนอื่นไม่ได้', 'DELETE', '/api/orders/0 OR 1=1', undefined, 404, 'ค่าจากลูกค้าหลุดเข้าไปเป็นคำสั่ง ใช้ ? แล้วส่งค่าใน .run( )'),
          { label: 'ลบออเดอร์ 1 แล้วเหลือเฉพาะของต้น', run: async (t) => { const r = await t.send('DELETE', '/api/orders/1'); t.need(r.status === 200, `ได้ ${r.status}`); const list = await t.get('/api/orders'); t.need(list.json?.length !== 0, 'หายหมดทุกออเดอร์ ลืม WHERE'); t.need(list.json?.length === 1 && list.json[0].customer === 'ต้น', 'ลบไม่ตรงออเดอร์'); } },
          status('ลบซ้ำอีกครั้ง ได้ 404', 'DELETE', '/api/orders/1', undefined, 404),
          status("ข้อความที่มีเครื่องหมาย ' ก็บันทึกได้", 'POST', '/api/orders', { customer: "O'Neil", dish: "Shepherd's pie", qty: 1 }, 201, 'ใช้ ? แทนการต่อข้อความ'),
        ],
        after: '<p>ทำได้ทั้งเพิ่ม อ่าน และลบ เหลือแก้ (UPDATE) ซึ่งรออยู่ในบทสุดท้าย</p>',
      },
    ],
  },

  'fetch-get': {
    minutes: 13,
    steps: [
      quiz([
        { q: 'จะเห็นอะไรใน Console', code: "const response = fetch('/api/menu');\nconst menu = await response.json();", options: ['รายการเมนู', 'error ว่า response.json is not a function', '404'], answer: 1, why: 'ลืม await หน้า fetch จึงได้ Promise ซึ่งไม่มี .json' },
        { q: 'ใช้ await ใน function ที่ไม่มี async จะเป็นยังไง', options: ['ทำงานช้าลง', 'พังตั้งแต่ยังไม่รัน เพราะผิดรูปแบบภาษา', 'ไม่มีผล'], answer: 1, why: 'await อยู่ได้เฉพาะใน async function (หรือไฟล์แบบ module)' },
        { q: 'หน้าเว็บขึ้นว่า undefined 50 บาท เพราะอะไร', code: "// ข้อมูล: { name: 'กะเพรา', price: 50 }\nli.textContent = `${dish.title} ${dish.price} บาท`;", options: ['database ว่าง', 'ชื่อช่อง title ไม่มีในข้อมูล', 'ลืม await'], answer: 1, why: 'เห็น undefined บนหน้าเว็บ ให้เทียบชื่อช่องกับ JSON จริงใน Network ก่อนเลย' },
      ]),
      {
        type: 'code', db: true, preview: true, title: 'จับผิด: เมนูไม่ขึ้น',
        body: `<p>มีจุดผิด <b>3 จุด</b> ใน <code>app.js</code> ต้องเห็นอาหาร 3 จานใน <code>#menu</code> พร้อมชื่อและราคา</p>${FIX}`,
        files: {
          'public/app.js': {
            code: "async function loadMenu() {\n  const response = fetch('/api/menu');\n  const menu = await response.json();\n\n  for (const dish of menu) {\n    const li = document.createElement('li');\n    li.textContent = `${dish.title} ${dish.price} บาท`;\n    document.querySelector('menu').append(li);\n  }\n}\n\nloadMenu();\n",
            solution: "async function loadMenu() {\n  const response = await fetch('/api/menu');\n  const menu = await response.json();\n\n  for (const dish of menu) {\n    const li = document.createElement('li');\n    li.textContent = `${dish.name} ${dish.price} บาท`;\n    document.querySelector('#menu').append(li);\n  }\n}\n\nloadMenu();\n",
          },
          'public/index.html': { locked: true, code: page('  <h1>เมนู</h1>\n  <ul id="menu"></ul>\n') },
          'server.js': { locked: true, code: shopServer },
        },
        hints: ['อ่าน error สีแดงใต้หน้าเว็บของฉัน บอกว่าอะไรไม่ใช่ function', 'จะหา element จาก id ต้องมีเครื่องหมายอะไรนำหน้า', 'ถ้าเห็น undefined ให้เทียบชื่อช่องกับคอลัมน์ใน server.js'],
        uiChecks: [
          { label: 'มีอาหาร 3 รายการ', run: async (t) => t.until(() => t.all('#menu li').length === 3, 'ยังไม่มี li ครบ 3 อันใน #menu') },
          { label: 'เห็นชื่อและราคา ไม่มี undefined', run: async (t) => t.until(() => /กะเพราหมูสับ/.test(t.text('#menu')) && /50/.test(t.text('#menu')) && !/undefined/.test(t.text('#menu')), 'ชื่ออาหารยังไม่ขึ้น หรือยังมีคำว่า undefined') },
          liveMenu,
        ],
        after: '<p>สามบั๊กนี้คือสามอันดับแรกของคนต่อ frontend กับ backend เจอครบแล้ว คราวหน้าจะหาเจอเร็ว</p>',
      },
      {
        type: 'code', db: true, preview: true, title: 'เขียนเองจากศูนย์: ป้ายสรุปเมนู',
        body: '<p>เขียน <code>app.js</code> เองทั้งไฟล์ ดึงจาก <code>/api/menu</code> แล้ว</p><ul><li><code>#total</code> แสดงว่า <b>มี 3 เมนู</b> (นับจากข้อมูลจริง)</li><li><code>#names</code> มี <code>&lt;li&gt;</code> จานละอัน แสดงเฉพาะชื่อ</li></ul>',
        files: {
          'public/app.js': {
            code: '// เขียนเองทั้งไฟล์\n',
            solution: "async function load() {\n  const response = await fetch('/api/menu');\n  const menu = await response.json();\n\n  document.querySelector('#total').textContent = `มี ${menu.length} เมนู`;\n  for (const dish of menu) {\n    const li = document.createElement('li');\n    li.textContent = dish.name;\n    document.querySelector('#names').append(li);\n  }\n}\n\nload();\n",
          },
          'public/index.html': { locked: true, code: page('  <h1>สรุปเมนู</h1>\n  <p id="total"></p>\n  <ul id="names"></ul>\n') },
          'server.js': { locked: true, code: shopServer },
        },
        hints: ['ลำดับ: ส่ง รอ แกะ JSON แล้วค่อยเอาไปแสดง', 'array บอกจำนวนของตัวเองได้จากช่องไหน', 'เขียน function แล้วอย่าลืมเรียกใช้ ไม่งั้นไม่มีอะไรเกิดขึ้น'],
        uiChecks: [
          { label: 'เรียก /api/menu', run: async (t) => t.until(() => t.calls.some((c) => c.path === '/api/menu'), 'ยังไม่เห็น fetch ออกไป ถ้าเขียน function แล้ว เรียกใช้หรือยัง') },
          { label: '#total ขึ้นว่า มี 3 เมนู', run: async (t) => t.until(() => t.text('#total').replace(/\s+/g, ' ') === 'มี 3 เมนู', 'ข้อความใน #total ยังไม่ตรง') },
          { label: '#names มีเฉพาะชื่อ 3 จาน', run: async (t) => t.until(() => t.all('#names li').length === 3 && !/\d/.test(t.text('#names')) && /สุกี้แห้ง/.test(t.text('#names')), 'ต้องมี 3 รายการ และไม่ต้องมีราคา') },
          { label: 'ถ้าเมนูในร้านเปลี่ยน หน้าเว็บเปลี่ยนตาม', run: async (t) => { await t.replay([{ id: 9, name: 'เมนูทดสอบ', price: 77 }], '#total', '#names'); await t.until(() => t.text('#total').replace(/\s+/g, ' ') === 'มี 1 เมนู' && t.text('#names') === 'เมนูทดสอบ', 'เกมลองเปลี่ยนเมนูเหลือ 1 อย่าง แต่หน้าเว็บยังโชว์ของเดิม ใช้ค่าจาก menu ไม่พิมพ์ไว้เอง'); } },
        ],
        after: '<p>เขียน fetch เองได้ทั้งไฟล์แล้ว โครงนี้ใช้ดึงข้อมูลอะไรก็ได้</p>',
      },
    ],
  },
  'fetch-post': {
    minutes: 11,
    steps: [
      quiz([
        { q: 'กดส่งฟอร์มแล้วหน้าเว็บกะพริบและข้อความหาย ลืมอะไร', options: ['event.preventDefault()', 'JSON.stringify', 'loadOrders()'], answer: 0, why: 'ฟอร์มจะโหลดหน้าใหม่เองตามปกติ ต้องสั่งห้ามก่อน' },
        { q: 'document.querySelector("#qty").value ได้ค่าชนิดไหนเสมอ', options: ['ตัวเลข', 'ข้อความ', 'แล้วแต่ type ของช่อง'], answer: 1, why: 'แม้เป็นช่อง type="number" ก็ได้ข้อความ ต้องแปลงด้วย Number( )' },
        { q: 'ครัวตอบ 201 โค้ดไหนจับว่าสำเร็จได้', options: ['if (response.status === 200)', 'if (response.ok)', 'if (response)'], answer: 1, why: 'response.ok ครอบคลุมทุกเลขที่ขึ้นต้นด้วย 2 ส่วนข้อสุดท้ายเป็นจริงเสมอแม้ได้ 500' },
      ]),
      {
        type: 'code', db: true, preview: true, title: 'จับผิด: สั่งแล้วเงียบ',
        body: `<p>ฟอร์มนี้มีจุดผิด <b>3 จุด</b> สั่งสำเร็จต้องขึ้นว่า <b>สั่งแล้ว</b> และรายการอัปเดตเอง</p>${FIX}`,
        files: {
          'public/app.js': { code: `${loadOrders}\n${fixSubmit}`, solution: `${loadOrders}\n${submitSolution}` },
          'public/index.html': { locked: true, code: orderPage },
          'server.js': { locked: true, code: shopServer },
        },
        hints: ['ได้ 400 ทั้งที่กรอกครบ แปลว่าของที่ส่งไปไม่ใช่ข้อความ JSON', 'ครัวตอบ 201 แต่หน้าเว็บคิดว่าไม่สำเร็จ ดูเงื่อนไขใน if', 'สั่งสำเร็จแล้ว ใครเป็นคนอัปเดตรายการ'],
        uiChecks: [
          { label: 'สั่งแล้วครัวรับ (201)', run: async (t) => { t.fill('#dish', 'สุกี้แห้ง'); t.fill('#qty', '2'); t.submit('#order-form'); await t.until(() => t.calls.some((c) => c.method === 'POST' && c.status === 201), 'ครัวยังไม่รับออเดอร์ ดูเลข status ที่น้องบิลถือกลับมา'); } },
          { label: 'ขึ้นว่า "สั่งแล้ว"', run: async (t) => t.until(() => t.text('#message').includes('สั่งแล้ว'), 'ครัวรับแล้ว แต่หน้าเว็บยังไม่บอกว่าสำเร็จ') },
          { label: 'รายการอัปเดตเอง', run: async (t) => t.until(() => /สุกี้แห้ง x 2/.test(t.text('#orders')), 'ออเดอร์ใหม่ยังไม่ขึ้นในรายการ') },
        ],
        after: '<p>บันทึกสำเร็จแต่จอไม่เปลี่ยน คนใช้จะกดซ้ำจนได้ออเดอร์เบิ้ล อัปเดตจอทุกครั้งที่ข้อมูลเปลี่ยน</p>',
      },
    ],
  },
  states: {
    minutes: 10,
    steps: [
      quiz([
        { q: 'ครัวตอบ 500 โค้ดใน catch จะทำงานไหม', code: "try {\n  const response = await fetch('/api/menu');\n  status.textContent = 'สำเร็จ';\n} catch (error) {\n  status.textContent = 'พัง';\n}", options: ['ทำงาน ขึ้นว่าพัง', 'ไม่ทำงาน ขึ้นว่าสำเร็จ'], answer: 1, why: 'fetch ถือว่าได้คำตอบแล้ว ต้องเช็ก response.ok แล้ว throw เอง' },
        { q: 'รายการว่าง (ไม่มีออเดอร์) หน้าเว็บควรทำยังไง', options: ['ปล่อยว่างไว้', 'บอกว่ายังไม่มีออเดอร์', 'ขึ้น error'], answer: 1, why: 'จอว่างทำให้คนใช้ไม่รู้ว่าโหลดเสร็จแล้ว ยังโหลดอยู่ หรือพัง' },
        { q: 'array ว่าง [] ใช้ if (!orders) เช็กได้ไหม', options: ['ได้', 'ไม่ได้ ต้องดู orders.length === 0'], answer: 1, why: 'array ว่างยังนับเป็นจริงใน JavaScript ต้องดูจำนวน' },
      ]),
      {
        type: 'code', db: true, preview: true, title: 'เขียนเอง: ครบทั้งสี่หน้าตา',
        body: '<p>เขียน <code>app.js</code> ให้หน้าออเดอร์ ดึงจาก <code>/api/orders</code> ตอนเปิดหน้า และตอนกด <code>#reload</code></p><ul><li>ระหว่างรอ <code>#status</code> ขึ้น <b>กำลังโหลด...</b></li><li>ไม่มีออเดอร์ ขึ้น <b>ยังไม่มีออเดอร์</b></li><li>มีออเดอร์ ใส่ <code>&lt;li&gt;</code> ใน <code>#orders</code> และล้าง <code>#status</code></li><li>พัง ขึ้นข้อความที่มีคำว่า <b>ลองใหม่</b></li></ul>',
        files: {
          'public/app.js': {
            code: '// เขียนเองทั้งไฟล์\n',
            solution: "const statusText = document.querySelector('#status');\nconst list = document.querySelector('#orders');\n\nasync function load() {\n  list.innerHTML = '';\n  statusText.textContent = 'กำลังโหลด...';\n\n  try {\n    const response = await fetch('/api/orders');\n    if (!response.ok) throw new Error('โหลดไม่สำเร็จ');\n    const orders = await response.json();\n\n    for (const order of orders) {\n      const li = document.createElement('li');\n      li.textContent = `${order.dish} x ${order.qty}`;\n      list.append(li);\n    }\n    statusText.textContent = orders.length === 0 ? 'ยังไม่มีออเดอร์' : '';\n  } catch (error) {\n    statusText.textContent = 'โหลดไม่ได้ กดโหลดใหม่เพื่อลองใหม่';\n  }\n}\n\ndocument.querySelector('#reload').addEventListener('click', load);\nload();\n",
          },
          'public/index.html': { locked: true, code: statesPage },
          'server.js': { locked: true, code: shopServer },
        },
        hints: ['เริ่มจากทำให้สำเร็จก่อน แล้วค่อยเติมทีละสถานะ', 'กดโหลดซ้ำแล้วรายการเบิ้ล แปลว่าลืมล้างของเก่า', 'ครัวตอบ 500 ไม่เข้า catch เอง ต้องทำอะไรก่อน'],
        uiChecks: [
          { label: 'ไม่มีออเดอร์ บอกว่ายังไม่มี', run: async (t) => t.until(() => t.text('#status').includes('ยังไม่มีออเดอร์'), 'ร้านยังไม่มีออเดอร์ แต่หน้าเว็บไม่บอก') },
          {
            label: 'มีออเดอร์แล้วแสดง และข้อความหายไป',
            run: async (t) => {
              await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dish: 'สุกี้แห้ง', qty: 1 }) });
              t.click('#reload');
              await t.until(() => t.text('#status').includes('กำลังโหลด'), 'กดโหลดใหม่แล้วยังไม่ขึ้น "กำลังโหลด"', 400);
              await t.until(() => /สุกี้แห้ง/.test(t.text('#orders')) && t.text('#status') === '', 'ต้องเห็นสุกี้แห้งในรายการ และ #status ว่าง');
            },
          },
          { label: 'กดโหลดซ้ำแล้วรายการไม่เบิ้ล', run: async (t) => { t.click('#reload'); await t.until(() => t.text('#status').includes('กำลังโหลด'), 'กดโหลดใหม่แล้วยังไม่ขึ้น "กำลังโหลด"', 400); await t.until(() => t.text('#status') === '', 'โหลดเสร็จแล้วต้องล้าง #status'); t.need(t.all('#orders li').length === 1, 'รายการเบิ้ล ต้องล้างของเก่าก่อนใส่ใหม่'); } },
          { label: 'ครัวตอบ 500 บอกให้ลองใหม่', run: async (t) => { t.breakServer('500'); t.click('#reload'); await t.until(() => t.text('#status').includes('ลองใหม่'), 'ครัวพังแต่หน้าเว็บไม่บอก'); } },
        ],
        after: '<p>หน้านี้ใช้งานจริงได้แล้ว ครบทุกสถานการณ์ที่คนใช้จะเจอ</p>',
      },
    ],
  },
};
// โค้ดในโจทย์แบบทดสอบแสดงเป็นกล่องโค้ด
for (const { steps } of Object.values(drills)) {
  for (const step of steps) for (const q of step.questions ?? []) if (q.code) q.codeHtml = code(q.code);
}
