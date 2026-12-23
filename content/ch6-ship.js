import { code, lines } from './helpers.js';
import { shopServer } from './ch4-connect.js';

const kitchenPage = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <title>คิวในครัว</title>
  <style>
    body { font-family: sans-serif; max-width: 26rem; margin: 1.5rem auto; padding: 0 1rem; color: #16302b; }
    li { display: flex; justify-content: space-between; align-items: center; padding: .5rem 0; border-bottom: 1px solid #cfe8dc; }
    ul { padding: 0; }
    button { font: inherit; padding: .3rem .8rem; background: #0f5c4d; color: #fff; border: 0; border-radius: 6px; cursor: pointer; }
  </style>
</head>
<body>
  <h1>คิวในครัว</h1>
  <ul id="queue"></ul>
  <p id="message"></p>
  <script src="app.js"></script>
</body>
</html>
`;

const base = shopServer
  .replace('qty INTEGER NOT NULL\n', "qty INTEGER NOT NULL,\n    status TEXT NOT NULL DEFAULT 'waiting'\n")
  .replace("app.get('/api/menu', (req, res) => {", `if (db.prepare('SELECT * FROM orders').all().length === 0) {
  db.exec("INSERT INTO orders (dish, qty) VALUES ('กะเพราหมูสับ', 2), ('สุกี้แห้ง', 1)");
}

app.get('/api/menu', (req, res) => {`);

const patchTodo = `// PATCH /api/orders/:id เปลี่ยนสถานะออเดอร์
app.patch('/api/orders/:id', (req, res) => {
  const { status } = req.body;

  // 1. status ต้องเป็น 'waiting' หรือ 'done' เท่านั้น ไม่งั้นตอบ 400

  // 2. UPDATE แถวที่ id ตรงกัน เก็บผลไว้ใน result

  // 3. ถ้า result.changes เป็น 0 แปลว่าไม่มีออเดอร์นี้ ตอบ 404

  // 4. สำเร็จ ตอบ { ok: true }

});
`;
const patchDone = `app.patch('/api/orders/:id', (req, res) => {
  const { status } = req.body;

  if (status !== 'waiting' && status !== 'done') {
    return res.status(400).json({ error: 'status ต้องเป็น waiting หรือ done' });
  }

  const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'ไม่มีออเดอร์นี้' });
  }

  res.json({ ok: true });
});
`;

const queueCode = (finish) => `async function loadQueue() {
  const response = await fetch('/api/orders');
  const orders = await response.json();

  const queue = document.querySelector('#queue');
  queue.innerHTML = '';
  for (const order of orders.filter((o) => o.status === 'waiting')) {
    const li = document.createElement('li');
    li.textContent = \`\${order.dish} x \${order.qty}\`;

    const button = document.createElement('button');
    button.textContent = 'เสร็จแล้ว';
    button.addEventListener('click', () => finishOrder(order.id));
    li.append(button);
    queue.append(li);
  }
}

async function finishOrder(id) {
${finish}
}

loadQueue();
`;

export default {
  id: 'ship',
  title: 'เสิร์ฟงานจริง',
  intro: 'รวมทุกอย่างเป็นฟีเจอร์เดียว แล้วเก็บงานขึ้น GitHub',
  lessons: [
    {
      id: 'full-feature',
      title: 'หนึ่งฟีเจอร์ ครบทั้งเส้น',
      minutes: 15,
      steps: [
        {
          type: 'read',
          title: 'ทำจาก story ถึงหน้าเว็บ',
          body: `
            <p><b>Story:</b> ในฐานะคนครัว ฉันอยากกดว่าทำเสร็จแล้ว เพื่อให้เหลือแต่คิวที่ต้องทำ</p>
            <p><b>เสร็จเมื่อ:</b> เมื่อกด "เสร็จแล้ว" ออเดอร์ต้องหายจากคิว และรีเฟรชแล้วต้องไม่กลับมา</p>
            ${lines([
              ['ข้อมูล', 'เพิ่มคอลัมน์ <code>status</code> ในตาราง orders (ทำให้แล้ว)'],
              ['API', '<code>PATCH /api/orders/:id</code> ส่ง <code>{ "status": "done" }</code>'],
              ['Frontend', 'ปุ่มเรียก API แล้วโหลดคิวใหม่'],
            ])}
            <p>คำสั่ง UPDATE ใช้ <code>.run()</code> และดูได้ว่าแก้ไปกี่แถวจาก <code>result.changes</code></p>
            ${code("const result = db.prepare('UPDATE tables SET busy = ? WHERE id = ?').run(1, req.params.id);\nresult.changes   // จำนวนแถวที่ถูกแก้")}`,
        },
        {
          type: 'code', db: true, preview: true,
          title: 'ปุ่ม "เสร็จแล้ว" ที่ใช้ได้จริง',
          body: `<p>ทำสองไฟล์ เริ่มที่ <code>server.js</code> ก่อน ลองยิงให้ผ่าน แล้วค่อยไปต่อที่ <code>app.js</code></p>
            <p>นี่คือด่านใหญ่ ค่อย ๆ ทำทีละข้อ กลับไปเปิดบทเก่าได้เสมอ</p>`,
          files: {
            'server.js': {
              code: base.replace('\napp.listen(3000);', `\n${patchTodo}\napp.listen(3000);`),
              solution: base.replace('\napp.listen(3000);', `\n${patchDone}\napp.listen(3000);`),
            },
            'public/app.js': {
              code: queueCode(`  // 1. ส่ง PATCH ไปที่ \`/api/orders/\${id}\` พร้อม body { status: 'done' }

  // 2. ถ้าสำเร็จ โหลดคิวใหม่ ถ้าไม่ ให้บอกใน #message
`),
              solution: queueCode(`  const response = await fetch(\`/api/orders/\${id}\`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'done' }),
  });

  if (response.ok) {
    loadQueue();
  } else {
    document.querySelector('#message').textContent = 'บันทึกไม่ได้ ลองใหม่อีกครั้ง';
  }`),
            },
            'public/index.html': { locked: true, code: kitchenPage },
          },
          tryIt: true,
          hints: [
            "ตรวจค่า: if (status !== 'waiting' && status !== 'done') แล้วตอบ 400",
            "const result = db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id); แล้วเช็ก result.changes === 0",
            "ฝั่งหน้าเว็บ: เหมือน fetch แบบ POST แต่เปลี่ยน method เป็น 'PATCH' และ path ใช้ backtick เพื่อใส่ ${id}",
          ],
          checks: [
            {
              label: 'PATCH เปลี่ยนสถานะได้จริง',
              run: async (t) => {
                const r = await t.send('PATCH', '/api/orders/1', { status: 'done' });
                t.need(r.status === 200, `ได้ ${r.status}`);
                const list = await t.get('/api/orders');
                t.need(list.json?.find((o) => o.id === 1)?.status === 'done', 'ตอบสำเร็จแล้ว แต่ใน database ยังไม่เปลี่ยน');
                t.need(list.json.find((o) => o.id === 2)?.status === 'waiting', 'ออเดอร์อื่นเปลี่ยนไปด้วย ลืม WHERE หรือเปล่า');
              },
            },
            {
              label: 'status แปลก ๆ ได้ 400',
              run: async (t) => {
                const r = await t.send('PATCH', '/api/orders/2', { status: 'กินไปแล้ว' });
                t.need(r.status === 400, `ได้ ${r.status}`);
              },
            },
            {
              label: 'ออเดอร์ที่ไม่มีจริง ได้ 404',
              run: async (t) => {
                const r = await t.send('PATCH', '/api/orders/999', { status: 'done' });
                t.need(r.status === 404, `ได้ ${r.status}`);
              },
            },
            {
              label: 'id แปลก ๆ แก้ออเดอร์คนอื่นไม่ได้',
              run: async (t) => {
                const r = await t.send('PATCH', '/api/orders/0 OR 1=1', { status: 'waiting' });
                t.need(r.status === 404, `ส่ง id เป็น "0 OR 1=1" แล้วได้ ${r.status} ค่าจากลูกค้าหลุดเข้าไปเป็นคำสั่ง ใช้ ? แล้วส่งค่าใน .run( )`);
              },
            },
          ],
          uiChecks: [
            {
              label: 'กด "เสร็จแล้ว" แล้วออเดอร์หายจากคิว',
              run: async (t) => {
                await t.until(() => t.all('#queue li').length === 1, 'ตอนเปิดหน้าควรเหลือ 1 คิว (อีกอันถูกตรวจว่าเสร็จไปแล้ว) ทำ server.js ให้ผ่านก่อน');
                t.click('#queue button');
                await t.until(() => t.calls.some((c) => c.method === 'PATCH'), 'ไม่เห็น PATCH ออกจากหน้าเว็บ');
                await t.until(() => t.all('#queue li').length === 0, 'ส่ง PATCH แล้ว แต่คิวไม่อัปเดต เรียก loadQueue() ด้วย');
              },
            },
          ],
          after: '<p>เพิ่งทำฟีเจอร์ครบทั้งเส้นด้วยตัวเอง: story, ข้อมูล, API, หน้าเว็บ ฟีเจอร์ไหนในโลกก็ใช้ลำดับนี้ได้</p>',
        },
      ],
      cards: [{ q: 'รู้ได้ยังไงว่า UPDATE เจอแถวที่จะแก้ไหม', a: 'ดู result.changes ถ้าเป็น 0 แปลว่าไม่มีแถวนั้น ควรตอบ 404' }],
    },
    {
      id: 'git',
      title: 'เก็บงานขึ้น GitHub',
      minutes: 10,
      steps: [
        {
          type: 'read',
          title: 'Git คือจุดเซฟของโค้ด',
          body: `
            ${lines([
              ['git init -b main', 'เริ่มจดประวัติในโฟลเดอร์นี้ (ทำครั้งเดียว)'],
              ['git add .', 'เลือกไฟล์ที่เปลี่ยน เตรียมเซฟ'],
              ['git commit -m "เพิ่มออเดอร์ได้"', 'เซฟ พร้อมบอกว่าทำอะไรไป'],
              ['git push', 'ส่งขึ้น GitHub'],
            ])}
            <p>Commit ทุกครั้งที่จบชิ้นงานหนึ่งชิ้น ถ้าชิ้นต่อไปพัง จะได้ย้อนกลับมาจุดที่ยังดีอยู่</p>
            <p class="warn"><b>ห้ามเอาความลับขึ้น GitHub</b> เช่นรหัสผ่าน API key ให้เก็บในไฟล์ <code>.env</code> แล้วใส่ชื่อไฟล์ไว้ใน <code>.gitignore</code></p>
            ${code('node_modules/\n.env\n*.db', 'text')}
            <p>ถ้าเผลอเอาขึ้นไปแล้ว ลบไฟล์อย่างเดียวไม่พอ เพราะประวัติยังอยู่ ต้องไปยกเลิก key นั้นแล้วสร้างใหม่</p>`,
        },
        {
          type: 'order',
          title: 'ส่งโปรเจคขึ้น GitHub ครั้งแรก',
          prompt: 'เรียงคำสั่งให้ถูก',
          items: ['สร้างไฟล์ .gitignore', 'git init -b main', 'git add .', 'git commit -m "เริ่มโปรเจค"', 'git remote add origin <ที่อยู่ repo>', 'git push -u origin main'],
          why: '.gitignore ต้องมาก่อน git add ไม่งั้น node_modules กับ .env จะติดเข้าไปด้วย',
        },
        {
          type: 'quiz',
          title: 'เช็กก่อน push',
          questions: [
            {
              q: 'ไฟล์ไหนไม่ควรขึ้น GitHub',
              options: ['package.json', 'README.md', '.env'],
              answer: 2,
              why: '.env เก็บความลับ ส่วน package.json ต้องขึ้น เพราะคนอื่นใช้มันติดตั้งแพ็กเกจด้วย npm install',
            },
            {
              q: 'ข้อความ commit แบบไหนช่วยตัวเองในอนาคต',
              options: ['"แก้"', '"แก้ error ตอนสั่ง 0 จาน"', '"ล่าสุดจริง ๆ แล้ว 2"'],
              answer: 1,
              why: 'อ่านแล้วรู้ทันทีว่าจุดเซฟนี้เปลี่ยนอะไร',
            },
          ],
        },
        {
          type: 'read',
          title: 'เปิดครัวของเกมนี้ดู',
          body: `
            <p>เกมที่กำลังเล่นอยู่ก็สร้างด้วยของที่เพิ่งเรียนทั้งหมด ลองเปิดไฟล์พวกนี้ดู น่าจะอ่านออกแล้ว</p>
            ${lines([
              ['server/app.js', 'API ของเกม มี app.get, app.post และการตอบ 400, 404'],
              ['server/db.js', 'ตารางที่เก็บความคืบหน้าของเธอ'],
              ['public/js/api.js', 'fetch ที่หน้าเว็บใช้คุยกับ backend'],
              ['content/', 'เนื้อหาบทเรียน เพิ่มบทของตัวเองได้'],
            ])}
            <p><b>ก้าวต่อไป:</b> เปิดสมุดโปรเจค ทำชิ้นแรกให้เสร็จ แล้ว push ขึ้น GitHub</p>`,
        },
      ],
      cards: [
        { q: 'รหัสผ่านและ API key ควรเก็บที่ไหน', a: 'ในไฟล์ .env และใส่ .env ไว้ใน .gitignore' },
        { q: 'ควร commit ตอนไหน', a: 'ทุกครั้งที่จบงานหนึ่งชิ้นและลองแล้วใช้ได้' },
      ],
    },
  ],
};
