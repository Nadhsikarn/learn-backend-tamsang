// ห้องฝึก: เขียนโค้ด ยิง request ดูหน้าเว็บ และตรวจงาน
import { h, lessonHtml } from './dom.js';
import { art } from './art.js';
import { createEditor } from './editor.js';
import { createTrack } from './track.js';
import { checkLab, labFiles, saveLab, sendRequest } from './api.js';

const langOf = (name) => (name.endsWith('.html') ? 'html' : 'js');

// กล่องบอกผลแบบเดียวกันทุกแบบฝึก: เขียวคือถูก แดงคือยังผิด
export const verdict = (ok, title, detail) =>
  h(`div.verdict.${ok ? 'good' : 'wrong'}`, art(ok ? 'cook' : 'cookWorried'), h('div', h('b', title), detail && h('p', detail)));

export function resultList(results) {
  const left = results.filter((r) => !r.ok).length;
  return h('div', left
    ? verdict(false, `ยังผิดอยู่ ${left} ข้อ ลองแก้แล้วตรวจใหม่`, 'ดูข้อที่ขึ้นสีแดงด้านล่าง แก้ทีละข้อก็ได้')
    : verdict(true, 'ถูกต้อง ผ่านครบทุกข้อ'), h('ul.results', results.map((r) =>
    h(`li.${r.ok ? 'pass' : 'fail'}`, h('b', r.ok ? 'ผ่าน' : 'ยังไม่ผ่าน'), h('span', r.label, r.message && h('em', r.message))))));
}

// คำใบ้เปิดหลังลองเองแล้วหนึ่งครั้ง ส่วนเฉลยเปิดเมื่อดูคำใบ้ครบและลองผิดมาแล้ว 3 ครั้ง
const TRIES_FOR_ANSWER = 3;
export function hintBox(hints, { solution, passed } = {}) {
  const list = h('ol');
  const button = h('button.quiet', { type: 'button' });
  const note = h('p.note');
  let shown = 0;
  let tries = passed ? TRIES_FOR_ANSWER : 0;
  let answered = false;
  const draw = () => {
    const more = shown < hints.length;
    button.hidden = tries === 0 || answered || (!more && (!solution || tries < TRIES_FOR_ANSWER));
    button.textContent = more ? `ขอคำใบ้ (${shown + 1}/${hints.length})` : 'ดูเฉลย';
    note.textContent = tries === 0 ? 'ลองคิดเองก่อนหนึ่งครั้ง แล้วคำใบ้จะเปิดให้'
      : !more && solution && tries < TRIES_FOR_ANSWER ? `ลองอีก ${TRIES_FOR_ANSWER - tries} ครั้ง ถ้ายังไม่ได้ เฉลยจะเปิดให้` : '';
  };
  button.addEventListener('click', () => {
    if (shown < hints.length) list.append(h('li', hints[shown++]));
    else if (confirm('ดูเฉลยเลยไหม ดูแล้วลองปิดไว้และพิมพ์เองจากความจำ จะจำได้แม่นกว่า')) { answered = true; solution(); }
    draw();
  });
  draw();
  return { el: h('div.hints', list, button, note), tried: () => { tries += 1; draw(); } };
}

const serverLog = (logs) => logs?.trim() && h('details.logs', h('summary', 'ข้อความจาก server'), h('pre', logs.trim()));

// กล่องส่ง request แบบเดียวกับ Postman ย่อส่วน
function createSender({ send }) {
  const method = h('select', { 'aria-label': 'Method' }, ['GET', 'POST', 'PATCH', 'DELETE'].map((m) => h('option', m)));
  const path = h('input', { 'aria-label': 'Path', placeholder: 'พิมพ์ path ขึ้นต้นด้วย /', spellcheck: false, autocomplete: 'off' });
  const body = h('textarea', { rows: 3, 'aria-label': 'Body แบบ JSON', placeholder: 'เขียน JSON เอง เริ่มด้วย { และปิดด้วย }', spellcheck: false });
  const bodyRow = h('label.body-row', h('span', 'Body (JSON)'), body);
  const button = h('button.main', 'ส่ง');
  const answer = h('div.answer', { 'aria-live': 'polite' });
  const sync = () => { bodyRow.hidden = !['POST', 'PATCH'].includes(method.value); };
  method.addEventListener('change', sync);
  sync();

  const form = h('form.sender', h('div.sender-row', method, path, button), bodyRow, answer);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!path.value.trim().startsWith('/')) {
      answer.replaceChildren(h('p.problem', 'Path ต้องขึ้นต้นด้วย / ลองพิมพ์ใหม่'));
      return;
    }
    if (!bodyRow.hidden && body.value.trim()) {
      try { JSON.parse(body.value); } catch {
        answer.replaceChildren(h('p.problem', 'Body ยังไม่ใช่ JSON ที่ถูกต้อง ชื่อช่องและข้อความต้องอยู่ใน " " และห้ามมีลูกน้ำตัวสุดท้าย'));
        return;
      }
    }
    button.disabled = true;
    try {
      const request = { method: method.value, path: path.value.trim() };
      if (!bodyRow.hidden && body.value.trim()) request.body = body.value;
      const { started, response, problem, logs, feedback } = await send(request);
      if (!started.ok) answer.replaceChildren(h('p.problem', started.problem), serverLog(started.logs) || '');
      else if (problem) answer.replaceChildren(h('p.problem', problem), serverLog(logs) || '');
      else {
        const isError = response.status >= 500;
        answer.replaceChildren(
          feedback ?? '',
          h('p.answer-head', art(response.status < 400 ? 'ok' : isError ? 'burnt' : 'missing'), h(`strong.status.s${String(response.status)[0]}`, response.status), response.json !== undefined ? ' ตอบเป็น JSON' : ' ตอบเป็นข้อความ'),
          h('pre.reply', response.json !== undefined ? JSON.stringify(response.json, null, 2) : response.text.replace(/<title>.*?<\/title>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()),
          (isError && serverLog(logs)) || '');
      }
    } catch (error) {
      answer.replaceChildren(h('p.problem', error.message));
    }
    button.disabled = false;
  });
  return form;
}

// ---- ขั้น "ลองส่ง request" ----
function whyWrong({ method, path, status }) {
  if (status === 404 && !path.startsWith('/api')) return `ครัวไม่มีที่อยู่ ${path} กลับไปอ่านกติกาตั้งชื่อ path ว่าต้องขึ้นต้นด้วยอะไร`;
  if (status === 404) return `ครัวไม่รู้จัก ${method} ${path} เช็กตัวสะกดและ method เทียบกับโจทย์ทีละตัว`;
  if (status === 400) return 'ที่อยู่ถูกแล้ว แต่ข้อมูลใน body ไม่ครบ อ่าน error ด้านล่างว่าขาดอะไร';
  return `ครัวตอบ ${status} มาแล้ว แต่ ${method} ${path} ไม่ตรงกับข้อที่เหลือ อ่านโจทย์อีกที`;
}

export function requestStep(step, { done, passed }) {
  const track = createTrack();
  const reached = new Set();
  const goals = h('ul.goals');
  const after = h('div');
  const draw = () => goals.replaceChildren(...step.goals.map((g, i) => {
    const ok = passed || reached.has(i);
    return h(`li${ok ? '.pass' : ''}`, h('span.tick', { 'aria-label': ok ? 'ทำแล้ว' : 'ยังไม่ทำ' }, ok ? '✓' : ''), g.label);
  }));
  const finish = () => after.replaceChildren(lessonHtml(step.after, 'prose.after'));
  draw();
  if (passed) finish();

  const help = hintBox(step.hints, { passed });
  const sender = createSender({
    send: async (request) => {
      const result = await sendRequest(step.id, request);
      const status = result.response?.status;
      track.play({ ...request, status });
      if (result.response) {
        const hits = step.goals.flatMap((g, i) => (g.test(result.response) ? [i] : []));
        const isNew = hits.some((i) => !reached.has(i));
        const finished = passed || reached.size === step.goals.length;
        hits.forEach((i) => reached.add(i));
        const left = step.goals.length - reached.size;
        // ทำครบแล้วยิงเล่นได้ตามใจ ไม่ต้องตัดสินถูกผิด
        if (!finished) {
          if (isNew) result.feedback = verdict(true, 'ถูกต้อง', left ? `เหลืออีก ${left} ข้อ` : 'ครบทุกข้อแล้ว');
          else if (hits.length) result.feedback = verdict(true, 'ข้อนี้ทำได้แล้ว', 'ลองข้อที่ยังไม่มีเครื่องหมายถูก');
          else {
            help.tried();
            result.feedback = verdict(false, 'ยังไม่ถูก ลองใหม่อีกที', whyWrong(result.response));
          }
        }
        draw();
        if (!passed && reached.size === step.goals.length) { finish(); done(); }
      }
      return result;
    },
  });
  return h('div.wide', track.el, h('div.lab', h('div.brief', lessonHtml(step.body), goals, help.el), h('div.work', sender, after)));
}

// ---- ขั้น "เขียนโค้ด" ----
export function codeStep(step, { done, passed }) {
  const root = h('div.wide', h('p.loading', 'กำลังเปิดห้องฝึก...'));
  const cleanups = [];
  labFiles(step.id).then((files) => build(files)).catch((error) => root.replaceChildren(h('p.problem', error.message)));

  function build(files) {
    const track = createTrack({ db: step.db });
    const report = h('div.report', { 'aria-live': 'polite' });
    const after = h('div');
    const names = Object.keys(step.files);
    const editorHost = h('div');
    const editors = {};
    let dirty = true;
    let saveTimer = null;

    const changed = () => {
      dirty = true;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 700);
    };
    const save = () => {
      clearTimeout(saveTimer);
      saveTimer = null;
      return saveLab(step.id, current()).catch(() => {});
    };
    cleanups.push(() => { if (saveTimer) save(); });
    const current = () => Object.fromEntries(names.map((n) => [n, editors[n].value]));

    const tabs = h('div.tabs', { role: 'tablist' });
    for (const name of names) {
      const locked = step.files[name].locked;
      editors[name] = createEditor({ value: files[name], lang: langOf(name), readOnly: locked, label: name, oninput: changed, onrun: () => check() });
      tabs.append(h('button', { type: 'button', role: 'tab', onclick: () => show(name) }, name.replace('public/', ''), locked && h('small', ' อ่านอย่างเดียว')));
    }
    const show = (name) => {
      editorHost.replaceChildren(editors[name].el);
      [...tabs.children].forEach((tab, i) => tab.setAttribute('aria-selected', names[i] === name));
    };
    show(names[0]);

    // หน้าเว็บของผู้เล่น
    const frame = step.preview && h('iframe', { title: 'หน้าเว็บของฉัน' });
    const page = frame && h('div.page', { hidden: true }, h('p.page-bar', 'หน้าเว็บของฉัน'), frame);
    const link = h('a', { target: '_blank', rel: 'noopener', hidden: true }, 'เปิดในแท็บใหม่');
    const pageErrors = h('div');
    let onMessage = null;
    const listen = (event) => {
      if (!frame || event.source !== frame.contentWindow || event.data?.from !== 'tamsang-lab') return;
      const { type, call, message, line } = event.data;
      if (type === 'call') track.play(call);
      if (type === 'error') {
        pageErrors.replaceChildren(h('p.problem', `Error ในหน้าเว็บ${line ? ` บรรทัดที่ ${line}` : ''}: ${message}`));
      }
      onMessage?.(event.data);
    };
    window.addEventListener('message', listen);
    cleanups.push(() => window.removeEventListener('message', listen));

    const waitFor = (type, ms) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => { onMessage = null; reject(new Error('หน้าเว็บไม่ตอบ ลองดูว่ามีลูปที่ไม่จบไหม')); }, ms);
      onMessage = (data) => { if (data.type === type) { clearTimeout(timer); onMessage = null; resolve(data); } };
    });
    const openPage = (port) => {
      link.href = `http://127.0.0.1:${port}/`;
      link.hidden = false;
      if (!frame) return null;
      pageErrors.replaceChildren();
      page.hidden = false;
      const ready = waitFor('ready', 8000);
      frame.src = `http://127.0.0.1:${port}/?t=${Date.now()}`;
      return ready;
    };

    const showProblem = (started) => report.replaceChildren(h('p.problem', started.problem), serverLog(started.logs) || '');

    const checkButton = h('button.main', { type: 'button', onclick: () => check() }, 'ตรวจงาน');
    async function busy(button, text, job) {
      const label = button.textContent;
      const all = root.querySelectorAll('.actions button');
      all.forEach((b) => { b.disabled = true; });
      button.textContent = text;
      try { await job(); } catch (error) { report.replaceChildren(h('p.problem', error.message)); }
      all.forEach((b) => { b.disabled = false; });
      button.textContent = label;
    }

    const check = () => !checkButton.disabled && busy(checkButton, 'กำลังตรวจ...', async () => {
      clearTimeout(saveTimer);
      saveTimer = null;
      const outcome = await checkLab(step.id, current());
      dirty = false;
      if (!outcome.started.ok) { help.tried(); return showProblem(outcome.started); }
      let results = outcome.results;
      const ready = openPage(outcome.started.port);
      if (step.uiChecks) {
        await ready;
        const answer = waitFor('results', 25000);
        frame.contentWindow.postMessage(
          { type: 'tamsang-check', checks: step.uiChecks.map((c) => ({ label: c.label, source: c.run.toString() })) },
          new URL(frame.src).origin);
        results = [...results, ...(await answer).results];
      } else if (outcome.calls.length) {
        track.play(outcome.calls.at(-1));
      }
      const ok = results.every((r) => r.ok);
      report.replaceChildren(resultList(results), (!ok && serverLog(outcome.logs)) || '');
      if (ok) { after.replaceChildren(lessonHtml(step.after, 'prose.after')); done(); } else help.tried();
      report.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });

    const runButton = step.preview && h('button.second', {
      type: 'button',
      onclick: () => busy(runButton, 'กำลังเปิด...', async () => {
        const { started, response } = await sendRequest(step.id, { files: current(), fresh: true, method: 'GET', path: '/' });
        dirty = false;
        if (!started.ok) return showProblem(started);
        report.replaceChildren(response?.status === 200 ? h('p.note', 'หน้าเว็บเปิดแล้ว ลองกดเล่นด้านล่างได้') : h('p.problem', 'server เปิดแล้ว แต่ส่งหน้าเว็บไม่ได้'));
        await openPage(started.port);
      }),
    }, 'เปิดหน้าเว็บ');

    const reset = h('button.quiet', {
      type: 'button',
      onclick: () => {
        if (!confirm('ล้างโค้ดที่เขียนไว้ แล้วเริ่มจากโค้ดตั้งต้นใหม่ไหม')) return;
        for (const n of names) editors[n].value = step.files[n].code;
        changed();
      },
    }, 'เริ่มใหม่');

    const solution = h('div');
    const showSolution = () => {
      solution.replaceChildren(...names.filter((n) => step.files[n].solution).map((n) =>
        h('div', h('p', h('b', `เฉลย ${n.replace('public/', '')}`)), createEditor({ value: step.files[n].solution, lang: langOf(n), readOnly: true, label: `เฉลย ${n}` }).el)));
    };

    const help = hintBox(step.hints, { solution: showSolution, passed });
    const sender = step.tryIt && h('details.try', { open: !step.preview },
      h('summary', 'ลองยิง request เอง'),
      createSender({
        send: async (request) => {
          const result = await sendRequest(step.id, dirty ? { ...request, files: current() } : request);
          dirty = false;
          if (result.started.port) { link.href = `http://127.0.0.1:${result.started.port}/`; link.hidden = false; }
          if (result.started.ok) track.play({ ...request, status: result.response?.status });
          return result;
        },
      }));

    if (passed) after.replaceChildren(lessonHtml(step.after, 'prose.after'));
    root.replaceChildren(track.el, h('div.lab',
      h('div.brief', lessonHtml(step.body), help.el),
      h('div.work', tabs, editorHost, h('div.actions', checkButton, runButton, link, reset),
        report, after, page, pageErrors, sender, solution)));
  }
  root.cleanup = () => cleanups.forEach((fn) => fn());
  return root;
}
