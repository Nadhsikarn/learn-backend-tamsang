import { art, chalk, chapterArt, dishes, lessonArt, stageArt } from './art.js';
import { copyText, h } from './dom.js';
import { answerCard, finishStep, loadState, needsRestart, state } from './api.js';
import { renderers, stageForm } from './steps.js';
import { cardById, chapters, lessons } from '/content/index.js';
import { buildPlan, stageById, stageChecks, stages } from '/content/workbook.js';

const app = document.querySelector('#app');
const go = (path) => { location.hash = path; };

const isDone = (step) => state.done.includes(step.id);
const lessonDone = (lesson) => lesson.steps.every(isDone);
const nextLesson = () => lessons.find((l) => !lessonDone(l));
const firstOpenStep = (lesson) => Math.max(0, lesson.steps.findIndex((s) => !isDone(s))) + 1;
const dueCards = () => state.cards.filter((c) => c.due <= state.today && cardById[c.id]);

function streak() {
  const days = new Set(state.days);
  const [y, m, d] = state.today.split('-').map(Number);
  const key = (back) => new Date(Date.UTC(y, m - 1, d - back)).toISOString().slice(0, 10);
  let count = 0;
  // วันนี้ยังไม่เรียนก็ยังไม่นับว่าขาด
  for (let back = days.has(key(0)) ? 0 : 1; days.has(key(back)); back++) count++;
  return count;
}

// ---- หน้าแรก ----
function homeView() {
  const lesson = nextLesson();
  const due = dueCards().length;
  const started = lesson?.steps.some(isDone);
  const today = state.days.includes(state.today);

  const bill = h('section.bill',
    h('h1', state.days.length === 0 ? 'วันนี้เริ่มจานแรกกัน' : today ? 'วันนี้ได้แต้มแล้ว จะเรียนต่อก็ได้' : 'วันนี้ทำแค่จานเดียวก็พอ'),
    lesson
      ? h('div.bill-row', art(chapterArt[lesson.chapter.id].dish), h('div', h('b', lesson.title), h('span', `${lesson.chapter.title} ใช้เวลาราว ${lesson.minutes} นาที`)),
        h('a.main', { href: `#/lesson/${lesson.id}/${firstOpenStep(lesson)}` }, started ? 'เรียนต่อ' : 'เริ่มเรียน'))
      : h('div.bill-row', art('mango'), h('div', h('b', 'เรียนครบทุกบทแล้ว'), h('span', 'เอาความรู้ไปทำโปรเจคของตัวเองต่อ')), h('a.main', { href: '#/project' }, 'เปิดสมุดโปรเจค')),
    h('div.bill-row', art('bill'), h('div', h('b', 'ทบทวนของเก่า'),
      h('span', due ? `มี ${due} ใบรออยู่ ใช้เวลาไม่กี่นาที` : state.cards.length ? 'วันนี้ไม่มีอะไรต้องทบทวน' : 'เรียนจบหนึ่งบท แล้ววันรุ่งขึ้นจะมีบัตรให้ทบทวน')),
    due > 0 && h('a.second', { href: '#/review' }, 'ทบทวน')));

  const total = state.days.length;
  const onCard = total === 0 ? 0 : ((total - 1) % 10) + 1;
  const run = streak();
  const stamps = h('section.stamps',
    h('h2', 'บัตรสะสมแต้ม'),
    h('p', total ? `เรียนมาแล้ว ${total} วัน${run > 1 ? ` ติดกัน ${run} วัน` : ''}` : 'เรียนหนึ่งวันได้หนึ่งแต้ม'),
    h('div.stamp-grid', { role: 'img', 'aria-label': `ได้ ${onCard} จาก 10 แต้ม` },
      Array.from({ length: 10 }, (_, i) => h(`span${i < onCard ? '.on' : ''}`, i < onCard ? art(dishes[i % dishes.length]) : String(i + 1)))),
    h('p.note', 'หายไปหลายวันก็ไม่เป็นไร แต้มไม่หาย'));

  const board = h('section.board', h('h2', 'เมนูทั้งร้าน'), h('p', 'แนะนำให้เรียนตามลำดับ แต่จะเลือกบทไหนก่อนก็ได้'),
    h('div.board-grid', chapters.map((c) => h('div.menu-group', art(chapterArt[c.id].board, { set: chalk }), h('div.menu-list', h('h3', c.title), h('p', c.intro),
      h('ul', c.lessons.map((l) => h(`li${lessonDone(l) ? '.done' : ''}${l === lesson ? '.next' : ''}`,
        h('a', { href: `#/lesson/${l.id}/${firstOpenStep(l)}` },
          h('span.dish', l.title), h('span.dots'), h('span.time', lessonDone(l) ? 'เรียนแล้ว' : `${l.minutes} นาที`))))))))));
  return h('div.home', h('div.top', bill, stamps), board);
}

// ---- บทเรียน ----
function lessonView(id, part) {
  const lesson = lessons.find((l) => l.id === id);
  if (!lesson) return missing();
  if (part === 'end') return endView(lesson);
  const index = Number(part) - 1;
  const step = lesson.steps[index];
  if (!step) return missing();

  const passed = isDone(step);
  const nextPath = index + 1 < lesson.steps.length ? `/lesson/${id}/${index + 2}` : `/lesson/${id}/end`;
  const nextButton = h('button.main', {
    onclick: async () => {
      if (step.type === 'read' && !isDone(step)) await save(step);
      go(nextPath);
    },
  }, index + 1 < lesson.steps.length ? 'ไปต่อ' : 'จบบทนี้');
  const skip = h('button.quiet', { onclick: () => go(nextPath) }, 'ข้ามไปก่อน');
  const note = h('p.note', { role: 'status' });

  async function save(s) {
    try {
      await finishStep(s.id);
    } catch {
      note.textContent = 'ทำได้แล้ว เก็บไว้ในเบราว์เซอร์ก่อน จะบันทึกให้ตอนเปิดเกมใหม่';
      updateNav();
    }
  }
  const unlock = () => { nextButton.disabled = false; skip.hidden = true; };
  if (passed || step.type === 'read') unlock(); else nextButton.disabled = true;
  const done = async () => { unlock(); note.textContent = 'ทำได้แล้ว'; if (!isDone(step)) await save(step); };

  const content = renderers[step.type](step, { done, passed });
  const view = h('article.lesson',
    h('header', h('a.back', { href: '#/' }, 'กลับหน้าแรก'), h('p', lesson.title),
      h('nav.steps', { 'aria-label': 'ขั้นในบทนี้' }, lesson.steps.map((s, i) =>
        h(`a${isDone(s) ? '.done' : ''}`, { href: `#/lesson/${id}/${i + 1}`, 'aria-current': i === index ? 'step' : null, 'aria-label': `ขั้นที่ ${i + 1} ${s.title}`, title: s.title })))),
    h('h1', step.title), step.type === 'read' && index === 0 && !step.body.includes('data-art') ? h('div.with-picture', content, h(`div.picture${lessonArt[id].length > 1 ? '.many' : ''}`, lessonArt[id].map((name) => art(name)))) : content, h('footer', note, skip, nextButton));
  view.cleanup = () => content.cleanup?.();
  return view;
}

function endView(lesson) {
  const skipped = lesson.steps.filter((s) => !isDone(s));
  if (skipped.length) {
    return h('article.lesson.end', art('hourglass', { className: 'hero' }), h('h1', 'เกือบจบแล้ว'), h('p', 'ยังมีขั้นที่ข้ามไว้ กลับมาทำวันหลังก็ได้'),
      h('ul', skipped.map((s) => h('li', h('a', { href: `#/lesson/${lesson.id}/${lesson.steps.indexOf(s) + 1}` }, s.title)))),
      h('a.second', { href: '#/' }, 'กลับหน้าแรก'));
  }
  const next = nextLesson();
  return h('article.lesson.end', h('div.finished', art(chapterArt[lesson.chapter.id].dish), h('div.big-stamp', 'เรียนแล้ว')), h('h1', `จบบท ${lesson.title}`),
    h('p', 'ก่อนไปต่อ ลองตอบในใจก่อนกดดูคำตอบ พรุ่งนี้เกมจะเอามาถามอีกที'),
    h('div.recall', lesson.cards.map((c) => h('details', h('summary', c.q), h('p', c.a)))),
    h('div.actions', next && h('a.main', { href: `#/lesson/${next.id}/${firstOpenStep(next)}` }, `บทต่อไป: ${next.title}`), h('a.second', { href: '#/' }, 'พอแค่นี้สำหรับวันนี้')));
}

// ---- ทบทวน ----
function reviewView() {
  const root = h('article.review');
  const queue = dueCards().map((c) => c.id);
  const total = queue.length;
  const show = () => {
    if (!queue.length) {
      root.replaceChildren(art(total ? 'cook' : 'pinto', { className: 'hero' }), h('h1', total ? 'ทบทวนครบแล้ว' : 'วันนี้ไม่มีอะไรต้องทบทวน'),
        h('p', total ? 'ใบที่จำได้จะเว้นนานขึ้น ใบที่ลืมจะกลับมาพรุ่งนี้' : 'บัตรจะโผล่มาในวันถัดจากที่เรียนจบแต่ละบท'), h('a.main', { href: '#/' }, 'กลับหน้าแรก'));
      updateNav();
      return;
    }
    const card = cardById[queue[0]];
    const mine = h('textarea', { rows: 3, placeholder: 'พิมพ์เท่าที่จำได้ ไม่ต้องเหมือนเป๊ะ', 'aria-label': 'คำตอบของฉัน' });
    const answer = h('div', { hidden: true }, h('h3', 'คำตอบ'), h('p.card-answer', card.a),
      h('p', h('a', { href: `#/lesson/${card.lesson.id}/1` }, `เปิดบท ${card.lesson.title}`)));
    const grade = async (remembered, button) => {
      button.disabled = true;
      try { await answerCard(card.id, remembered); queue.shift(); show(); root.querySelector('button, a')?.focus(); } catch (error) {
        button.disabled = false;
        answer.append(h('p.problem', error.message));
      }
    };
    const rate = h('div.actions', { hidden: true },
      h('button.main', { onclick: (e) => grade(true, e.target) }, 'ตอบถูก'), h('button.second', { onclick: (e) => grade(false, e.target) }, 'ยังไม่ถูก'));
    const giveUp = h('div.actions', { hidden: true }, h('button.main', { onclick: (e) => grade(false, e.target) }, 'ไปใบต่อไป'));
    const open = (next) => { answer.hidden = next.hidden = false; ask.hidden = true; mine.readOnly = true; next.firstChild.focus(); };
    const compare = h('button.main', { disabled: true, onclick: () => open(rate) }, 'เทียบคำตอบ');
    const ask = h('div.actions', compare, h('button.quiet', { onclick: () => open(giveUp) }, 'นึกไม่ออก'));
    mine.addEventListener('input', () => { compare.disabled = !mine.value.trim(); });
    root.replaceChildren(art('bill', { className: 'hero' }), h('p.note', `เหลือ ${queue.length} จาก ${total} ใบ`), h('h1', card.q), h('label.field', h('span', 'ตอบจากความจำ'), mine), ask, answer, rate, giveUp);
  };
  show();
  return root;
}

// ---- สมุดโปรเจค ----
function projectView(id = 'problem') {
  const stage = stageById[id];
  if (!stage) return missing();
  const index = stages.indexOf(stage);
  const ready = (s) => stageChecks(s, state.workbook).every((r) => r.ok);
  const copy = h('button.second', { onclick: () => copyText(copy, buildPlan(state.workbook)) }, 'คัดลอกแผนทั้งหมด (PLAN.md)');
  const nav = h('ol.stage-nav');
  const drawNav = () => nav.replaceChildren(...stages.map((s) =>
    h(`li${ready(s) ? '.done' : ''}`, h('a', { href: `#/project/${s.id}`, 'aria-current': s === stage ? 'step' : null }, s.title))));
  drawNav();
  const view = h('article.project',
    h('header', h('div', h('h1', 'สมุดโปรเจค'), h('p', 'คิดทีละขั้น แล้วได้ prompt ที่พร้อมใช้ คำตอบขั้นก่อนจะไหลไปขั้นถัดไปเอง')), copy),
    nav, h('div.stage-title', art(stageArt[stage.id]), h('h2', stage.title)), stageForm(stage),
    h('footer', index > 0 && h('a.second', { href: `#/project/${stages[index - 1].id}` }, stages[index - 1].title),
      index + 1 < stages.length && h('a.main', { href: `#/project/${stages[index + 1].id}` }, `ต่อไป: ${stages[index + 1].title}`)));
  view.addEventListener('input', drawNav);
  return view;
}

const missing = () => h('article.lesson.end', art('missing', { className: 'hero' }), h('h1', 'ไม่มีหน้านี้'), h('a.main', { href: '#/' }, 'กลับหน้าแรก'));

// ---- เปลี่ยนหน้า ----
function updateNav() {
  document.querySelector('#restart').hidden = !needsRestart();
  const page = location.hash.split('/')[1] || '';
  for (const link of document.querySelectorAll('.site-nav a')) {
    link.toggleAttribute('aria-current', (link.hash.split('/')[1] || '') === page);
  }
  const due = dueCards().length;
  document.querySelector('#due').textContent = due || '';
}

async function route(event) {
  app.firstElementChild?.cleanup?.();
  const [, page, a, b] = location.hash.split('/');
  try {
    // โหลดใหม่ทุกครั้งที่กลับหน้าแรกหรือทบทวน เผื่อเปิดเกมค้างข้ามวัน
    if (!state || !page || page === 'review') await loadState();
    const view = page === 'lesson' ? lessonView(a, b) : page === 'review' ? reviewView() : page === 'project' ? projectView(a) : page ? missing() : homeView();
    app.replaceChildren(view);
    updateNav();
  } catch (error) {
    app.replaceChildren(h('article.lesson.end', art('burnt', { className: 'hero' }), h('h1', 'เปิดเกมไม่ได้'), h('p', error.message), h('button.main', { onclick: () => location.reload() }, 'ลองใหม่')));
  }
  const title = app.querySelector('h1');
  document.title = `${title?.textContent ?? ''} | ตามสั่ง`;
  if (event) {
    window.scrollTo(0, 0);
    title?.setAttribute('tabindex', '-1');
    title?.focus({ preventScroll: true });
  }
}
window.addEventListener('hashchange', route);
route();
