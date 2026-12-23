// โจทย์ SQL, ตัวแปล error และ API ของเกม
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessons } from '../content/index.js';
import { buildPrompt, stageChecks, stages } from '../content/workbook.js';
import { chalk, chapterArt, dishes, lessonArt, paper, stageArt } from '../public/js/art.js';
import { runSql, splitSql } from '../server/checker.js';
import { explainError } from '../server/runner.js';
import { createApp } from '../server/app.js';

const steps = lessons.flatMap((l) => l.steps);

test('สมุดโปรเจค: ตัวอย่างที่ให้ดูต้องผ่านการตรวจของตัวเอง', () => {
  const example = Object.fromEntries(stages.flatMap((s) => s.fields.map((f) => [f.id, f.placeholder])));
  for (const stage of stages) {
    assert.deepEqual(stageChecks(stage, example).filter((c) => !c.ok), [], stage.id);
    assert.ok(stageChecks(stage, {}).some((c) => !c.ok));
    assert.doesNotMatch(buildPrompt(stage, example), /ยังไม่ได้กรอก|undefined/);
  }
});

for (const step of steps.filter((s) => s.type === 'sql')) {
  test(`SQL ${step.id}`, () => {
    const solved = runSql(step, step.solution);
    assert.ok(solved.ok, solved.message);
    assert.equal(runSql(step, step.starter).ok, false);
  });
}

test('ทุกหมวด ทุกบท และทุกขั้นของสมุดโปรเจคมีรูป', () => {
  for (const l of lessons) {
    assert.ok(lessonArt[l.id]?.length && lessonArt[l.id].every((n) => paper[n]), l.id);
    assert.ok(paper[chapterArt[l.chapter.id].dish] && chalk[chapterArt[l.chapter.id].board], l.chapter.id);
  }
  assert.ok(dishes.every((n) => paper[n]));
  assert.ok(stages.every((s) => paper[stageArt[s.id]]));
});

test('แบบทดสอบทุกข้อมีเฉลยที่มีจริง และคำถามไม่ซ้ำกันในชุดเดียว', () => {
  for (const s of steps.filter((x) => x.type === 'quiz')) {
    assert.equal(new Set(s.questions.map((q) => q.q)).size, s.questions.length, s.id);
    for (const q of s.questions) assert.ok(q.options[q.answer] && q.why && new Set(q.options).size === q.options.length, q.q);
  }
});

test('แยกคำสั่ง SQL โดยไม่ตัดกลางข้อความ', () => {
  assert.deepEqual(splitSql("SELECT 'a;b'; -- x;y\nSELECT 2;"), ["SELECT 'a;b'", '-- x;y\nSELECT 2']);
});

test('error ของมือใหม่ถูกแปลเป็นภาษาคน', () => {
  assert.match(explainError('file:///x/server.js:7\nSyntaxError: Unexpected token'), /บรรทัดที่ 7/);
  assert.match(explainError('ReferenceError: menuu is not defined\n at server.js:3:1'), /menuu/);
  assert.match(explainError('', 'timeout'), /app\.listen/);
});

test('API ของเกม: เก็บความคืบหน้า ทบทวน และกันเว็บอื่น', async () => {
  const port = 4399;
  const server = createApp(port, ':memory:').listen(port, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const call = (method, url, body, headers = {}) =>
    fetch(`http://localhost:${port}${url}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body && JSON.stringify(body),
    });
  try {
    const lesson = lessons[0];
    let state;
    for (const s of lesson.steps) state = await (await call('POST', `/api/steps/${s.id}/done`)).json();
    assert.equal(state.done.length, lesson.steps.length);
    assert.equal(state.cards.length, lesson.cards.length);
    assert.ok(state.cards.every((c) => c.due > state.today));

    const id = state.cards[0].id;
    state = await (await call('POST', `/api/cards/${id}/answer`, { remembered: true })).json();
    assert.equal(state.cards.find((c) => c.id === id).box, 1);

    assert.equal((await call('POST', '/api/steps/nope/done')).status, 404);
    assert.equal((await call('PUT', '/api/workbook/who', { value: 'ฉัน' })).status, 200);
    assert.equal((await call('PUT', '/api/workbook/nope', { value: 'x' })).status, 404);
    assert.equal((await call('POST', '/api/labs/first-server.2/check', {}, { Origin: 'http://evil.example' })).status, 403);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
