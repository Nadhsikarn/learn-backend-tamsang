// วิธีแสดงแต่ละชนิดของขั้นในบทเรียน
import { copyText, h, lessonHtml, shuffle } from './dom.js';
import { art } from './art.js';
import { createEditor } from './editor.js';
import { codeStep, hintBox, requestStep, verdict } from './lab.js';
import { runSql, saveField, state } from './api.js';
import { buildPrompt, stageById, stageChecks } from '/content/workbook.js';

const readStep = (step) => lessonHtml(step.body);

// ป้าพริกข้างโจทย์ เปลี่ยนสีหน้าตามคำตอบ
function withCook(content) {
  const side = h('div.picture', art('cook'));
  return { el: h('div.with-picture', content, side), mood: (ok) => side.replaceChildren(art(ok ? 'cook' : 'cookWorried')) };
}

// ข้อที่ตอบผิดจะกลับมาถามอีกรอบท้ายแบบทดสอบ จนกว่าจะตอบถูกในครั้งแรก
function quizStep(step, { done }) {
  const root = h('div.quiz');
  const cook = withCook(root);
  const queue = step.questions.map((q) => ({ q, again: false }));
  const ask = () => {
    const { q, again } = queue.shift();
    let missed = false;
    const why = h('div.why', { 'aria-live': 'polite' });
    const buttons = shuffle(q.options.map((text, i) => ({ text, right: i === q.answer }))).map(({ text, right }) => {
      const button = h('button.option', {
        onclick: () => {
          if (!right) {
            cook.mood(false);
            if (!missed) queue.push({ q, again: true });
            missed = true;
            button.classList.add('wrong');
            button.disabled = true;
            why.replaceChildren(verdict(false, 'ยังไม่ถูก ลองใหม่อีกที', 'ลองคิดแล้วเลือกข้ออื่น ข้อนี้จะกลับมาถามอีกรอบตอนท้าย'));
            return;
          }
          buttons.forEach((b) => { b.disabled = true; });
          cook.mood(true);
          button.classList.add('right');
          why.replaceChildren(verdict(true, 'ถูกต้อง', q.why));
          if (queue.length) ask();
          else done();
        },
      }, text);
      return button;
    });
    root.append(h('section', again && h('p.note', 'ข้อนี้เมื่อกี้ตอบผิด ลองอีกรอบ'), h('h3', q.q), q.codeHtml && lessonHtml(q.codeHtml), h('div.options', buttons), why));
  };
  ask();
  return cook.el;
}

// แตะทีละอันตามลำดับ (ไม่ต้องลาก ใช้ได้ทั้งมือถือและคีย์บอร์ด)
function orderStep(step, { done }) {
  const pool = h('div.options');
  const line = h('ol.sequence');
  const why = h('div.why', { 'aria-live': 'polite' });
  let next = 0;
  for (const text of shuffle(step.items)) {
    const button = h('button.option', {
      onclick: () => {
        if (text !== step.items[next]) {
          cook.mood(false);
          pool.querySelectorAll('.wrong').forEach((b) => b.classList.remove('wrong'));
          button.classList.add('wrong');
          why.replaceChildren(verdict(false, 'ยังไม่ถูก ลองใหม่อีกที', 'ยังไม่ถึงตาอันนี้ มีอะไรต้องเกิดก่อนไหม'));
          return;
        }
        pool.querySelectorAll('.wrong').forEach((b) => b.classList.remove('wrong'));
        cook.mood(true);
        next += 1;
        line.append(h('li', text));
        button.remove();
        why.replaceChildren();
        if (next === step.items.length) { why.replaceChildren(verdict(true, 'ถูกต้อง เรียงครบแล้ว', step.why)); done(); } else pool.querySelector('button').focus();
      },
    }, text);
    pool.append(button);
  }
  const cook = withCook(h('div.quiz', h('p', `${step.prompt} แตะเลือกทีละข้อตามลำดับ`), line, pool, why));
  return cook.el;
}

const tableOf = (rows) => {
  if (!rows.length) return h('p.note', 'ไม่มีแถวที่จะแสดง');
  const columns = Object.keys(rows[0]);
  return h('div.table-scroll', h('table',
    h('thead', h('tr', columns.map((c) => h('th', c)))),
    h('tbody', rows.map((r) => h('tr', columns.map((c) => h('td', String(r[c]))))))));
};

function sqlStep(step, { done, passed }) {
  const output = h('div.report', { 'aria-live': 'polite' });
  const current = h('div');
  const run = async () => {
    try {
      const result = await runSql(step.id, editor.value);
      output.replaceChildren(
        result.ok ? verdict(true, 'ถูกต้อง') : verdict(false, 'ยังไม่ถูก ลองใหม่อีกที', [result.message, result.error && h('small', ` (${result.error})`)]),
        result.rows.length ? h('div', h('h3', 'ผลลัพธ์'), tableOf(result.rows)) : '');
      if (!result.error) current.replaceChildren(h('h3', `ตาราง ${step.table} หลังรัน`), tableOf(result.table));
      if (result.ok) done(); else help.tried();
    } catch (error) {
      output.replaceChildren(h('p.problem', error.message));
    }
  };
  const editor = createEditor({ value: step.starter, lang: 'sql', label: 'คำสั่ง SQL', onrun: run });
  editor.el.classList.add('small');
  const answer = h('div');
  const help = hintBox(step.hints, { passed, solution: () => answer.replaceChildren(h('p', h('b', 'เฉลย')), h('pre.code', step.solution)) });
  // เปิดมาให้เห็นตารางก่อนเริ่มเขียน
  runSql(step.id, `SELECT * FROM ${step.table}`).then((r) =>
    current.childElementCount || current.replaceChildren(h('h3', `ตาราง ${step.table} ตอนนี้`), tableOf(r.table))).catch(() => {});
  return h('div.wide', h('div.lab',
    h('div.brief', lessonHtml(step.body), help.el, answer),
    h('div.work', editor.el, h('div.actions', h('button.main', { onclick: run }, 'รันคำสั่ง')), output, current)));
}

// ใช้ทั้งในบทเรียนและหน้าสมุดโปรเจค
export function stageForm(stage, onpass) {
  const checks = h('ul.goals');
  const prompt = h('pre.prompt');
  const saved = h('p.note', { role: 'status' }, 'บันทึกให้อัตโนมัติ');
  const timers = {};
  let announced = false;

  const refresh = () => {
    const results = stageChecks(stage, state.workbook);
    checks.replaceChildren(...results.map((r) =>
      h(`li${r.ok ? '.pass' : ''}`, h('span.tick', { 'aria-label': r.ok ? 'ครบแล้ว' : 'ยังขาด' }, r.ok ? '✓' : ''), r.label)));
    prompt.textContent = buildPrompt(stage, state.workbook);
    if (!announced && results.every((r) => r.ok)) { announced = true; onpass?.(); }
  };
  const fields = stage.fields.map((f) => {
    const input = h('textarea', { rows: f.rows, value: state.workbook[f.id] ?? '', placeholder: `เช่น ${f.placeholder}` });
    input.addEventListener('input', () => {
      state.workbook[f.id] = input.value;
      refresh();
      saved.textContent = 'กำลังบันทึก...';
      clearTimeout(timers[f.id]);
      timers[f.id] = setTimeout(async () => {
        try {
          await saveField(f.id, input.value);
          saved.textContent = 'บันทึกแล้ว';
        } catch (error) {
          saved.textContent = `ยังไม่ได้บันทึก: ${error.message}`;
        }
      }, 500);
    });
    return h('label.field', h('span', f.label), input);
  });
  const copy = h('button.main', { onclick: () => copyText(copy, prompt.textContent) }, 'คัดลอก prompt');
  refresh();
  return h('div.wide', h('p.lead', stage.why), h('div.stage',
    h('div', fields, saved),
    h('div', h('h3', 'เช็กก่อนไปต่อ'), checks, h('h3', 'Prompt ที่ได้'), h('p.note', 'เอาไปวางใน Claude หรือ AI ตัวอื่นได้เลย'), prompt, copy)));
}

const workbookStep = (step, { done, passed }) => stageForm(stageById[step.stage], passed ? null : done);

export const renderers = {
  read: readStep, quiz: quizStep, order: orderStep, request: requestStep, code: codeStep, sql: sqlStep, workbook: workbookStep,
};
