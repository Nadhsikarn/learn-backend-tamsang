// ตัวช่วยของเกมตามสั่ง: เล่าให้เกมฟังว่าหน้าเว็บนี้ส่ง request อะไร และช่วยตรวจงาน
// ถ้าเปิดหน้านี้เองนอกเกม ไฟล์นี้จะไม่มีผลอะไร
(() => {
  if (window.parent === window) return;
  const tell = (message) => window.parent.postMessage({ from: 'tamsang-lab', ...message }, '*');
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const calls = [];
  let checking = false;
  let fake = null; // ข้อมูลที่แกล้งให้ครัวตอบ
  let replayed = false;
  let broken = null; // '500' หรือ 'offline' ใช้แกล้งทำครัวล่มหนึ่งครั้ง

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, options = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input, location.href);
    const call = { method: (options.method || 'GET').toUpperCase(), path: url.pathname, status: null };
    calls.push(call);
    const mode = broken;
    broken = null;
    if (checking) await wait(200); // ให้ทันเห็นสถานะกำลังโหลด
    try {
      if (mode === 'offline') throw new TypeError('Failed to fetch');
      const response = mode === '500'
        ? new Response('{"error":"ครัวล่ม"}', { status: 500, headers: { 'Content-Type': 'application/json' } })
        : fake && call.method === 'GET'
          ? new Response(JSON.stringify(fake), { headers: { 'Content-Type': 'application/json' } })
          : await realFetch(input, options);
      call.status = response.status;
      return response;
    } finally {
      tell({ type: 'call', call });
    }
  };

  window.addEventListener('error', (e) => tell({ type: 'error', message: e.message, line: e.lineno }));
  window.addEventListener('unhandledrejection', (e) => tell({ type: 'error', message: String(e.reason?.message ?? e.reason) }));

  const find = (selector) => {
    const element = document.querySelector(selector);
    if (!element) throw new Error(`หา ${selector} บนหน้าเว็บไม่เจอ`);
    return element;
  };
  const need = (condition, message) => { if (!condition) throw new Error(message); };
  const tools = {
    calls,
    need,
    all: (selector) => [...document.querySelectorAll(selector)],
    text: (selector) => find(selector).textContent.trim(),
    fill: (selector, value) => { find(selector).value = value; },
    click: (selector) => find(selector).click(),
    submit: (selector) => find(selector).requestSubmit(),
    breakServer: (mode) => { broken = mode; },
    // รัน app.js ใหม่อีกรอบด้วยข้อมูลอื่น
    replay: async (data, ...clear) => {
      fake = data;
      replayed = true;
      for (const selector of clear) find(selector).innerHTML = '';
      const source = await (await realFetch('/app.js')).text();
      new Function(source)();
    },
    until: async (condition, message, ms = 2500) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (condition()) return;
        await wait(15);
      }
      throw new Error(message);
    },
  };

  window.addEventListener('message', async (event) => {
    if (event.source !== window.parent || event.data?.type !== 'tamsang-check') return;
    checking = true;
    const results = [];
    for (const { label, source } of event.data.checks) {
      try {
        await new Function(`return (${source})`)()(tools);
        results.push({ label, ok: true });
      } catch (error) {
        results.push({ label, ok: false, message: error.message });
      }
    }
    checking = false;
    broken = null;
    fake = null;
    tell({ type: 'results', results });
    if (replayed) location.reload(); // กลับไปแสดงข้อมูลจริง
  });
  window.addEventListener('load', () => tell({ type: 'ready' }));
})();
