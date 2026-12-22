// สมุดโปรเจค: ช่องที่ต้องคิด วิธีตรวจ และ prompt ที่ประกอบจากคำตอบ
// การตรวจเป็นกฎง่าย ๆ (ไม่ได้ใช้ AI) ช่วยกันลืมเท่านั้น ไม่ได้ตัดสินว่าไอเดียดีไหม

const listOf = (text) => (text || '').split('\n').map((s) => s.trim()).filter(Boolean);
const long = (n) => (text) => (text || '').trim().length >= n;

export const stages = [
  {
    id: 'problem',
    title: 'ปัญหา',
    why: 'รู้ก่อนว่าทำให้ใคร แก้เรื่องอะไร ไม่งั้นจะได้แอปที่ทำงานได้แต่ไม่มีใครใช้',
    fields: [
      { id: 'project', label: 'ชื่อโปรเจค', placeholder: 'จดออเดอร์ป้าแจ๋ว', rows: 1 },
      { id: 'who', label: 'ใครจะใช้', placeholder: 'ป้าแจ๋ว เจ้าของร้านตามสั่ง 8 โต๊ะ ใช้มือถือเป็นหลัก', rows: 2 },
      { id: 'pain', label: 'ตอนนี้เขาเดือดร้อนเรื่องอะไร', placeholder: 'จดออเดอร์ลงกระดาษ ช่วงเที่ยงกระดาษหาย ทำผิดโต๊ะวันละ 3-4 ครั้ง', rows: 3 },
      { id: 'outcome', label: 'จะรู้ได้ยังไงว่าสำเร็จ', placeholder: 'ไม่มีออเดอร์หายตลอดหนึ่งสัปดาห์', rows: 2 },
    ],
    checks: [
      { label: 'ระบุคนใช้ชัด ไม่ใช่ "ทุกคน"', test: (w) => long(8)(w.who) && !/^(ทุกคน|คนทั่วไป|ใครก็ได้)/.test(w.who.trim()) },
      { label: 'เล่าปัญหาเป็นเหตุการณ์จริง (อย่างน้อยหนึ่งประโยค)', test: (w) => long(20)(w.pain) },
      { label: 'มีวิธีวัดว่าสำเร็จ', test: (w) => long(10)(w.outcome) },
    ],
    prompt: (f) => `ช่วยเป็นคนวิเคราะห์ความต้องการ (business analyst) ให้ฉันหน่อย ฉันเป็นมือใหม่

โปรเจค: ${f('project')}
คนใช้: ${f('who')}
ปัญหาตอนนี้: ${f('pain')}
ถือว่าสำเร็จเมื่อ: ${f('outcome')}

ยังไม่ต้องเขียนโค้ด ถามคำถามฉันทีละข้อ ไม่เกิน 5 ข้อ เพื่อหาจุดที่ฉันยังคิดไม่ถึง
เมื่อถามครบแล้ว สรุปปัญหาให้เหลือไม่เกิน 5 บรรทัด`,
  },
  {
    id: 'scope',
    title: 'ขอบเขต',
    why: 'รุ่นแรกทำให้เล็กที่สุดที่ยังแก้ปัญหาได้ เรียกว่า MVP รายการ "ยังไม่ทำ" สำคัญเท่ากับรายการที่ทำ',
    fields: [
      { id: 'must', label: 'รุ่นแรกต้องมี (บรรทัดละข้อ)', placeholder: 'จดออเดอร์ตามโต๊ะ\nดูออเดอร์ที่ยังไม่เสร็จ\nกดว่าเสร็จแล้ว', rows: 4 },
      { id: 'later', label: 'ยังไม่ทำในรุ่นแรก (บรรทัดละข้อ)', placeholder: 'ระบบสมาชิก\nจ่ายเงินออนไลน์', rows: 3 },
    ],
    checks: [
      { label: 'รุ่นแรกมี 1 ถึง 5 ข้อ', test: (w) => listOf(w.must).length >= 1 && listOf(w.must).length <= 5 },
      { label: 'บอกว่ายังไม่ทำอะไร อย่างน้อย 1 ข้อ', test: (w) => listOf(w.later).length >= 1 },
    ],
    prompt: (f) => `ช่วยตรวจขอบเขตรุ่นแรก (MVP) ของโปรเจค "${f('project')}"

ปัญหาที่จะแก้: ${f('pain')}
รุ่นแรกต้องมี:
${f('must', '- ')}
ยังไม่ทำ:
${f('later', '- ')}

ช่วยบอกว่า
1. มีข้อไหนตัดออกได้โดยยังแก้ปัญหานี้ได้
2. มีอะไรจำเป็นที่ฉันลืมไป
ตอบสั้น ๆ พร้อมเหตุผลข้อละหนึ่งบรรทัด ยังไม่ต้องเขียนโค้ด`,
  },
  {
    id: 'stories',
    title: 'User story',
    why: 'เล่าสิ่งที่ต้องทำจากมุมคนใช้ แล้วบอกเงื่อนไขที่ถือว่าเสร็จ (acceptance criteria) เพื่อให้ตรวจได้ว่าทำถูก',
    fields: [
      { id: 'stories', label: 'User story (บรรทัดละเรื่อง)', placeholder: 'ในฐานะเจ้าของร้าน ฉันอยากเห็นออเดอร์ที่ยังไม่เสร็จ เพื่อจะได้ทำตามคิว', rows: 5 },
      { id: 'criteria', label: 'ถือว่าเสร็จเมื่อ (บรรทัดละข้อ)', placeholder: 'เมื่อกดบันทึกโดยไม่เลือกโต๊ะ ต้องขึ้นว่าให้เลือกโต๊ะ\nเมื่อกดเสร็จแล้ว ออเดอร์ต้องหายจากหน้าคิว', rows: 5 },
    ],
    checks: [
      { label: 'ทุกเรื่องมีครบ "ในฐานะ... อยาก... เพื่อ..."', test: (w) => listOf(w.stories).length > 0 && listOf(w.stories).every((s) => /ในฐานะ/.test(s) && /อยาก|ต้องการ/.test(s) && /เพื่อ/.test(s)) },
      { label: 'มีเงื่อนไขว่าเสร็จอย่างน้อย 2 ข้อ แบบ "เมื่อ... ต้อง..."', test: (w) => listOf(w.criteria).filter((s) => /เมื่อ|ถ้า/.test(s) && /ต้อง/.test(s)).length >= 2 },
      { label: 'คิดเผื่อกรณีผิดพลาดด้วย (ไม่, ผิด, ว่าง, ซ้ำ)', test: (w) => /ไม่|ผิด|ว่าง|ซ้ำ|พัง|เกิน/.test(w.criteria || '') },
    ],
    prompt: (f) => `นี่คือ user story ของโปรเจค "${f('project')}" คนใช้คือ ${f('who')}

User story:
${f('stories', '- ')}

ถือว่าเสร็จเมื่อ:
${f('criteria', '- ')}

ช่วยเติม acceptance criteria ที่ขาด โดยเฉพาะตอนกรอกผิด ไม่มีข้อมูล และเน็ตหลุด
เขียนแบบ "เมื่อ... ต้อง..." แยกตาม story ห้ามเพิ่มฟีเจอร์ใหม่ ยังไม่ต้องเขียนโค้ด`,
  },
  {
    id: 'data',
    title: 'ข้อมูล',
    why: 'ออกแบบตู้เย็นก่อนสร้างครัว แก้ตารางตอนที่ยังไม่มีข้อมูลง่ายกว่ามาแก้ทีหลังมาก',
    fields: [
      { id: 'tables', label: 'ตารางและคอลัมน์ (บรรทัดละตาราง)', placeholder: 'orders: id, table_no, dish, qty, status, created_at', rows: 4 },
    ],
    checks: [
      { label: 'เขียนแบบ "ชื่อตาราง: คอลัมน์, คอลัมน์"', test: (w) => listOf(w.tables).length > 0 && listOf(w.tables).every((s) => /^\w+\s*:\s*\w+/.test(s)) },
      { label: 'ทุกตารางมี id', test: (w) => listOf(w.tables).length > 0 && listOf(w.tables).every((s) => /\bid\b/.test(s)) },
    ],
    prompt: (f) => `ช่วยตรวจการออกแบบ database (SQLite) ของโปรเจค "${f('project')}"

User story:
${f('stories', '- ')}

ตารางที่ฉันคิดไว้:
${f('tables', '- ')}

1. ตารางนี้รองรับทุก story ไหม ขาดหรือเกินอะไร
2. เขียนคำสั่ง CREATE TABLE ให้ พร้อมอธิบายแต่ละคอลัมน์สั้น ๆ แบบมือใหม่เข้าใจ
ถ้าต้องเดาอะไร ให้บอกว่าเดาเรื่องไหน`,
  },
  {
    id: 'api',
    title: 'API',
    why: 'ตกลงหน้าตาใบออเดอร์ก่อน แล้ว frontend กับ backend จะต่อกันติดตั้งแต่ครั้งแรก',
    fields: [
      { id: 'endpoints', label: 'รายการ API (บรรทัดละอัน)', placeholder: 'GET /api/orders ดูออเดอร์ที่ยังไม่เสร็จ\nPOST /api/orders เพิ่มออเดอร์ ส่ง table_no, dish, qty\nPATCH /api/orders/:id เปลี่ยนสถานะ ส่ง status', rows: 5 },
    ],
    checks: [
      { label: 'ทุกบรรทัดขึ้นต้นด้วย method และ path', test: (w) => listOf(w.endpoints).length > 0 && listOf(w.endpoints).every((s) => /^(GET|POST|PUT|PATCH|DELETE)\s+\/\S+/.test(s)) },
      { label: 'มีทั้งอ่านข้อมูล (GET) และเปลี่ยนข้อมูล', test: (w) => /^GET /m.test(w.endpoints || '') && /^(POST|PUT|PATCH|DELETE) /m.test(w.endpoints || '') },
    ],
    prompt: (f) => `ช่วยเขียนข้อตกลง API ของโปรเจค "${f('project')}"

ตาราง:
${f('tables', '- ')}

API ที่ต้องมี:
${f('endpoints', '- ')}

ทำเป็นตาราง: method, path, body ที่ส่ง, ตัวอย่างคำตอบตอนสำเร็จ, status และข้อความตอนผิดพลาด
ชื่อช่องใน JSON ต้องตรงกับคอลัมน์ในตาราง ยังไม่ต้องเขียนโค้ด`,
  },
  {
    id: 'tasks',
    title: 'แบ่งงาน',
    why: 'แบ่งเป็นชิ้นเล็กที่เสร็จแล้วเห็นผลได้เลย แต่ละชิ้นทำทั้งหน้าร้าน ครัว ตู้เย็น ไม่ใช่ทำ backend ทั้งหมดก่อนแล้วค่อยมาต่อทีเดียว',
    fields: [
      { id: 'stack', label: 'เครื่องมือที่จะใช้', placeholder: 'Node.js, Express, SQLite, HTML/CSS/JS ธรรมดา', rows: 1 },
      { id: 'tasks', label: 'ชิ้นงานตามลำดับ (บรรทัดละชิ้น)', placeholder: 'เปิด server และหน้าเว็บเปล่าได้\nเพิ่มออเดอร์ได้และเห็นในรายการ\nกดเสร็จแล้วออเดอร์หายจากคิว', rows: 5 },
    ],
    checks: [
      { label: 'เลือกเครื่องมือแล้ว', test: (w) => long(3)(w.stack) },
      { label: 'แบ่งได้อย่างน้อย 3 ชิ้น', test: (w) => listOf(w.tasks).length >= 3 },
    ],
    prompt: (f) => `ช่วยวางแผนทำโปรเจค "${f('project')}" ให้มือใหม่

เครื่องมือ: ${f('stack')}
API:
${f('endpoints', '- ')}
ชิ้นงานที่ฉันแบ่งไว้:
${f('tasks', '- ')}

ช่วยจัดลำดับใหม่ถ้าจำเป็น แต่ละชิ้นต้องทำเสร็จได้ในหนึ่งวัน และลองใช้ได้จริงเมื่อเสร็จ
บอกว่าแต่ละชิ้นแตะไฟล์ไหน และฉันจะตรวจเองได้ยังไง ยังไม่ต้องเขียนโค้ด รอฉันตกลงก่อน`,
  },
  {
    id: 'build',
    title: 'ลงมือทำทีละชิ้น',
    why: 'สั่ง AI ทีละชิ้น บอกว่าเสร็จคืออะไร และขอบเขตที่ห้ามแตะ จะได้โค้ดที่ตรวจไหวและแก้ง่าย',
    fields: [
      { id: 'slice', label: 'ชิ้นที่จะทำตอนนี้', placeholder: 'เพิ่มออเดอร์ได้และเห็นในรายการ', rows: 2 },
      { id: 'sliceDone', label: 'ชิ้นนี้เสร็จเมื่อ', placeholder: 'กรอกโต๊ะ อาหาร จำนวน กดบันทึกแล้วขึ้นในรายการ\nรีเฟรชแล้วยังอยู่\nกรอกไม่ครบแล้วขึ้น error', rows: 4 },
      { id: 'limits', label: 'ข้อจำกัด', placeholder: 'ห้ามเพิ่มแพ็กเกจใหม่โดยไม่ถาม ใช้ ? ในทุกคำสั่ง SQL', rows: 2 },
    ],
    checks: [
      { label: 'เลือกแค่ชิ้นเดียว', test: (w) => listOf(w.slice).length === 1 && long(8)(w.slice) },
      { label: 'มีวิธีตรวจว่าเสร็จอย่างน้อย 2 ข้อ', test: (w) => listOf(w.sliceDone).length >= 2 },
      { label: 'บอกข้อจำกัด', test: (w) => long(8)(w.limits) },
    ],
    prompt: (f) => `โปรเจค "${f('project')}" ใช้ ${f('stack')}

ทำแค่ชิ้นนี้ชิ้นเดียว: ${f('slice')}

ตารางที่เกี่ยวข้อง:
${f('tables', '- ')}
API ที่ตกลงไว้:
${f('endpoints', '- ')}

เสร็จเมื่อ:
${f('sliceDone', '- ')}

ข้อจำกัด: ${f('limits')}

ก่อนเขียนโค้ด บอกแผนสั้น ๆ ว่าจะแก้ไฟล์ไหนบ้าง
เขียนเสร็จแล้วลองรันจริงตามเงื่อนไขทุกข้อ และรายงานผลตามที่เห็น
จบแล้วอธิบายส่วนที่มือใหม่ควรเข้าใจ 3 จุด`,
  },
];

export const fieldIds = stages.flatMap((s) => s.fields.map((x) => x.id));
export const stageById = Object.fromEntries(stages.map((s) => [s.id, s]));

const labels = Object.fromEntries(stages.flatMap((s) => s.fields.map((x) => [x.id, x.label.replace(/ \(.*\)/, '')])));

export function buildPrompt(stage, workbook) {
  return stage.prompt((id, bullet = '') => {
    const rows = listOf(workbook[id]);
    if (!rows.length) return `${bullet}[ยังไม่ได้กรอก: ${labels[id]}]`;
    return bullet ? rows.map((r) => bullet + r).join('\n') : rows.join(' ');
  });
}

export const stageChecks = (stage, workbook) => stage.checks.map((c) => ({ label: c.label, ok: Boolean(c.test(workbook)) }));

export function buildPlan(workbook) {
  const parts = [`# ${workbook.project?.trim() || 'โปรเจคของฉัน'}`];
  for (const stage of stages) {
    const filled = stage.fields.filter((x) => x.id !== 'project' && workbook[x.id]?.trim());
    if (!filled.length) continue;
    parts.push(`## ${stage.title}`);
    for (const x of filled) {
      const rows = listOf(workbook[x.id]);
      parts.push(`**${labels[x.id]}**\n\n${rows.map((r) => `- ${r}`).join('\n')}`);
    }
  }
  return `${parts.join('\n\n')}\n`;
}
