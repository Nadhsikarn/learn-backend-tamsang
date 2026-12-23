import { code, lines } from './helpers.js';

// server ตัวอย่างที่ทำเสร็จแล้ว ให้ผู้เล่นลองยิง request
const sampleServer = `import express from 'express';

const app = express();
app.use(express.json());

const menu = [
  { id: 1, name: 'กะเพราหมูสับ', price: 50 },
  { id: 2, name: 'ข้าวผัดกุ้ง', price: 60 },
  { id: 3, name: 'สุกี้แห้ง', price: 55 },
];
const orders = [];

app.get('/', (req, res) => {
  res.send('ร้านตามสั่งเปิดแล้ว');
});

app.get('/api/menu', (req, res) => {
  res.json(menu);
});

app.get('/api/menu/:id', (req, res) => {
  const dish = menu.find((d) => d.id === Number(req.params.id));
  if (!dish) return res.status(404).json({ error: 'ไม่มีเมนูนี้' });
  res.json(dish);
});

app.get('/api/orders', (req, res) => {
  res.json(orders);
});

app.post('/api/orders', (req, res) => {
  const { menuId, qty } = req.body ?? {};
  if (!menuId || !qty) {
    return res.status(400).json({ error: 'ต้องบอก menuId และ qty' });
  }
  const order = { id: orders.length + 1, menuId, qty };
  orders.push(order);
  res.status(201).json(order);
});

app.listen(3000);
`;

export default {
  id: 'overview',
  title: 'รู้จักร้านทั้งร้าน',
  intro: 'ยังไม่เขียนโค้ด ดูให้เห็นก่อนว่าแต่ละส่วนคุยกันยังไง',
  lessons: [
    {
      id: 'parts',
      title: 'หน้าร้าน ครัว ตู้เย็น',
      minutes: 5,
      steps: [
        {
          type: 'read',
          title: 'แอปหนึ่งตัวก็เหมือนร้านตามสั่ง',
          body: `
            <p>ลูกค้านั่งโต๊ะ เขียนใบออเดอร์ ส่งเข้าครัว ครัวเปิดตู้เย็นหยิบของ ทำเสร็จก็ส่งจานกลับมา แอปที่ใช้ทุกวันก็ทำงานแบบเดียวกัน</p>
            <dl class="terms">
              <div data-art="customer"><dt>โต๊ะลูกค้า คือ Frontend</dt><dd><b>น้องกระเทียม</b> ส่วนที่คนเห็นและกดได้ เช่นหน้าเว็บ ปุ่ม ฟอร์ม</dd></div>
              <div data-art="bill"><dt>ใบออเดอร์ คือ API</dt><dd><b>น้องบิล</b> รูปแบบที่ตกลงกันไว้ว่าจะขออะไร เขียนยังไง และจะได้อะไรกลับมา</dd></div>
              <div data-art="cook"><dt>ครัว คือ Backend</dt><dd><b>ป้าพริก</b> โปรแกรมที่รับคำขอ ตรวจว่าถูกต้องไหม แล้วลงมือทำ คนใช้มองไม่เห็นส่วนนี้</dd></div>
              <div data-art="fridge"><dt>ตู้เย็น คือ Database</dt><dd><b>พี่เย็น</b> ที่เก็บข้อมูลถาวร ปิดร้านแล้วเปิดใหม่ของก็ยังอยู่</dd></div>
            </dl>
            <p>แถบด้านบนของห้องฝึกจะวาดเส้นทางนี้ให้ดูทุกครั้งที่มี request วิ่งจริง</p>`,
        },
        {
          type: 'quiz',
          title: 'ใครทำหน้าที่นี้',
          questions: [
            {
              q: 'กดปุ่ม "สั่งอาหาร" แล้วปุ่มเปลี่ยนเป็นสีเทา ใครเป็นคนเปลี่ยนสีปุ่ม',
              options: ['Frontend', 'Backend', 'Database'],
              answer: 0,
              why: 'อะไรที่เห็นบนจอเป็นหน้าที่ของ frontend ครัวไม่ได้เดินมาทาสีโต๊ะ',
            },
            {
              q: 'ใครควรเป็นคนตัดสินว่า "ออเดอร์นี้จำนวนติดลบ ไม่รับ"',
              options: ['Frontend อย่างเดียวก็พอ', 'Backend ต้องตรวจเสมอ', 'ไม่ต้องตรวจ'],
              answer: 1,
              why: 'ใครก็ยิง request ตรงเข้าครัวได้โดยไม่ผ่านหน้าเว็บ backend จึงต้องตรวจเองเสมอ ส่วน frontend ตรวจด้วยได้เพื่อให้คนใช้รู้ตัวเร็ว',
            },
            {
              q: 'ทำไมไม่ให้ frontend เปิด database เองเลย',
              options: ['เพราะ database ช้า', 'เพราะโค้ด frontend อยู่ในเครื่องลูกค้า ใครก็เปิดดูรหัสผ่านได้', 'เพราะ frontend ใช้คนละภาษา'],
              answer: 1,
              why: 'โค้ดหน้าเว็บถูกส่งไปที่เครื่องลูกค้าทั้งหมด ถ้าใส่รหัส database ไว้ก็เท่ากับแจกกุญแจตู้เย็นให้ทุกโต๊ะ',
            },
          ],
        },
        {
          type: 'order',
          title: 'เรียงเส้นทางของหนึ่งออเดอร์',
          prompt: 'ลูกค้ากดสั่งกะเพรา 1 จาน เกิดอะไรขึ้นก่อนหลัง',
          items: [
            'ลูกค้ากดปุ่มสั่งบนหน้าเว็บ',
            'Frontend ส่ง request ไปที่ backend',
            'Backend ตรวจว่าออเดอร์กรอกครบไหม',
            'Backend บันทึกออเดอร์ลง database',
            'Backend ส่ง response กลับว่ารับแล้ว',
            'Frontend แสดงข้อความ "สั่งแล้ว"',
          ],
          why: 'เวลาแอปพัง ให้ไล่ตามเส้นนี้ทีละช่วง จะรู้ว่าขาดตรงไหน',
        },
      ],
      cards: [
        { q: 'Backend ทำหน้าที่อะไร', a: 'รับคำขอ ตรวจความถูกต้อง ทำงานกับ database แล้วส่งคำตอบกลับ (คือครัว)' },
        { q: 'ทำไมห้ามให้ frontend ต่อ database ตรง ๆ', a: 'โค้ด frontend อยู่ในเครื่องลูกค้า ใครก็เปิดดูรหัสได้ ต้องผ่าน backend ก่อน' },
      ],
    },
    {
      id: 'request',
      title: 'อ่านใบออเดอร์หนึ่งใบ',
      minutes: 7,
      steps: [
        {
          type: 'read',
          title: 'Request มีอะไรอยู่ข้างใน',
          body: `
            <p>คำขอที่ส่งเข้าครัวเรียกว่า <b>request</b> ทุกใบมีสองอย่างนี้เสมอ</p>
            ${lines([
              ['GET', '<b>Method</b> คืออยากให้ทำอะไร'],
              ['/api/menu', '<b>Path</b> คือเรื่องอะไร'],
            ])}
            <p>Method ที่ใช้บ่อยมี 4 ตัว</p>
            ${lines([
              ['GET', 'ขอดู ไม่แก้อะไร'],
              ['POST', 'เพิ่มของใหม่'],
              ['PATCH', 'แก้ของเดิมบางส่วน'],
              ['DELETE', 'ลบ'],
            ])}
            <p>POST กับ PATCH มักแนบรายละเอียดไปด้วย เรียกว่า <b>body</b> เขียนเป็นรูปแบบที่ชื่อ <b>JSON</b></p>
            ${code('{ "name": "ฟ้า", "stars": 5 }', 'json')}
            <p>JSON คือชื่อคู่กับค่า ชื่อต้องอยู่ใน <code>" "</code> ค่าที่เป็นข้อความก็ต้องใส่ ส่วนตัวเลขไม่ต้อง คั่นด้วย <code>:</code> และแต่ละคู่คั่นด้วยลูกน้ำ</p>`,
        },
        {
          type: 'request',
          title: 'ลองส่งใบออเดอร์จริง',
          body: `<p>มีครัวตัวอย่างเปิดรออยู่ในเครื่องแล้ว คิดเองว่าต้องใช้ method อะไร และ path อะไร แล้วกดส่ง</p>
            <p>กติกาตั้งชื่อ path ของครัวนี้</p><ul><li>ขึ้นต้นด้วย <code>/api</code> เสมอ</li><li>ตามด้วยชื่อของ: อาหารคือ <code>menu</code> ออเดอร์คือ <code>orders</code></li><li>ถ้าอยากได้ชิ้นเดียว ต่อท้ายด้วย id ของชิ้นนั้น</li></ul>`,
          files: { 'server.js': { code: sampleServer, locked: true } },
          hints: [
            'ทุกข้อเป็นการขอดูเฉย ๆ ไม่ได้เพิ่มหรือแก้อะไร ควรใช้ method ไหน',
            'ต่อ path ทีละท่อนด้วย / เช่นถ้าครัวมีโต๊ะ (tables) โต๊ะทั้งหมดจะอยู่ที่ /api/tables และโต๊ะ 5 อยู่ที่ /api/tables/5',
            'id ของข้าวผัดกุ้งอยู่ในคำตอบของข้อแรก ลองส่งข้อแรกแล้วอ่านดู',
          ],
          goals: [
            { label: 'ขอดูอาหารทั้งหมดในร้าน', test: (r) => r.method === 'GET' && r.path === '/api/menu' && r.status === 200 },
            { label: 'ขอดูเฉพาะข้าวผัดกุ้งจานเดียว', test: (r) => r.method === 'GET' && r.path === '/api/menu/2' && r.status === 200 },
            { label: 'ขอดูออเดอร์ทั้งหมด', test: (r) => r.method === 'GET' && r.path === '/api/orders' && r.status === 200 },
          ],
          after: '<p>สังเกตว่า path เดียวกันขึ้นต้น <code>/api/menu</code> แต่ใส่เลขต่อท้ายได้ของชิ้นเดียว เลขแบบนี้เรียกว่า <b>id</b></p>',
        },
      ],
      cards: [
        { q: 'GET กับ POST ต่างกันยังไง', a: 'GET ขอดูอย่างเดียว ส่วน POST ส่งข้อมูลไปเพิ่มของใหม่' },
        { q: 'body ของ request คืออะไร', a: 'รายละเอียดที่แนบไปกับคำขอ มักเขียนเป็น JSON คือชื่อคู่กับค่า' },
      ],
    },
    {
      id: 'response',
      title: 'ครัวตอบกลับว่าอะไร',
      minutes: 7,
      steps: [
        {
          type: 'read',
          title: 'เลข status บอกผลในสามหลัก',
          body: `
            <p>ทุก <b>response</b> มีเลข status ติดมาด้วย ดูเลขตัวแรกก่อนก็รู้เรื่องแล้ว</p>
            ${lines([
              ['200 OK', 'สำเร็จ'],
              ['201 Created', 'สำเร็จ และสร้างของใหม่แล้ว'],
              ['400 Bad Request', 'คนขอส่งข้อมูลมาไม่ถูกหรือไม่ครบ'],
              ['404 Not Found', 'ไม่มีสิ่งที่ขอ'],
              ['500 Server Error', 'ครัวพังเอง โค้ด backend มีปัญหา'],
            ])}
            <p>จำง่าย ๆ: <b>2</b> สำเร็จ, <b>4</b> คนขอผิด, <b>5</b> ครัวผิด</p>`,
        },
        {
          type: 'request',
          title: 'ทำให้ครัวตอบให้ครบทุกแบบ',
          body: `<p>ใช้ครัวตัวเดิม กติกา path เดิม คราวนี้ตั้งใจทำผิดบ้าง จะได้จำหน้าตา error ได้</p>
            <p>ถ้าเลือก method ที่ส่งของไปด้วยได้ จะมีช่อง body โผล่มา ครัวนี้รับออเดอร์เป็น JSON ที่มีสองช่อง</p><ul><li><code>menuId</code> หมายเลขอาหาร</li><li><code>qty</code> จำนวนจาน</li></ul>`,
          files: { 'server.js': { code: sampleServer, locked: true } },
          hints: [
            'การสั่งอาหารคือการเพิ่มออเดอร์ใหม่ ใช้ method ที่แปลว่าเพิ่ม แล้วส่งไปที่ path ของออเดอร์',
            'เขียน body แบบ { "ชื่อช่อง": ตัวเลข, "ชื่อช่อง": ตัวเลข } ชื่อช่องต้องมีเครื่องหมายคำพูด',
            'อยากได้ 400 ให้ส่งแบบเดิมแต่ตัดออกหนึ่งช่อง ส่วน 404 ให้ขออาหารด้วย id ที่ร้านไม่น่าจะมี',
          ],
          goals: [
            { label: 'สั่งอาหารหมายเลข 1 จำนวน 2 จาน ให้สำเร็จ (201)', test: (r) => r.status === 201 && Number(r.json?.menuId) === 1 && Number(r.json?.qty) === 2 },
            { label: 'สั่งแบบข้อมูลไม่ครบ ให้ครัวตอบ 400', test: (r) => r.method === 'POST' && r.status === 400 },
            { label: 'ขอดูอาหารจานเดียวที่ร้านไม่มี ให้ครัวตอบ 404', test: (r) => r.path.startsWith('/api/menu/') && r.status === 404 },
          ],
          after: '<p>error ไม่ได้แปลว่าแอปพังเสมอไป 400 กับ 404 คือครัวกำลังบอกเราอย่างสุภาพว่าต้องแก้อะไร</p>',
        },
        {
          type: 'quiz',
          title: 'เห็นเลขนี้ ไปดูที่ไหน',
          questions: [
            {
              q: 'หน้าเว็บขึ้น 500 ควรเริ่มดูที่ไหน',
              options: ['ข้อความ error ในหน้าต่างที่รัน backend', 'สีของปุ่ม', 'ความเร็วเน็ต'],
              answer: 0,
              why: 'ขึ้นต้นด้วย 5 คือโค้ดฝั่ง server พัง รายละเอียดจะอยู่ในหน้าต่างที่รัน server',
            },
            {
              q: 'ได้ 404 ทั้งที่มั่นใจว่าเขียน route ไว้แล้ว สาเหตุที่เจอบ่อยที่สุดคืออะไร',
              options: ['Database เต็ม', 'Path หรือ method ไม่ตรงกับที่เขียนไว้', 'JSON ผิดรูปแบบ'],
              answer: 1,
              why: 'เช่นเขียน /api/orders แต่เรียก /api/order หรือเขียนรับ POST แต่ส่ง GET ไป',
            },
          ],
        },
      ],
      cards: [
        { q: 'Status 2xx, 4xx, 5xx ต่างกันยังไง', a: '2 สำเร็จ, 4 คนขอส่งมาผิด, 5 backend พังเอง' },
        { q: 'สร้างของใหม่สำเร็จ ควรตอบ status อะไร', a: '201 Created' },
      ],
    },
  ],
};
