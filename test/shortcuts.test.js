// คำตอบลัดที่ให้ผลเหมือนถูก แต่ข้ามเรื่องที่บทนั้นสอน ต้องไม่ผ่าน
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';

const sandbox = mkdtempSync(path.join(process.cwd(), 'data-test-'));
process.env.TAMSANG_WORKSPACE = sandbox;
process.env.TAMSANG_LAB_PORT = '3400';
const { stepById } = await import('../content/index.js');
const { checkLab, runSql } = await import('../server/checker.js');
const { stopLab } = await import('../server/runner.js');
after(async () => {
  await stopLab();
  rmSync(sandbox, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

// [ขั้น, ชื่อทางลัด, ข้อความในเฉลย, เปลี่ยนเป็น]
const code = [
  ['route-params.2', 'ลืม return', 'return res.status(404)', 'res.status(404)'],
  ['route-params.5', 'ลืม return', 'return res.status(404)', 'res.status(404)'],
  ['post-order.2', 'ตรวจช่องเดียว', '!menuId || !qty', '!qty'],
  ['connect-db.2', 'พิมพ์เมนูไว้เอง', "db.prepare('SELECT * FROM menu').all();\n  res", "[{ id: 1, name: 'กะเพราหมูสับ', price: 50 }, { id: 2, name: 'ข้าวผัดกุ้ง', price: 60 }];\n  res"],
  ['connect-db.2', 'ต่อ id เข้า SQL', "'SELECT * FROM menu WHERE id = ?').get(req.params.id)", '`SELECT * FROM menu WHERE id = ${req.params.id}`).get()'],
  ['connect-db.5', 'ต่อ id เข้า SQL', "'SELECT * FROM drinks WHERE id = ?').get(req.params.id)", '`SELECT * FROM drinks WHERE id = ${req.params.id}`).get()'],
  ['save-order.2', 'ต่อชื่ออาหารเข้า SQL', "'INSERT INTO orders (customer, dish, qty) VALUES (?, ?, ?)')\n    .run(customer, dish, qty)", "`INSERT INTO orders (customer, dish, qty) VALUES (?, '${dish}', ?)`)\n    .run(customer, qty)"],
  ['save-order.2', 'ไม่ตรวจ customer', '!customer || ', ''],
  ['save-order.5', 'ต่อ id เข้า SQL', "'DELETE FROM orders WHERE id = ?').run(req.params.id)", '`DELETE FROM orders WHERE id = ${req.params.id}`).run()'],
  ['save-order.5', 'ต่อชื่อเข้า SQL', "'INSERT INTO orders (customer, dish, qty) VALUES (?, ?, ?)')\n    .run(customer, dish, qty)", "`INSERT INTO orders (customer, dish, qty) VALUES ('${customer}', ?, ?)`)\n    .run(dish, qty)"],
  ['full-feature.2', 'ต่อ id เข้า SQL', "'UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id)", '`UPDATE orders SET status = ? WHERE id = ${req.params.id}`).run(status)'],
];
for (const [id, name, from, to] of code) {
  test(`${id} จับได้: ${name}`, async () => {
    const step = stepById[id];
    const files = Object.fromEntries(Object.entries(step.files).map(([n, f]) => [n, f.solution ?? f.code]));
    assert.ok(files['server.js'].includes(from), 'เฉลยเปลี่ยนไปแล้ว แก้เทสต์ให้ตรง');
    const result = await checkLab(step, { ...files, 'server.js': files['server.js'].replace(from, to) });
    assert.ok(result.started.ok, result.started.problem);
    assert.equal(result.ok, false);
  });
}

const sql = [
  ['select.3', "SELECT * FROM menu WHERE id IN (1, 3, 5) ORDER BY price"],
  ['select.4', 'SELECT name FROM menu WHERE id IN (2, 3)'],
  ['select.5', 'SELECT * FROM menu WHERE price = 120'],
  ['select.6', 'SELECT * FROM menu WHERE id = 2'],
  ['write-sql.6', 'UPDATE menu SET price = 100 WHERE id = 4'],
  ['write-sql.7', 'DELETE FROM menu WHERE id IN (1, 5)'],
];
test('SQL ที่ล็อก id หรือราคาไว้ ไม่ผ่าน แต่เขียนต่างจากเฉลยได้', () => {
  for (const [id, text] of sql) assert.match(runSql(stepById[id], text).message, /เมนูเพิ่ม/, id);
  for (const [id, text] of [
    ['select.3', 'select name, price from menu where price < 56 order by price asc'],
    ['select.5', 'SELECT * FROM menu WHERE price = (SELECT MAX(price) FROM menu)'],
    ['write-sql.2', "INSERT INTO menu VALUES (6, 'ผัดซีอิ๊ว', 55)"],
    ['write-sql.3', "UPDATE menu SET price = 70 WHERE name = 'ข้าวผัดกุ้ง'"],
  ]) assert.equal(runSql(stepById[id], text).message, '', id);
});
