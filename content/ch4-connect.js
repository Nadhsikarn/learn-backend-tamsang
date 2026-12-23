import { code, lines } from './helpers.js';

const style = `  <style>
    body { font-family: sans-serif; max-width: 26rem; margin: 1.5rem auto; padding: 0 1rem; line-height: 1.6; color: #16302b; }
    li { padding: .35rem 0; border-bottom: 1px solid #cfe8dc; }
    ul { padding: 0; list-style: none; }
    input, select, button { font: inherit; padding: .4rem .7rem; margin: .2rem 0; }
    button { background: #0f5c4d; color: #fff; border: 0; border-radius: 6px; cursor: pointer; }
  </style>`;

export const page = (body) => `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <title>ร้านป้าแจ๋ว</title>
${style}
</head>
<body>
${body}
  <script src="app.js"></script>
</body>
</html>
`;

export const shopServer = `import express from 'express';
import { DatabaseSync } from 'node:sqlite';

const app = express();
app.use(express.json());
app.use(express.static('public'));   // ส่งไฟล์หน้าเว็บในโฟลเดอร์ public

const db = new DatabaseSync('shop.db');
db.exec(\`
  CREATE TABLE IF NOT EXISTS menu (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY, dish TEXT NOT NULL, qty INTEGER NOT NULL
  );
\`);
if (db.prepare('SELECT * FROM menu').all().length === 0) {
  db.exec("INSERT INTO menu (name, price) VALUES ('กะเพราหมูสับ', 50), ('ข้าวผัดกุ้ง', 60), ('สุกี้แห้ง', 55)");
}

app.get('/api/menu', (req, res) => {
  res.json(db.prepare('SELECT * FROM menu').all());
});

app.get('/api/orders', (req, res) => {
  res.json(db.prepare('SELECT * FROM orders').all());
});

app.post('/api/orders', (req, res) => {
  const { dish, qty } = req.body;
  if (!dish || !(qty > 0)) {
    return res.status(400).json({ error: 'ต้องเลือกอาหาร และจำนวนต้องมากกว่า 0' });
  }
  const result = db.prepare('INSERT INTO orders (dish, qty) VALUES (?, ?)').run(dish, qty);
  res.status(201).json({ id: result.lastInsertRowid, dish, qty });
});

app.listen(3000);
`;

export const orderPage = page(`  <h1>สั่งอาหาร</h1>
  <form id="order-form">
    <input id="dish" placeholder="ชื่ออาหาร">
    <input id="qty" type="number" value="1">
    <button>สั่งเลย</button>
  </form>
  <p id="message"></p>
  <h2>ออเดอร์วันนี้</h2>
  <ul id="orders"></ul>
`);

// แกล้งเปลี่ยนเมนูที่ครัวส่งมา หน้าเว็บที่พิมพ์ชื่ออาหารไว้เองจะไม่เปลี่ยนตาม
export const liveMenu = {
  label: 'ถ้าเมนูในร้านเปลี่ยน หน้าเว็บเปลี่ยนตาม',
  run: async (t) => {
    await t.replay([{ id: 9, name: 'เมนูทดสอบ', price: 77 }], '#menu');
    await t.until(() => t.all('#menu li').length === 1 && /เมนูทดสอบ/.test(t.text('#menu')) && /77/.test(t.text('#menu')), 'เกมลองเปลี่ยนเมนูเหลือ 1 อย่าง แต่หน้าเว็บยังโชว์ของเดิม ใช้ค่าจากคำตอบของครัว ไม่พิมพ์ไว้เอง');
  },
};

export const loadOrders = `async function loadOrders() {
  const response = await fetch('/api/orders');
  const orders = await response.json();

  document.querySelector('#orders').innerHTML = '';
  for (const order of orders) {
    const li = document.createElement('li');
    li.textContent = \`\${order.dish} x \${order.qty}\`;
    document.querySelector('#orders').append(li);
  }
}
loadOrders();
`;

export const submitSolution = `document.querySelector('#order-form').addEventListener('submit', async (event) => {
  event.preventDefault();   // ไม่ให้หน้าเว็บโหลดใหม่

  const dish = document.querySelector('#dish').value;
  const qty = Number(document.querySelector('#qty').value);

  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dish, qty }),
  });
  const data = await response.json();

  if (response.ok) {
    document.querySelector('#message').textContent = 'สั่งแล้ว';
    loadOrders();
  } else {
    document.querySelector('#message').textContent = data.error;
  }
});
`;

export default {
  id: 'connect',
  title: 'ต่อหน้าร้านกับครัว',
  intro: 'จุดที่คนติดกันเยอะที่สุด ทำให้ปุ่มบนเว็บคุยกับ backend ได้จริง',
  lessons: [
    {
      id: 'fetch-get',
      title: 'ดึงเมนูมาโชว์ด้วย fetch',
      minutes: 10,
      steps: [
        {
          type: 'read',
          title: 'fetch คือเด็กเสิร์ฟ',
          body: `
            <p>ในไฟล์ JavaScript ของหน้าเว็บ ใช้ <code>fetch( )</code> ส่ง request ไปหา backend</p>
            ${code("async function loadTables() {\n  const response = await fetch('/api/tables');\n  const tables = await response.json();\n  console.log(tables);\n}\nloadTables();")}
            ${lines([
              ["await fetch('/api/tables')", 'ส่งใบออเดอร์ แล้ว<b>รอ</b>จนได้จานกลับมา'],
              ['await response.json()', 'แกะ JSON ในจานออกมาเป็น object หรือ array'],
              ['async', 'ต้องแปะหน้า function ที่มี await อยู่ข้างใน'],
            ])}
            <p>ถ้าลืม <code>await</code> จะได้ "ใบรับคิว" (Promise) แทนอาหาร เป็นบั๊กที่ทุกคนเคยเจอ</p>
            <p>ได้ข้อมูลแล้วค่อยสร้าง element มาแปะบนหน้าเว็บ</p>
            ${code("for (const table of tables) {\n  const li = document.createElement('li');\n  li.textContent = table.name;\n  document.querySelector('#tables').append(li);\n}")}`,
        },
        {
          type: 'code', db: true, preview: true,
          title: 'เมนูบนหน้าเว็บมาจาก database',
          body: `<p>Backend เสร็จแล้ว (เปิดดูได้ที่แท็บ server.js) หน้าที่ของเราคือ <code>app.js</code></p>
            <p>ดึง <code>/api/menu</code> แล้วใส่ลงใน <code>&lt;ul id="menu"&gt;</code> เป็น <code>&lt;li&gt;</code> จานละอัน ให้เห็นทั้งชื่อและราคา</p>`,
          files: {
            'public/app.js': {
              code: `async function loadMenu() {
  // 1. ส่ง request ไปที่ /api/menu

  // 2. แกะ JSON ออกมาเป็น menu

  // 3. วนทีละจาน สร้าง li ใส่ชื่อกับราคา แล้วแปะลง #menu

}

loadMenu();
`,
              solution: `async function loadMenu() {
  const response = await fetch('/api/menu');
  const menu = await response.json();

  for (const dish of menu) {
    const li = document.createElement('li');
    li.textContent = \`\${dish.name} \${dish.price} บาท\`;
    document.querySelector('#menu').append(li);
  }
}

loadMenu();
`,
            },
            'public/index.html': { locked: true, code: page('  <h1>เมนูร้านป้าแจ๋ว</h1>\n  <ul id="menu"></ul>\n') },
            'server.js': { locked: true, code: shopServer },
          },
          hints: [
            "const response = await fetch('/api/menu'); แล้ว const menu = await response.json();",
            'ลูปเหมือนตัวอย่าง tables: for (const dish of menu) { ... }',
            'รวมข้อความกับตัวแปรด้วย backtick: li.textContent = `${dish.name} ${dish.price} บาท`;',
          ],
          uiChecks: [
            { label: 'หน้าเว็บเรียก /api/menu', run: async (t) => t.until(() => t.calls.some((c) => c.path === '/api/menu'), 'ยังไม่เห็น fetch ไปที่ /api/menu') },
            { label: 'มีอาหาร 3 รายการใน #menu', run: async (t) => t.until(() => t.all('#menu li').length === 3, 'ยังไม่มี li ครบ 3 อันใน #menu') },
            {
              label: 'แสดงทั้งชื่อและราคา',
              run: async (t) => t.until(() => /กะเพราหมูสับ/.test(t.text('#menu')) && /50/.test(t.text('#menu')), 'ต้องเห็นทั้ง dish.name และ dish.price'),
            },
            liveMenu,
          ],
          after: '<p>ข้อมูลเดินทางครบเส้นแล้ว: ตู้เย็น ครัว ใบออเดอร์ โต๊ะลูกค้า นี่คือ full-stack ชิ้นแรกของเธอ</p>',
        },
      ],
      cards: [
        { q: 'ลืม await หน้า fetch จะเกิดอะไร', a: 'ได้ Promise (ใบรับคิว) แทนคำตอบ แล้วเรียก .json() ไม่ได้' },
        { q: 'await response.json() ทำอะไร', a: 'อ่าน body ของคำตอบ แล้วแปลง JSON เป็น object หรือ array ให้ใช้ต่อ' },
      ],
    },
    {
      id: 'fetch-post',
      title: 'ให้ฟอร์มส่งออเดอร์เข้าครัว',
      minutes: 12,
      steps: [
        {
          type: 'read',
          title: 'fetch แบบส่งของไปด้วย',
          body: `
            <p>POST ต้องบอกเพิ่มสามอย่าง</p>
            ${code("const response = await fetch('/api/reviews', {\n  method: 'POST',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({ name, stars }),\n});")}
            ${lines([
              ["method: 'POST'", 'ถ้าไม่บอก fetch จะส่ง GET'],
              ["'Content-Type': 'application/json'", 'บอกครัวว่าของในกล่องเป็น JSON ถ้าลืม <code>req.body</code> จะว่าง'],
              ['JSON.stringify( )', 'แปลง object เป็นข้อความ JSON ก่อนส่ง'],
            ])}
            <p>ดูว่าสำเร็จไหมจาก <code>response.ok</code> (เป็น true เมื่อ status ขึ้นต้นด้วย 2)</p>
            <p><b>ระวัง:</b> fetch ไม่ถือว่า 400 หรือ 500 เป็น error ต้องเช็ก <code>response.ok</code> เองทุกครั้ง</p>`,
        },
        {
          type: 'code', db: true, preview: true,
          title: 'กดปุ่มแล้วออเดอร์เข้าร้าน',
          body: `<p>เติมส่วนที่ทำงานตอนกดส่งฟอร์ม</p><ul>
            <li>สำเร็จ: <code>#message</code> ขึ้นว่า <b>สั่งแล้ว</b> และเรียก <code>loadOrders()</code> ให้รายการอัปเดต</li>
            <li>ไม่สำเร็จ: <code>#message</code> แสดง error ที่ครัวบอกมา</li></ul>`,
          files: {
            'public/app.js': {
              code: `${loadOrders}
document.querySelector('#order-form').addEventListener('submit', async (event) => {
  event.preventDefault();   // ไม่ให้หน้าเว็บโหลดใหม่

  const dish = document.querySelector('#dish').value;
  const qty = Number(document.querySelector('#qty').value);

  // 1. ส่ง POST /api/orders พร้อม dish กับ qty

  // 2. แกะคำตอบเป็น data

  // 3. ถ้า response.ok ขึ้นว่า "สั่งแล้ว" และโหลดรายการใหม่
  //    ถ้าไม่ ให้แสดง data.error

});
`,
              solution: `${loadOrders}\n${submitSolution}`,
            },
            'public/index.html': { locked: true, code: orderPage },
            'server.js': { locked: true, code: shopServer },
          },
          hints: [
            'ก๊อปโครง fetch จากหน้าก่อน เปลี่ยน /api/reviews เป็น /api/orders และ body เป็น { dish, qty }',
            'const data = await response.json();',
            "if (response.ok) { document.querySelector('#message').textContent = 'สั่งแล้ว'; loadOrders(); } else { ... data.error }",
          ],
          uiChecks: [
            {
              label: 'กรอกแล้วกดสั่ง ส่ง POST /api/orders ได้ 201',
              run: async (t) => {
                t.fill('#dish', 'ข้าวผัดกุ้ง'); t.fill('#qty', '2'); t.submit('#order-form');
                await t.until(() => t.calls.some((c) => c.method === 'POST' && c.path === '/api/orders'), 'ยังไม่เห็น POST ไปที่ /api/orders');
                await t.until(() => t.calls.some((c) => c.method === 'POST' && c.status === 201), 'ส่งไปแล้วแต่ครัวไม่รับ เช็ก headers และ JSON.stringify');
              },
            },
            { label: 'ขึ้นข้อความ "สั่งแล้ว"', run: async (t) => t.until(() => t.text('#message').includes('สั่งแล้ว'), 'ยังไม่ขึ้นข้อความใน #message') },
            { label: 'รายการออเดอร์อัปเดตเองโดยไม่ต้องรีเฟรช', run: async (t) => t.until(() => /ข้าวผัดกุ้ง/.test(t.text('#orders')), 'เรียก loadOrders() หลังสั่งสำเร็จด้วย') },
            {
              label: 'สั่ง 0 จาน แสดงข้อความ error จากครัว',
              run: async (t) => {
                t.fill('#dish', 'สุกี้แห้ง'); t.fill('#qty', '0'); t.submit('#order-form');
                await t.until(() => t.text('#message').includes('มากกว่า 0'), 'ควรแสดง data.error ใน #message');
              },
            },
          ],
          after: '<p>ลองเล่นในหน้าตัวอย่างได้เลย สั่งแล้วกดรีเฟรช ออเดอร์ยังอยู่เพราะเก็บใน database</p>',
        },
      ],
      cards: [
        { q: 'fetch แบบ POST ต้องบอกอะไรเพิ่ม 3 อย่าง', a: 'method, headers (Content-Type: application/json) และ body ที่ผ่าน JSON.stringify' },
        { q: 'ได้ status 400 แล้ว fetch จะ throw error ไหม', a: 'ไม่ ต้องเช็ก response.ok เอง fetch จะ error เฉพาะตอนต่อไม่ติดเลย' },
      ],
    },
    {
      id: 'states',
      title: 'รอ พัง และว่างเปล่า',
      minutes: 9,
      steps: [
        {
          type: 'read',
          title: 'หน้าเว็บที่ดีมีสี่หน้าตา',
          body: `
            <p>มือใหม่มักทำแค่ตอนสำเร็จ แต่คนใช้จริงเจอครบทุกแบบ</p>
            <dl class="terms">
              <div><dt>กำลังโหลด</dt><dd>บอกว่ากำลังทำงาน ไม่ใช่จอว่าง</dd></div>
              <div><dt>สำเร็จ</dt><dd>แสดงข้อมูล</dd></div>
              <div><dt>ไม่มีข้อมูล</dt><dd>บอกว่ายังไม่มี และทำอะไรต่อได้</dd></div>
              <div><dt>พัง</dt><dd>บอกว่าเกิดอะไร และลองใหม่ยังไง</dd></div>
            </dl>
            <p>ใช้ <code>try / catch</code> ดักตอนพัง และ <code>throw</code> เพื่อโยนเข้า catch เองเมื่อ status ไม่ดี</p>
            ${code("statusText.textContent = 'กำลังโหลด...';\ntry {\n  const response = await fetch('/api/tables');\n  if (!response.ok) throw new Error('โหลดไม่สำเร็จ');\n  const tables = await response.json();\n  statusText.textContent = '';\n} catch (error) {\n  statusText.textContent = 'โหลดโต๊ะไม่ได้ ลองใหม่อีกครั้ง';\n}")}`,
        },
        {
          type: 'code', db: true, preview: true,
          title: 'เมื่อครัวล่ม หน้าเว็บต้องไม่เงียบ',
          body: `<p>ตอนนี้ถ้า backend พัง หน้าเว็บจะว่างเปล่า แก้ <code>loadMenu</code> ให้</p><ul>
            <li>ระหว่างรอ <code>#status</code> ขึ้นว่า <b>กำลังโหลด...</b></li>
            <li>สำเร็จแล้วล้างข้อความออก</li>
            <li>พังแล้วขึ้นข้อความที่มีคำว่า <b>ลองใหม่</b></li></ul><p>เกมจะแกล้งทำครัวล่มเพื่อทดสอบ</p>`,
          files: {
            'public/app.js': {
              code: `const statusText = document.querySelector('#status');

async function loadMenu() {
  document.querySelector('#menu').innerHTML = '';

  const response = await fetch('/api/menu');
  const menu = await response.json();

  for (const dish of menu) {
    const li = document.createElement('li');
    li.textContent = \`\${dish.name} \${dish.price} บาท\`;
    document.querySelector('#menu').append(li);
  }
}

document.querySelector('#reload').addEventListener('click', loadMenu);
loadMenu();
`,
              solution: `const statusText = document.querySelector('#status');

async function loadMenu() {
  document.querySelector('#menu').innerHTML = '';
  statusText.textContent = 'กำลังโหลด...';

  try {
    const response = await fetch('/api/menu');
    if (!response.ok) throw new Error('โหลดไม่สำเร็จ');
    const menu = await response.json();

    for (const dish of menu) {
      const li = document.createElement('li');
      li.textContent = \`\${dish.name} \${dish.price} บาท\`;
      document.querySelector('#menu').append(li);
    }
    statusText.textContent = '';
  } catch (error) {
    statusText.textContent = 'โหลดเมนูไม่ได้ กดโหลดเมนูเพื่อลองใหม่';
  }
}

document.querySelector('#reload').addEventListener('click', loadMenu);
loadMenu();
`,
            },
            'public/index.html': { locked: true, code: page('  <h1>เมนูร้านป้าแจ๋ว</h1>\n  <button id="reload">โหลดเมนู</button>\n  <p id="status"></p>\n  <ul id="menu"></ul>\n') },
            'server.js': { locked: true, code: shopServer },
          },
          hints: [
            "ตั้ง statusText.textContent = 'กำลังโหลด...'; ก่อนบรรทัด fetch",
            'ครอบ fetch กับลูปด้วย try { ... } catch (error) { ... }',
            "หลัง fetch เติม if (!response.ok) throw new Error('โหลดไม่สำเร็จ'); ไม่งั้น 500 จะหลุดไปถึงลูป",
          ],
          uiChecks: [
            {
              label: 'ระหว่างรอ ขึ้นว่ากำลังโหลด',
              run: async (t) => {
                await t.until(() => t.all('#menu li').length === 3, 'เมนูต้องยังแสดงครบ 3 อย่าง');
                t.click('#reload');
                await t.until(() => t.text('#status').includes('กำลังโหลด'), 'ยังไม่เห็นคำว่า "กำลังโหลด" ใน #status', 400);
              },
            },
            { label: 'โหลดเสร็จแล้วข้อความหายไป', run: async (t) => t.until(() => t.all('#menu li').length === 3 && t.text('#status') === '', 'โหลดเสร็จแล้วต้องล้าง #status ให้ว่าง') },
            {
              label: 'ครัวตอบ 500 หน้าเว็บบอกให้ลองใหม่',
              run: async (t) => {
                t.breakServer('500'); t.click('#reload');
                await t.until(() => t.text('#status').includes('ลองใหม่'), 'ครัวตอบ 500 แต่หน้าเว็บไม่บอกอะไร เช็ก response.ok ด้วย');
              },
            },
            {
              label: 'ต่อครัวไม่ติดเลย ก็ยังบอกให้ลองใหม่',
              run: async (t) => {
                t.breakServer('offline'); t.click('#reload');
                await t.until(() => t.text('#status').includes('กำลังโหลด'), 'กดโหลดใหม่แล้วต้องขึ้น "กำลังโหลด" อีกครั้ง', 400);
                await t.until(() => t.text('#status').includes('ลองใหม่'), 'ใช้ try / catch ดักตอน fetch ล้มเหลว');
              },
            },
          ],
          after: '<p>เวลาสั่งงาน AI ให้เขียนหน้าเว็บ อย่าลืมขอสี่หน้าตานี้ด้วย ไม่งั้นมักได้มาแค่ตอนสำเร็จ</p>',
        },
      ],
      cards: [{ q: 'หน้าเว็บที่ดึงข้อมูลต้องคิดถึงกี่สถานะ อะไรบ้าง', a: '4: กำลังโหลด, สำเร็จ, ไม่มีข้อมูล, พัง' }],
    },
    {
      id: 'debug-wire',
      title: 'สายขาดตรงไหน',
      minutes: 12,
      steps: [
        {
          type: 'read',
          title: 'ไล่ปัญหาจากหน้าร้านไปตู้เย็น',
          body: `
            <p>กด <b>F12</b> ในเบราว์เซอร์ แล้วดูสองแท็บ: <b>Console</b> บอก error ของ frontend, <b>Network</b> บอกว่า request ไหนวิ่งไปและได้อะไรกลับ</p>
            ${lines([
              ['ไม่มี request ใน Network เลย', 'ปุ่มยังไม่ผูกกับโค้ด หรือ JS พังก่อนถึง fetch ดู Console'],
              ['404', 'path หรือ method สองฝั่งไม่ตรงกัน'],
              ['400', 'ส่งข้อมูลไม่ครบ ชื่อช่องไม่ตรง หรือลืม Content-Type'],
              ['500', 'backend พัง ดูหน้าต่างที่รัน server'],
              ['200 แต่จอว่าง', 'ข้อมูลมาแล้ว แต่ frontend เอาไปแสดงผิด'],
              ['CORS error', 'หน้าเว็บกับ API อยู่คนละที่อยู่ และ backend ยังไม่อนุญาต'],
            ])}
            <p><b>CORS</b> จะเจอเมื่อ frontend อยู่ <code>localhost:5173</code> แต่ backend อยู่ <code>localhost:3000</code> เบราว์เซอร์นับว่าเป็นคนละร้าน แก้ที่ backend ด้วยแพ็กเกจ <code>cors</code> หรือให้ backend ส่งหน้าเว็บเองแบบที่เราทำ จะไม่เจอปัญหานี้</p>`,
        },
        {
          type: 'code', db: true, preview: true,
          title: 'ซ่อมร้านที่สายขาด 3 จุด',
          body: `<p>มีคนเขียนร้านนี้ไว้แต่สั่งอาหารไม่ได้ มีจุดผิด <b>3 จุด</b> กระจายอยู่ทั้ง <code>app.js</code> และ <code>server.js</code></p>
            <p>กดตรวจงานแล้วใช้เลข status เป็นเบาะแส แก้ทีละจุด ตรวจใหม่ทุกครั้ง</p>`,
          files: {
            'public/app.js': {
              code: `${loadOrders}\n${submitSolution}`.replace("fetch('/api/orders', {", "fetch('/api/order', {").replace("    headers: { 'Content-Type': 'application/json' },\n", ''),
              solution: `${loadOrders}\n${submitSolution}`,
            },
            'server.js': {
              code: shopServer.replace("app.use(express.json());\n", ''),
              solution: shopServer,
            },
            'public/index.html': { locked: true, code: orderPage },
          },
          tryIt: true,
          hints: [
            'จุดแรก: อ่าน path ใน fetch เทียบกับ path ใน app.post ทีละตัวอักษร',
            'จุดที่สอง: backend แกะ JSON เป็นหรือยัง ดูด้านบนของ server.js',
            'จุดที่สาม: fetch แบบ POST ต้องบอกสามอย่าง ในโค้ดนี้มีแค่สอง',
          ],
          checks: [
            {
              label: 'Backend รับ JSON ได้',
              run: async (t) => {
                const r = await t.send('POST', '/api/orders', { dish: 'สุกี้แห้ง', qty: 1 });
                t.need(r.status === 201, `ยิงตรงเข้า backend ได้ ${r.status} ปัญหาอยู่ใน server.js`);
              },
            },
          ],
          uiChecks: [
            {
              label: 'กดสั่งบนหน้าเว็บแล้วสำเร็จ',
              run: async (t) => {
                t.fill('#dish', 'ข้าวผัดกุ้ง'); t.fill('#qty', '3'); t.submit('#order-form');
                await t.until(() => t.calls.some((c) => c.method === 'POST'), 'ไม่เห็น POST ออกจากหน้าเว็บ');
                await t.until(() => t.calls.some((c) => c.method === 'POST' && c.status), 'ครัวยังไม่ตอบ');
                const call = t.calls.find((c) => c.method === 'POST');
                t.need(call.status !== 404, 'ได้ 404 แปลว่า path ไม่ตรงกัน');
                t.need(call.status === 201, `ได้ ${call.status} path ถูกแล้ว แต่ข้อมูลไปไม่ถึง`);
              },
            },
            { label: 'ออเดอร์ใหม่ขึ้นในรายการ', run: async (t) => t.until(() => /ข้าวผัดกุ้ง x 3/.test(t.text('#orders')), 'ยังไม่เห็นออเดอร์ใหม่') },
          ],
          after: '<p>การไล่แบบนี้ใช้ได้กับทุกโปรเจค และยังใช้เล่าให้ AI ฟังได้ด้วย: "กดปุ่มแล้ว Network ขึ้น POST /api/order ได้ 404" ช่วยได้มากกว่า "มันไม่ทำงาน" หลายเท่า</p>',
        },
      ],
      cards: [
        { q: 'กดปุ่มแล้วไม่มีอะไรเกิดขึ้น ดูที่ไหนก่อน', a: 'F12 ดูแท็บ Console หา error แล้วดู Network ว่ามี request วิ่งออกไปไหม' },
        { q: 'CORS error เกิดเมื่อไหร่ แก้ฝั่งไหน', a: 'หน้าเว็บกับ API อยู่คนละที่อยู่หรือคนละ port แก้ที่ backend ให้อนุญาต' },
      ],
    },
  ],
};
