import { code, lines } from './helpers.js';

const menuLines = `const menu = [
  { id: 1, name: 'กะเพราหมูสับ', price: 50 },
  { id: 2, name: 'ข้าวผัดกุ้ง', price: 60 },
  { id: 3, name: 'สุกี้แห้ง', price: 55 },
];`;

export default {
  id: 'backend',
  title: 'เปิดครัวของตัวเอง',
  intro: 'เขียน backend จริงด้วย Node.js และ Express ทีละไม่กี่บรรทัด',
  lessons: [
    {
      id: 'js-basics',
      title: 'JavaScript เท่าที่ต้องใช้',
      minutes: 6,
      steps: [
        {
          type: 'read',
          title: 'รู้สี่อย่างนี้ก็เริ่มได้',
          body: `
            <p><b>ตัวแปร</b> คือกล่องแปะชื่อ</p>
            ${code("const shopName = 'ร้านป้าแจ๋ว';\nconst price = 50;")}
            <p>ข้อความต้องอยู่ใน <code>' '</code> ส่วนตัวเลขไม่ต้อง</p>
            <p><b>Object</b> คือกล่องที่มีหลายช่อง หยิบของด้วยจุด</p>
            ${code("const dish = { name: 'กะเพรา', price: 50 };\ndish.price   // 50")}
            <p><b>Array</b> คือรายการของหลายชิ้น</p>
            ${code("const menu = [dish, { name: 'ข้าวผัด', price: 60 }];\nmenu.length  // 2")}
            <p><b>Function</b> คือชุดคำสั่งที่เก็บไว้เรียกทีหลัง รับของเข้าในวงเล็บ</p>
            ${code('const double = (n) => {\n  return n * 2;\n};\ndouble(50)   // 100')}
            <p>รูปแบบ <code>( ) =&gt; { }</code> จะเจอตลอดใน backend อ่านว่า "เมื่อถูกเรียก ให้ทำสิ่งที่อยู่ในปีกกา"</p>`,
        },
        {
          type: 'quiz',
          title: 'อ่านโค้ดออกไหม',
          questions: [
            {
              q: "const dish = { name: 'สุกี้', price: 55 } ถ้าอยากได้เลข 55 ต้องเขียนยังไง",
              options: ['dish.price', 'price.dish', "dish('price')"],
              answer: 0,
              why: 'ชื่อกล่องก่อน แล้วจุด แล้วชื่อช่อง',
            },
            {
              q: 'ข้อไหนเป็น array',
              options: ["{ name: 'กะเพรา' }", "['กะเพรา', 'ข้าวผัด']", "'กะเพรา, ข้าวผัด'"],
              answer: 1,
              why: 'array ใช้วงเล็บเหลี่ยม [ ] ส่วน object ใช้ปีกกา { }',
            },
            {
              q: 'โค้ดในปีกกาของ (n) => { return n * 2 } ทำงานเมื่อไหร่',
              options: ['ทันทีที่เปิดไฟล์', 'เมื่อมีคนเรียกใช้ function นี้', 'ทุก 1 วินาที'],
              answer: 1,
              why: 'เขียนไว้เฉย ๆ ยังไม่ทำงาน ต้องรอถูกเรียก backend ใช้หลักนี้: เขียนเตรียมไว้ รอ request เข้ามา',
            },
          ],
        },
      ],
      cards: [
        { q: 'Object กับ array ใช้วงเล็บแบบไหน', a: 'Object ใช้ { } เก็บช่องที่มีชื่อ ส่วน array ใช้ [ ] เก็บของเป็นรายการ' },
        { q: '(req, res) => { ... } อ่านว่าอะไร', a: 'Function ที่รับ req กับ res เข้ามา แล้วทำสิ่งในปีกกาเมื่อถูกเรียก' },
      ],
    },
    {
      id: 'first-server',
      title: 'Server ตัวแรก',
      minutes: 8,
      steps: [
        {
          type: 'read',
          title: 'โครงของ server มีแค่สี่ท่อน',
          body: `
            <p><b>Express</b> คือชุดเครื่องครัวสำเร็จรูปสำหรับเขียน backend ด้วย JavaScript</p>
            ${lines([
              ["import express from 'express';", 'หยิบ Express มาใช้'],
              ['const app = express();', 'เปิดครัว ตั้งชื่อว่า app'],
              ["app.get('/', (req, res) => { ... });", 'บอกว่าเมื่อมีคนขอ <code>GET /</code> ให้ทำอะไร เรียกว่า <b>route</b>'],
              ['app.listen(3000);', 'เริ่มรอรับออเดอร์ที่ประตูหมายเลข 3000 เรียกว่า <b>port</b>'],
            ])}
            <p>ในวงเล็บของ route มีสองตัวเสมอ: <code>req</code> คือใบออเดอร์ที่เข้ามา และ <code>res</code> คือจานที่จะส่งกลับ</p>
            ${code("app.get('/hello', (req, res) => {\n  res.send('สวัสดี');\n});")}
            <p><b>Path คือประตูของร้าน</b> แต่ละ route เฝ้าประตูบานเดียว</p>
            ${lines([
              ['/', 'ประตูหน้าร้าน คือหน้าแรกสุด <code>/</code> ตัวเดียวก็เป็น path ที่ครบแล้ว ไม่ต้องมีคำต่อท้าย'],
              ['/hello', 'ประตูอีกบานชื่อ hello เป็นคนละบานกับ <code>/</code>'],
              ['/api/menu', 'ประตูที่ชื่อยาวขึ้น ก็นับเป็นอีกบานหนึ่ง'],
            ])}
            <p>ครัวเทียบ path กับที่เขียนไว้ใน route ถ้าไม่มีบานไหนตรงเลยจะตอบ 404 ถึงโค้ดข้างในจะถูกหมดก็ตาม</p>
            <p class="warn"><b>ตัวอย่างมีไว้ดูโครง</b> พอทำโจทย์ ให้เปลี่ยน path และข้อความตามที่โจทย์ขอเสมอ</p>`,
        },
        {
          type: 'code',
          title: 'เขียน route แรก',
          body: `<p>ทำให้ <code>GET /</code> ตอบข้อความว่า <b>ครัวเปิดแล้ว</b></p>
            <p>พิมพ์ในช่องโค้ด แล้วกด "ตรวจงาน" เกมจะเปิดไฟล์นี้เป็น server จริงในเครื่อง</p>`,
          files: {
            'server.js': {
              code: `import express from 'express';

const app = express();

// เขียน route ตรงนี้


app.listen(3000);
`,
              solution: `import express from 'express';

const app = express();

app.get('/', (req, res) => {
  res.send('ครัวเปิดแล้ว');
});

app.listen(3000);
`,
            },
          },
          tryIt: true,
          hints: [
            'หน้าตาเหมือนตัวอย่าง /hello ในหน้าก่อน เปลี่ยนแค่ path กับข้อความ',
            "เริ่มด้วย app.get('/', (req, res) => { แล้วปิดท้ายด้วย });",
            "บรรทัดข้างในคือ res.send('ครัวเปิดแล้ว');",
          ],
          checks: [
            {
              label: 'GET / ตอบ 200',
              run: async (t) => {
                const r = await t.get('/');
                t.need(r.status === 200, r.status === 404 ? 'ได้ 404 แปลว่ายังไม่มี route ไหนเฝ้าประตู / (หน้าแรกสุด) เทียบ path ในโค้ดกับโจทย์ทีละตัวอักษร' : `ได้ ${r.status} ควรเป็น 200`);
              },
            },
            {
              label: 'ข้อความคือ "ครัวเปิดแล้ว"',
              run: async (t) => {
                const r = await t.get('/');
                t.need(r.status === 200, 'ยังเข้าประตู / ไม่ได้ เลยยังไม่เห็นข้อความ แก้ข้อบนให้ผ่านก่อน');
                t.need(r.text.includes('ครัวเปิดแล้ว'), `ตอนนี้ตอบว่า "${r.text.slice(0, 60)}"`);
              },
            },
          ],
          after: '<p>นี่คือ backend ของจริง ระหว่างที่หน้านี้เปิดอยู่ กดลิงก์ "เปิดในแท็บใหม่" แล้วดูว่าเบราว์เซอร์ได้คำตอบจากโค้ดที่เพิ่งเขียน</p>',
        },
      ],
      cards: [
        { q: 'Route คืออะไร', a: "คำสั่งที่จับคู่ method กับ path เช่น app.get('/api/menu', ...) ว่าถ้ามีคนขอแบบนี้ให้ทำอะไร" },
        { q: 'req กับ res คืออะไร', a: 'req คือคำขอที่เข้ามา ส่วน res คือสิ่งที่ใช้ส่งคำตอบกลับ' },
        { q: 'app.listen(3000) ทำอะไร', a: 'เปิด server รอรับ request ที่ port 3000 ถ้าไม่มีบรรทัดนี้ server จะไม่รับใครเลย' },
      ],
    },
    {
      id: 'json-menu',
      title: 'ส่งเมนูเป็น JSON',
      minutes: 7,
      steps: [
        {
          type: 'read',
          title: 'ส่งข้อมูลให้โปรแกรมอ่าน ใช้ res.json',
          body: `
            <p><code>res.send('ข้อความ')</code> เหมาะให้คนอ่าน แต่หน้าเว็บอยากได้ข้อมูลเป็นชิ้น ๆ เอาไปจัดวางเอง ให้ใช้ <code>res.json( )</code></p>
            ${code("app.get('/api/shop', (req, res) => {\n  res.json({ name: 'ร้านป้าแจ๋ว', open: true });\n});")}
            <p>ใส่ object หรือ array ลงไปได้เลย Express แปลงเป็น JSON ให้</p>
            <p><b>แล้วใช้ <code>res.send</code> ส่ง array ได้ไหม</b> ได้ผลเหมือนกัน เพราะ <code>res.send</code> เดาจากชนิดของที่ใส่เข้าไป</p>
            ${lines([
              ["res.send('สวัสดี')", 'เห็นว่าเป็นข้อความ ส่งไปแบบหน้าเว็บ (HTML)'],
              ['res.send(menu)', 'เห็นว่าเป็น array เลยแอบเรียก <code>res.json</code> ให้'],
              ['res.json(menu)', 'เป็น JSON เสมอ ไม่ต้องเดา'],
            ])}
            <p>ทำ API ให้ใช้ <code>res.json</code> ตลอด คนอ่านโค้ดรู้ทันทีว่าส่งข้อมูล และผลไม่เปลี่ยนไปตามชนิดของที่ใส่ เกมนี้จะตรวจเรื่องนี้ด้วย</p>
            <p>ทำไม path ขึ้นต้นด้วย <code>/api</code>? เป็นธรรมเนียมให้แยกออกว่าอันไหนส่งข้อมูล อันไหนส่งหน้าเว็บ</p>`,
        },
        {
          type: 'code',
          title: 'เปิดเมนูให้ลูกค้าดู',
          body: '<p>มีรายการอาหารเก็บใน <code>menu</code> ให้แล้ว เขียน route <code>GET /api/menu</code> ที่ส่ง <code>menu</code> กลับไปทั้งก้อนในแบบที่โปรแกรมเอาไปใช้ต่อได้</p>',
          files: {
            'server.js': {
              code: `import express from 'express';

const app = express();

${menuLines}

// เขียน route GET /api/menu ตรงนี้


app.listen(3000);
`,
              solution: `import express from 'express';

const app = express();

${menuLines}

app.get('/api/menu', (req, res) => {
  res.json(menu);
});

app.listen(3000);
`,
            },
          },
          tryIt: true,
          hints: ["path คือ '/api/menu'", 'menu เป็นชื่อตัวแปร ไม่ต้องใส่เครื่องหมายคำพูด', 'บรรทัดข้างในคือ res.json(menu);'],
          checks: [
            {
              label: 'GET /api/menu ตอบ 200 เป็น JSON',
              run: async (t) => {
                const r = await t.get('/api/menu');
                t.need(r.status === 200, `ได้ ${r.status} เช็กว่า path ตรงกับ /api/menu ไหม`);
                t.need(r.type.includes('json'), 'คำตอบยังไม่ใช่ JSON ใช้ res.json( )');
              },
            },
            {
              label: 'ได้อาหารครบ 3 อย่าง',
              run: async (t) => {
                const r = await t.get('/api/menu');
                t.need(Array.isArray(r.json) && r.json.length === 3, 'ต้องส่ง menu ทั้งก้อน ไม่ใช่ข้อความคำว่า menu');
                t.need(r.json[0].name === 'กะเพราหมูสับ', 'ข้อมูลเมนูเปลี่ยนไปจากที่ให้มา');
              },
            },
          ],
          after: '<p>เพิ่งสร้าง API ตัวแรก ใครก็ตามที่รู้ที่อยู่นี้ ขอเมนูไปแสดงในแบบของตัวเองได้</p>',
        },
      ],
      cards: [{ q: 'res.send กับ res.json ใช้ต่างกันยังไง', a: 'res.json ส่งเป็น JSON เสมอ ใช้กับ API ส่วน res.send เดาตามชนิดของที่ใส่ ข้อความจะไปแบบหน้าเว็บ จึงเหมาะกับข้อความธรรมดา' }],
    },
    {
      id: 'route-params',
      title: 'ขอจานเดียว และบอกว่าไม่มี',
      minutes: 9,
      steps: [
        {
          type: 'read',
          title: 'ช่องว่างใน path',
          body: `
            <p>ไม่ต้องเขียน route แยกให้อาหารทุกจาน ใส่ <code>:id</code> เป็นช่องว่างไว้ แล้วอ่านค่าจาก <code>req.params.id</code></p>
            ${code("app.get('/api/tables/:id', (req, res) => {\n  const table = tables.find((t) => t.id === Number(req.params.id));\n  res.json(table);\n});")}
            ${lines([
              ['req.params.id', 'ค่าที่อยู่ใน path เป็น<b>ข้อความ</b>เสมอ เช่น "2"'],
              ['Number( )', 'แปลงข้อความเป็นตัวเลข จะได้เทียบกับ id ที่เป็นเลขได้'],
              ['.find( )', 'หาชิ้นแรกที่ตรงเงื่อนไข ถ้าไม่เจอได้ <code>undefined</code>'],
            ])}
            <p>ถ้าไม่เจอต้องบอกให้ชัด แล้ว <code>return</code> เพื่อหยุด ไม่ให้โค้ดข้างล่างทำต่อ</p>
            ${code("if (!table) {\n  return res.status(404).json({ error: 'ไม่มีโต๊ะนี้' });\n}")}`,
        },
        {
          type: 'code',
          title: 'หาอาหารจากหมายเลข',
          body: `<p>เขียน <code>GET /api/menu/:id</code></p><ul><li>เจอ: ส่งอาหารจานนั้นกลับ</li><li>ไม่เจอ: ตอบ 404 พร้อม <code>{ error: '...' }</code></li></ul>`,
          files: {
            'server.js': {
              code: `import express from 'express';

const app = express();

${menuLines}

app.get('/api/menu', (req, res) => {
  res.json(menu);
});

app.get('/api/menu/:id', (req, res) => {
  // 1. หาอาหารใน menu ที่ id ตรงกับ req.params.id

  // 2. ถ้าไม่เจอ ตอบ 404

  // 3. ถ้าเจอ ส่งกลับ

});

app.listen(3000);
`,
              solution: `import express from 'express';

const app = express();

${menuLines}

app.get('/api/menu', (req, res) => {
  res.json(menu);
});

app.get('/api/menu/:id', (req, res) => {
  const dish = menu.find((d) => d.id === Number(req.params.id));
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
            'ดูตัวอย่าง tables ในหน้าก่อน เปลี่ยน tables เป็น menu',
            'const dish = menu.find((d) => d.id === Number(req.params.id));',
            "if (!dish) { return res.status(404).json({ error: 'ไม่มีเมนูนี้' }); } แล้วตามด้วย res.json(dish);",
          ],
          checks: [
            {
              label: 'GET /api/menu/2 ได้ข้าวผัดกุ้ง',
              run: async (t) => {
                const r = await t.get('/api/menu/2');
                t.need(r.status === 200, `ได้ ${r.status} ถ้าเป็น 404 เช็กว่าแปลง id ด้วย Number( ) แล้วหรือยัง`);
                t.need(r.json?.name === 'ข้าวผัดกุ้ง', 'ได้ของผิดจาน เช็กเงื่อนไขใน find');
              },
            },
            {
              label: 'ใช้ได้กับหมายเลขอื่นด้วย',
              run: async (t) => {
                const r = await t.get('/api/menu/3');
                t.need(r.json?.name === 'สุกี้แห้ง', 'หมายเลข 3 ควรได้สุกี้แห้ง อย่าล็อกเลขไว้ในโค้ด');
              },
            },
            {
              label: 'GET /api/menu/99 ตอบ 404 พร้อมคำอธิบาย',
              run: async (t) => {
                const r = await t.get('/api/menu/99');
                t.need(r.status === 404, `ได้ ${r.status} ต้องเช็กก่อนว่าเจอไหม`);
                t.need(r.json?.error, 'ตอบ 404 แล้ว แต่ยังไม่มี { error: "..." } บอกเหตุผล');
              },
            },
          ],
          after: '<p>คิดเผื่อกรณี "ไม่เจอ" ตั้งแต่แรก เป็นนิสัยที่แยก backend ที่ใช้ได้จริงออกจากตัวทดลอง</p>',
        },
      ],
      cards: [
        { q: "ใน app.get('/api/menu/:id') อ่านค่า id จากไหน", a: 'req.params.id ซึ่งเป็นข้อความเสมอ ถ้าจะเทียบกับตัวเลขต้องใช้ Number( )' },
        { q: 'ทำไมต้อง return ก่อน res.status(404).json(...)', a: 'เพื่อหยุด function ตรงนั้น ไม่งั้นโค้ดจะไปส่งคำตอบซ้ำอีกครั้งแล้ว error' },
      ],
    },
    {
      id: 'post-order',
      title: 'รับออเดอร์ด้วย POST',
      minutes: 10,
      steps: [
        {
          type: 'read',
          title: 'อ่าน body และไม่เชื่อลูกค้าง่าย ๆ',
          body: `
            <p>ข้อมูลที่ลูกค้าส่งมาอยู่ใน <code>req.body</code> แต่ต้องบอก Express ก่อนว่าให้แกะ JSON ให้ด้วยบรรทัดนี้ วางไว้ก่อน route ทั้งหมด</p>
            ${code('app.use(express.json());')}
            <p>แล้วทำสามจังหวะเดิมทุกครั้ง: <b>หยิบ ตรวจ ทำ</b></p>
            ${code(`app.post('/api/reviews', (req, res) => {
  const { name, stars } = req.body;            // หยิบ

  if (!name || !stars) {                       // ตรวจ
    return res.status(400).json({ error: 'ต้องมี name และ stars' });
  }

  const review = { id: reviews.length + 1, name, stars };   // ทำ
  reviews.push(review);
  res.status(201).json(review);
});`)}
            <p><code>const { name, stars } = req.body</code> คือวิธีเขียนสั้น ๆ ของการหยิบสองช่องออกมาเป็นตัวแปร ส่วน <code>.push( )</code> คือเพิ่มของต่อท้าย array</p>`,
        },
        {
          type: 'code',
          title: 'รับออเดอร์แรกของร้าน',
          body: `<p>เขียน <code>POST /api/orders</code> ที่รับ <code>menuId</code> กับ <code>qty</code></p>
            <ul><li>ส่งมาไม่ครบ: ตอบ 400 พร้อม error</li><li>ครบ: เก็บลง <code>orders</code> แล้วตอบ 201 พร้อมออเดอร์ที่มี <code>id</code></li></ul>`,
          files: {
            'server.js': {
              code: `import express from 'express';

const app = express();
// 1. บอก Express ให้แกะ JSON จาก body

const orders = [];

app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  // 2. หยิบ menuId กับ qty จาก req.body

  // 3. ตรวจว่าครบไหม ถ้าไม่ครบตอบ 400

  // 4. สร้าง order เก็บลง orders แล้วตอบ 201

});

app.listen(3000);
`,
              solution: `import express from 'express';

const app = express();
app.use(express.json());

const orders = [];

app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const { menuId, qty } = req.body;

  if (!menuId || !qty) {
    return res.status(400).json({ error: 'ต้องบอก menuId และ qty' });
  }

  const order = { id: orders.length + 1, menuId, qty };
  orders.push(order);
  res.status(201).json(order);
});

app.listen(3000);
`,
            },
          },
          tryIt: true,
          hints: [
            'app.use(express.json()); ต้องอยู่เหนือ route ถ้าลืม req.body จะเป็น undefined',
            'const { menuId, qty } = req.body; แล้วเช็ก if (!menuId || !qty)',
            'const order = { id: orders.length + 1, menuId, qty }; แล้ว orders.push(order); แล้ว res.status(201).json(order);',
          ],
          checks: [
            {
              label: 'สั่งครบ ได้ 201 และมี id',
              run: async (t) => {
                const r = await t.send('POST', '/api/orders', { menuId: 1, qty: 2 });
                t.need(r.status !== 500, 'server error มักเกิดจากลืม app.use(express.json()) ทำให้ req.body ว่าง');
                t.need(r.status === 201, `ได้ ${r.status} ควรเป็น 201`);
                t.need(r.json?.id && r.json.menuId === 1 && r.json.qty === 2, 'คำตอบต้องมี id, menuId และ qty');
              },
            },
            {
              label: 'ไม่บอกจำนวน ได้ 400',
              run: async (t) => {
                const r = await t.send('POST', '/api/orders', { menuId: 1 });
                t.need(r.status === 400, `ได้ ${r.status} ต้องตรวจก่อนบันทึก`);
                t.need(r.json?.error, 'บอกเหตุผลใน { error: "..." } ด้วย');
              },
            },
            {
              label: 'ไม่บอกหมายเลขอาหาร ก็ได้ 400',
              run: async (t) => {
                const r = await t.send('POST', '/api/orders', { qty: 2 });
                t.need(r.status === 400, `ได้ ${r.status} ต้องตรวจให้ครบทั้งสองช่อง`);
              },
            },
            {
              label: 'ออเดอร์ที่ผ่านถูกเก็บไว้ ออเดอร์ที่ผิดไม่ถูกเก็บ',
              run: async (t) => {
                const r = await t.get('/api/orders');
                t.need(r.json?.length === 1, `ควรมี 1 ออเดอร์ แต่มี ${r.json?.length ?? 0}`);
              },
            },
          ],
          after: `<p>ลองคิดต่อ: ถ้าปิด server แล้วเปิดใหม่ ออเดอร์หายไหม? <b>หายหมด</b> เพราะ <code>orders</code> อยู่ในความจำชั่วคราว บทหน้าเราจะซื้อตู้เย็น</p>`,
        },
      ],
      cards: [
        { q: 'req.body เป็น undefined ต้องเช็กอะไรก่อน', a: 'มี app.use(express.json()) อยู่เหนือ route หรือยัง และคนส่งใส่ Content-Type: application/json ไหม' },
        { q: 'สามจังหวะของ route ที่รับข้อมูลคืออะไร', a: 'หยิบ (จาก req.body), ตรวจ (ไม่ครบตอบ 400), ทำ (บันทึกแล้วตอบ 201)' },
      ],
    },
  ],
};
