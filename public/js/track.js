import { h } from './dom.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// รางใบออเดอร์: วาด request ที่วิ่งจริงจากโต๊ะลูกค้าไปครัว (และตู้เย็น) แล้วกลับมา
export function createTrack({ db = false } = {}) {
  const slip = h('div.slip', { hidden: true });
  const stops = [['โต๊ะลูกค้า', 'Frontend'], ['ครัว', 'Backend'], ...(db ? [['ตู้เย็น', 'Database']] : [])];
  const caption = h('p.track-caption', { role: 'status' }, 'ส่ง request แล้วใบออเดอร์จะวิ่งให้ดูตรงนี้');
  const el = h('section.track', { 'aria-label': 'เส้นทางของ request' },
    h(`div.rail.stops-${stops.length}`, stops.map(([name, tech], i) => h(`div.stop${i === stops.length - 1 ? '.last' : ''}`, h('b', name), h('span', tech))), slip),
    caption);
  let run = 0;

  async function play({ method, path, status }) {
    const mine = ++run;
    const kind = !status ? 'bad' : status < 300 ? 'good' : status < 500 ? 'warn' : 'bad';
    const result = status ? `ได้ ${status} กลับมา` : 'ไม่ได้คำตอบกลับมา';
    slip.hidden = false;
    slip.className = 'slip';
    slip.textContent = `${method} ${path}`;
    caption.textContent = `${method} ${path} กำลังวิ่งไปที่ครัว`;

    // 4xx คือครัวไม่รับ ส่วนใหญ่จึงไม่ถึงตู้เย็น
    const far = db && status && status < 400 ? '100%' : db ? '50%' : '100%';
    const move = (from, to) => slip.animate(
      [{ left: from, translate: `-${from} 0` }, { left: to, translate: `-${to} 0` }],
      { duration: calm.matches ? 0 : 650, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' },
    ).finished;

    await move('0%', far);
    if (mine !== run) return;
    slip.classList.add(kind);
    slip.textContent = status ? String(status) : 'ไม่ตอบ';
    await move(far, '0%');
    if (mine === run) caption.textContent = `${method} ${path} ${result}`;
  }
  return { el, play };
}
