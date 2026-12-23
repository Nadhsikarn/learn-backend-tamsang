import { code, lines } from './helpers.js';

export const seed = `
CREATE TABLE menu (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price INTEGER NOT NULL);
INSERT INTO menu (name, price) VALUES ('กะเพราหมูสับ', 50), ('ข้าวผัดกุ้ง', 60), ('สุกี้แห้ง', 55), ('ต้มยำทะเล', 120), ('ไข่เจียว', 40);
`;
const names = (rows) => rows.map((r) => r.name).join(',');

const setup = `import express from 'express';
import { DatabaseSync } from 'node:sqlite';

const app = express();
app.use(express.json());

const db = new DatabaseSync('shop.db');
`;
const menuTable = `
db.exec(\`
  CREATE TABLE IF NOT EXISTS menu (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    price INTEGER NOT NULL
  )
\`);

// ถ้าตารางยังว่าง ใส่อาหารเริ่มต้น
if (db.prepare('SELECT * FROM menu').all().length === 0) {
  db.exec("INSERT INTO menu (name, price) VALUES ('กะเพราหมูสับ', 50), ('ข้าวผัดกุ้ง', 60)");
}
`;

export default {
  id: 'database',
  title: 'ซื้อตู้เย็นเข้าร้าน',
  intro: 'เก็บข้อมูลให้อยู่ถาวรด้วย SQL แล้วต่อเข้ากับ backend',
  lessons: [
    {
      id: 'select',
      title: 'ค้นของในตารางด้วย SELECT',
      minutes: 8,
      steps: [
        {
          type: 'read',
          title: 'Database คือตารางหลายใบ',
          body: `
            <p>นึกถึง Excel: แต่ละ <b>ตาราง</b> เก็บเรื่องเดียว แต่ละ <b>แถว</b> คือของหนึ่งชิ้น แต่ละ <b>คอลัมน์</b> คือรายละเอียด</p>
            <p>ภาษาที่ใช้คุยกับ database ชื่อ <b>SQL</b> อ่านแล้วเกือบเป็นประโยคภาษาอังกฤษ</p>
            ${code('SELECT name, price FROM menu WHERE price < 60 ORDER BY price;', 'sql')}
            ${lines([
              ['SELECT name, price', 'เอาคอลัมน์ไหน (ใส่ * คือเอาหมด)'],
              ['FROM menu', 'จากตารางไหน'],
              ['WHERE price < 60', 'เฉพาะแถวที่ตรงเงื่อนไข'],
              ['ORDER BY price', 'เรียงจากน้อยไปมาก (เติม DESC คือมากไปน้อย)'],
            ])}`,
        },
        {
          type: 'sql', title: 'หยิบของทั้งหมด', seed, table: 'menu',
          body: '<p>ดึงทุกแถว ทุกคอลัมน์จากตาราง <code>menu</code></p>',
          starter: '', solution: 'SELECT * FROM menu;',
          hints: ['ดอกจัน * แปลว่าทุกคอลัมน์', 'SELECT * FROM ชื่อตาราง;'],
          check: (rows) => (rows.length === 5 && 'id' in rows[0] && 'price' in rows[0] ? '' : 'ต้องได้ครบ 5 แถว และมีทุกคอลัมน์'),
        },
        {
          type: 'sql', title: 'ลูกค้ามีงบ 55 บาท', seed, table: 'menu',
          body: '<p>หาอาหารที่ราคา<b>ไม่เกิน 55 บาท</b> เรียงจากถูกไปแพง</p>',
          starter: '', solution: 'SELECT * FROM menu\nWHERE price <= 55\nORDER BY price;',
          hints: ['"ไม่เกิน" เขียนว่า <=', 'WHERE มาก่อน ORDER BY เสมอ'],
          check: (rows) => {
            if (rows.length !== 3) return `ควรได้ 3 อย่าง ตอนนี้ได้ ${rows.length}`;
            return names(rows) === 'ไข่เจียว,กะเพราหมูสับ,สุกี้แห้ง' ? '' : 'ได้ครบแล้ว แต่ยังไม่ได้เรียงจากถูกไปแพง';
          },
        },
      ],
      cards: [
        { q: 'เขียน SQL ดึงอาหารที่ราคาไม่เกิน 50', a: 'SELECT * FROM menu WHERE price <= 50;' },
        { q: 'แถวกับคอลัมน์ในตารางคืออะไร', a: 'แถวคือของหนึ่งชิ้น คอลัมน์คือรายละเอียดแต่ละอย่างของมัน' },
      ],
    },
    {
      id: 'write-sql',
      title: 'เพิ่ม แก้ ลบ',
      minutes: 8,
      steps: [
        {
          type: 'read',
          title: 'สามคำสั่งที่เปลี่ยนข้อมูล',
          body: `
            ${code("INSERT INTO menu (name, price) VALUES ('ผัดไทย', 60);", 'sql')}
            <p>ไม่ต้องใส่ id เอง database ออกเลขให้</p>
            ${code('UPDATE menu SET price = 65 WHERE id = 2;', 'sql')}
            ${code('DELETE FROM menu WHERE id = 3;', 'sql')}
            <p class="warn"><b>ห้ามลืม WHERE</b> ถ้าเขียนแค่ <code>DELETE FROM menu;</code> ของหายทั้งตู้ และไม่มีปุ่มย้อนกลับ</p>
            <p>สี่อย่างที่เรียนมา (เพิ่ม อ่าน แก้ ลบ) รวมกันเรียกว่า <b>CRUD</b> แอปส่วนใหญ่ในโลกคือ CRUD ที่แต่งตัวต่างกัน</p>`,
        },
        {
          type: 'sql', title: 'เพิ่มเมนูใหม่', seed, table: 'menu',
          body: '<p>เพิ่ม <b>ผัดซีอิ๊ว</b> ราคา <b>55</b> ลงตาราง <code>menu</code></p>',
          starter: '', solution: "INSERT INTO menu (name, price) VALUES ('ผัดซีอิ๊ว', 55);",
          hints: ['บอกคอลัมน์ในวงเล็บแรก แล้วบอกค่าในวงเล็บหลัง VALUES ตามลำดับเดียวกัน', "ข้อความต้องอยู่ใน ' ' ส่วนตัวเลขไม่ต้อง"],
          check: (rows, db) => {
            const all = db.prepare('SELECT * FROM menu').all();
            if (all.length !== 6) return `ตารางควรมี 6 แถว ตอนนี้มี ${all.length}`;
            const added = all.at(-1);
            return added.name.trim() === 'ผัดซีอิ๊ว' && added.price === 55 ? '' : 'เพิ่มแล้ว แต่ชื่อหรือราคายังไม่ตรงโจทย์';
          },
        },
        {
          type: 'sql', title: 'กุ้งขึ้นราคา', seed, table: 'menu',
          body: '<p>แก้ราคา <b>ข้าวผัดกุ้ง</b> (id 2) เป็น <b>70</b> โดยจานอื่นราคาเท่าเดิม</p>',
          starter: '', solution: 'UPDATE menu SET price = 70 WHERE id = 2;',
          hints: ['SET บอกว่าจะเปลี่ยนอะไร WHERE บอกว่าแถวไหน', 'UPDATE menu SET price = ... WHERE id = ...;'],
          check: (rows, db) => {
            const all = db.prepare('SELECT * FROM menu ORDER BY id').all();
            if (all.filter((d) => d.price === 70).length > 1) return 'อุ๊ย ราคา 70 ทั้งร้านเลย ลืม WHERE หรือเปล่า';
            return all.map((d) => d.price).join() === '50,70,55,120,40' ? '' : 'ราคายังไม่ตรงโจทย์ ดูตารางด้านล่างว่าแถวไหนเปลี่ยน';
          },
        },
        {
          type: 'sql', title: 'เลิกขายหนึ่งเมนู', seed, table: 'menu',
          body: '<p>ลบ <b>ต้มยำทะเล</b> (id 4) ออกจากเมนู จานอื่นต้องอยู่ครบ</p>',
          starter: '', solution: 'DELETE FROM menu WHERE id = 4;',
          hints: ['ใช้ DELETE FROM', 'อย่าลืม WHERE id = 4'],
          check: (rows, db) => {
            const all = db.prepare('SELECT * FROM menu ORDER BY id').all();
            if (all.length === 0) return 'ของหายทั้งตู้ โชคดีที่นี่เป็นห้องฝึก เติม WHERE แล้วลองใหม่';
            return all.map((d) => d.id).join() === '1,2,3,5' ? '' : 'ยังลบไม่ตรงจาน';
          },
        },
      ],
      cards: [
        { q: 'CRUD ย่อมาจากอะไร ตรงกับ SQL คำไหน', a: 'Create = INSERT, Read = SELECT, Update = UPDATE, Delete = DELETE' },
        { q: 'UPDATE หรือ DELETE โดยไม่มี WHERE จะเกิดอะไร', a: 'โดนทุกแถวในตาราง' },
      ],
    },
    {
      id: 'connect-db',
      title: 'ต่อ backend เข้ากับ database',
      minutes: 9,
      steps: [
        {
          type: 'read',
          title: 'ครัวเปิดตู้เย็นยังไง',
          body: `
            <p>เราใช้ <b>SQLite</b> ซึ่งเก็บทั้ง database ไว้ในไฟล์เดียว และ Node.js มีมาให้แล้ว ไม่ต้องติดตั้งเพิ่ม</p>
            ${lines([
              ["new DatabaseSync('shop.db')", 'เปิดไฟล์ database ถ้ายังไม่มีก็สร้างให้'],
              ['db.exec(`...`)', 'สั่ง SQL ที่ไม่ต้องการคำตอบ เช่นสร้างตาราง'],
              ["db.prepare('SELECT ...').all()", 'ถามแล้วเอา<b>ทุกแถว</b> ได้เป็น array'],
              ["db.prepare('SELECT ... WHERE id = ?').get(5)", 'ถามแล้วเอา<b>แถวเดียว</b> เลข 5 จะไปแทนที่ <code>?</code>'],
            ])}
            <p>ใน route ก็แค่ถาม database แล้วส่งต่อ</p>
            ${code("app.get('/api/tables', (req, res) => {\n  const tables = db.prepare('SELECT * FROM tables').all();\n  res.json(tables);\n});")}
            <p>แอปใหญ่มักใช้ PostgreSQL หรือ MySQL แทน แต่แนวคิดและ SQL แทบเหมือนกันหมด</p>`,
        },
        {
          type: 'code', db: true,
          title: 'เมนูมาจากตู้เย็นจริง',
          body: `<p>ส่วนบนสร้างตาราง <code>menu</code> และใส่อาหารไว้ให้แล้ว เติมสอง route ให้ดึงจาก database</p>
            <ul><li><code>GET /api/menu</code> ส่งทุกแถว</li><li><code>GET /api/menu/:id</code> ส่งแถวเดียว ไม่เจอตอบ 404</li></ul>`,
          files: {
            'server.js': {
              code: `${setup}${menuTable}
app.get('/api/menu', (req, res) => {
  // ดึงอาหารทุกแถวจาก database แล้วส่งกลับ

});

app.get('/api/menu/:id', (req, res) => {
  // ดึงแถวเดียวที่ id ตรงกัน ถ้าไม่เจอตอบ 404

});

app.listen(3000);
`,
              solution: `${setup}${menuTable}
app.get('/api/menu', (req, res) => {
  const menu = db.prepare('SELECT * FROM menu').all();
  res.json(menu);
});

app.get('/api/menu/:id', (req, res) => {
  const dish = db.prepare('SELECT * FROM menu WHERE id = ?').get(req.params.id);
  if (!dish) {
    return res.status(404).json({ error: 'ไม่มีเมนูนี้' });
  }
  res.json(dish);
});

app.listen(3000);
`,
            },
          },
          tryIt: true,
          hints: [
            "route แรก: const menu = db.prepare('SELECT * FROM menu').all(); แล้ว res.json(menu);",
            "route สอง: db.prepare('SELECT * FROM menu WHERE id = ?').get(req.params.id)",
            'ถ้าไม่เจอ .get( ) จะได้ undefined ใช้ if (!dish) เหมือนบทก่อน',
          ],
          checks: [
            {
              label: 'GET /api/menu ได้อาหารจาก database',
              run: async (t) => {
                const r = await t.get('/api/menu');
                t.need(r.status === 200, `ได้ ${r.status}`);
                t.need(r.json?.length === 2 && r.json[0].name === 'กะเพราหมูสับ', 'ควรได้อาหาร 2 อย่างเป็น array ใช้ .all( )');
              },
            },
            {
              label: 'GET /api/menu/2 ได้จานเดียว',
              run: async (t) => {
                const r = await t.get('/api/menu/2');
                t.need(!Array.isArray(r.json), 'ได้เป็น array ให้ใช้ .get( ) แทน .all( )');
                t.need(r.json?.name === 'ข้าวผัดกุ้ง', 'ควรได้ข้าวผัดกุ้ง');
              },
            },
            {
              label: 'GET /api/menu/99 ตอบ 404',
              run: async (t) => {
                const r = await t.get('/api/menu/99');
                t.need(r.status === 404, `ได้ ${r.status}`);
              },
            },
            {
              label: 'เพิ่มเมนูใน database แล้วเห็นทันที',
              run: async (t) => {
                t.db("INSERT INTO menu (id, name, price) VALUES (77, 'เมนูลับ', 99)");
                const list = await t.get('/api/menu');
                const one = await t.get('/api/menu/77');
                t.db('DELETE FROM menu WHERE id = 77');
                t.need(list.json?.some?.((d) => d.name === 'เมนูลับ'), 'เกมเพิ่มเมนูใน database แล้ว แต่ GET /api/menu ไม่เห็น ต้องถาม database ใหม่ทุกครั้งใน route');
                t.need(one.json?.name === 'เมนูลับ', 'GET /api/menu/77 ไม่เห็นเมนูที่เพิ่งเพิ่ม ต้องถาม database ใน route');
              },
            },
            {
              label: 'id แปลก ๆ หลอกคำสั่ง SQL ไม่ได้',
              run: async (t) => {
                const r = await t.get('/api/menu/0 OR 1=1');
                t.need(r.status === 404, `ส่ง id เป็น "0 OR 1=1" แล้วได้ ${r.status} ค่าจากลูกค้าหลุดเข้าไปเป็นคำสั่ง ใช้ ? แล้วส่งค่าใน .get( )`);
              },
            },
          ],
          after: '<p>ในโฟลเดอร์ <code>workspace/connect-db.2</code> จะมีไฟล์ <code>shop.db</code> โผล่ขึ้นมา นั่นแหละ database ของจริง</p>',
        },
      ],
      cards: [
        { q: '.all() กับ .get() ต่างกันยังไง', a: '.all() ได้ทุกแถวเป็น array ส่วน .get() ได้แถวเดียว ถ้าไม่เจอได้ undefined' },
        { q: 'SQLite ต่างจาก PostgreSQL ยังไง', a: 'SQLite เก็บในไฟล์เดียวในเครื่อง เริ่มง่าย ส่วน PostgreSQL เป็นโปรแกรมแยก เหมาะกับแอปที่คนใช้พร้อมกันเยอะ' },
      ],
    },
    {
      id: 'save-order',
      title: 'บันทึกออเดอร์แบบไม่หายและไม่โดนเจาะ',
      minutes: 11,
      steps: [
        {
          type: 'read',
          title: 'เครื่องหมาย ? ช่วยชีวิต',
          body: `
            <p>เวลาเอาข้อมูลจากลูกค้าใส่ SQL ห้ามต่อข้อความเองแบบนี้</p>
            ${code("// อันตราย\ndb.exec(\"INSERT INTO reviews (name) VALUES ('\" + name + \"')\");")}
            <p>ถ้าลูกค้าพิมพ์ชื่อที่มีเครื่องหมาย <code>'</code> คำสั่งจะเพี้ยน และคนไม่หวังดีจะแอบใส่คำสั่ง SQL ของตัวเองเข้ามาได้ เรียกว่า <b>SQL injection</b></p>
            <p>ใช้ <code>?</code> แทน แล้วส่งค่าแยกตามลำดับ database จะมองเป็นข้อมูลล้วน ๆ ไม่ใช่คำสั่ง</p>
            ${code("const result = db\n  .prepare('INSERT INTO reviews (name, stars) VALUES (?, ?)')\n  .run(name, stars);\n\nresult.lastInsertRowid   // id ของแถวที่เพิ่งเพิ่ม")}
            <p>สรุปสามคำสั่ง: <code>.run()</code> เปลี่ยนข้อมูล, <code>.all()</code> อ่านหลายแถว, <code>.get()</code> อ่านแถวเดียว</p>`,
        },
        {
          type: 'code', db: true,
          title: 'ออเดอร์ที่ปิดร้านแล้วยังอยู่',
          body: `<p>เขียน <code>POST /api/orders</code> ให้บันทึก <code>customer</code>, <code>dish</code>, <code>qty</code> ลงตาราง <code>orders</code></p>
            <ul><li>ส่งไม่ครบตอบ 400</li><li>สำเร็จตอบ 201 พร้อม <code>id</code></li></ul><p>เกมจะปิดแล้วเปิด server ใหม่เพื่อดูว่าออเดอร์ยังอยู่</p>`,
          files: {
            'server.js': {
              code: `${setup}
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

app.post('/api/orders', (req, res) => {
  const { customer, dish, qty } = req.body;

  // 1. ตรวจว่าครบไหม ถ้าไม่ครบตอบ 400

  // 2. INSERT ลงตาราง orders โดยใช้ ?

  // 3. ตอบ 201 พร้อม id, customer, dish, qty

});

app.listen(3000);
`,
              solution: `${setup}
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

app.post('/api/orders', (req, res) => {
  const { customer, dish, qty } = req.body;

  if (!customer || !dish || !qty) {
    return res.status(400).json({ error: 'ต้องมี customer, dish และ qty' });
  }

  const result = db
    .prepare('INSERT INTO orders (customer, dish, qty) VALUES (?, ?, ?)')
    .run(customer, dish, qty);

  res.status(201).json({ id: result.lastInsertRowid, customer, dish, qty });
});

app.listen(3000);
`,
            },
          },
          tryIt: true,
          hints: [
            'if (!customer || !dish || !qty) แล้ว return ตอบ 400 เหมือนบทก่อน',
            "db.prepare('INSERT INTO orders (customer, dish, qty) VALUES (?, ?, ?)').run(customer, dish, qty)",
            'เก็บผลลัพธ์ไว้ใน const result แล้วใช้ result.lastInsertRowid เป็น id',
          ],
          checks: [
            {
              label: 'สั่งแล้วได้ 201 พร้อม id',
              run: async (t) => {
                const r = await t.send('POST', '/api/orders', { customer: 'ฟ้า', dish: 'กะเพรา', qty: 1 });
                t.need(r.status === 201, `ได้ ${r.status} ควรเป็น 201`);
                t.need(r.json?.id, 'คำตอบยังไม่มี id');
              },
            },
            {
              label: 'ข้อมูลไม่ครบ ได้ 400',
              run: async (t) => {
                const full = { customer: 'ฟ้า', dish: 'กะเพรา', qty: 1 };
                for (const field of Object.keys(full)) {
                  const r = await t.send('POST', '/api/orders', { ...full, [field]: undefined });
                  t.need(r.status === 400, `ไม่ส่ง ${field} แล้วได้ ${r.status} ควรเป็น 400`);
                }
              },
            },
            {
              label: "ข้อความที่มีเครื่องหมาย ' ก็บันทึกได้ (กัน SQL injection)",
              run: async (t) => {
                const customer = "O'Neil'); DROP TABLE orders; --";
                const r = await t.send('POST', '/api/orders', { customer, dish: "Shepherd's pie", qty: 1 });
                t.need(r.status === 201, 'คำสั่งเพี้ยนเพราะเครื่องหมายคำพูดในชื่อลูกค้าหรือชื่ออาหาร ให้ใช้ ? แทนการต่อข้อความ');
                const list = await t.get('/api/orders');
                t.need(list.json?.some((o) => o.customer === customer && o.dish === "Shepherd's pie"), 'ข้อมูลที่บันทึกไม่ตรงกับที่ส่งมา');
              },
            },
            {
              label: 'ปิด server แล้วเปิดใหม่ ออเดอร์ยังอยู่',
              run: async (t) => {
                await t.restart();
                const r = await t.get('/api/orders');
                t.need(r.json?.some((o) => o.customer === 'ฟ้า'), 'ออเดอร์หายไป ต้องบันทึกลงตาราง orders ไม่ใช่ตัวแปร');
              },
            },
          ],
          after: '<p>ตอนนี้มีครบแล้ว: ครัวรับออเดอร์ ตรวจ บันทึกลงตู้เย็น เหลือแค่โต๊ะลูกค้า</p>',
        },
      ],
      cards: [
        { q: 'SQL injection คืออะไร กันยังไง', a: 'คนแอบใส่คำสั่ง SQL มากับข้อมูล กันด้วยการใช้ ? แล้วส่งค่าแยก ไม่ต่อข้อความเอง' },
        { q: '.run() ใช้ตอนไหน', a: 'ตอนเปลี่ยนข้อมูล: INSERT, UPDATE, DELETE' },
      ],
    },
  ],
};
