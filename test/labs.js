// เตรียมห้องฝึกชั่วคราวให้แต่ละไฟล์เทสต์ (แยกโฟลเดอร์และพอร์ต จึงรันพร้อมกันได้)
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';

export async function testLabs(part, parts) {
  // วางใต้โปรเจคเพื่อให้ server ฝึกหา express เจอ และไม่ทับโค้ดฝึกของผู้เล่น
  const sandbox = mkdtempSync(path.join(process.cwd(), 'data-test-'));
  process.env.TAMSANG_WORKSPACE = sandbox;
  process.env.TAMSANG_LAB_PORT = String(3100 + part * 50);
  const { lessons } = await import('../content/index.js');
  const { checkLab } = await import('../server/checker.js');
  const { stopLab } = await import('../server/runner.js');
  after(async () => {
    await stopLab();
    rmSync(sandbox, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });

  const pick = (step, key) => Object.fromEntries(Object.entries(step.files).map(([n, f]) => [n, f[key] ?? f.code]));
  const labs = lessons.flatMap((l) => l.steps).filter((s) => s.type === 'code');
  // ทุกโจทย์ต้องทำได้จริง: เฉลยผ่านครบ และโค้ดตั้งต้นต้องยังไม่ผ่าน
  for (const step of labs.filter((_, i) => i % parts === part)) {
    test(`ห้องฝึก ${step.id}`, async () => {
      const solved = await checkLab(step, pick(step, 'solution'));
      assert.ok(solved.ok, JSON.stringify(solved, null, 2));
      // ใช้ res.send แทน res.json ต้องไม่ผ่าน แม้ผลลัพธ์จะเหมือนกัน
      const answer = pick(step, 'solution');
      if (step.files['server.js']?.solution?.includes('res.json(')) {
        const sent = await checkLab(step, { ...answer, 'server.js': answer['server.js'].replaceAll('.json(', '.send(').replace('express.send(', 'express.json(') });
        assert.equal(sent.results.find((r) => r.label.includes('สำหรับ JSON'))?.ok, false, 'ควรจับ res.send ได้');
      }
      if (step.checks) assert.equal((await checkLab(step, pick(step, 'code'))).ok, false, 'โค้ดตั้งต้นไม่ควรผ่าน');
      assert.ok(step.checks || step.uiChecks);
    });
  }
}
