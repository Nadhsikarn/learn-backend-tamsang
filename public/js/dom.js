import { art } from './art.js';

// h('button.main', { onclick }, 'ข้อความ') สร้าง element แบบสั้น ๆ
export function h(tag, props, ...children) {
  if (props === null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) {
    children.unshift(props);
    props = {};
  }
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name);
  if (classes.length) el.className = classes.join(' ');
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key in el && !key.includes('-') && key !== 'list') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

// ใช้กับเนื้อหาบทเรียนที่เขียนไว้ในโปรเจคเท่านั้น ห้ามใช้กับข้อความที่ผู้เล่นพิมพ์
export function lessonHtml(html, className = 'prose') {
  const el = h(`div.${className}`);
  el.innerHTML = html;
  for (const pre of el.querySelectorAll('pre[data-lang]')) {
    pre.firstChild.innerHTML = highlight(pre.textContent, pre.dataset.lang);
  }
  for (const box of el.querySelectorAll('[data-art]')) box.prepend(art(box.dataset.art));
  return el;
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const JS_WORDS = 'import|from|const|let|new|return|if|else|for|of|async|await|function|true|false|null|undefined|try|catch|throw';
const SQL_WORDS = 'SELECT|FROM|WHERE|ORDER|BY|DESC|ASC|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|IF|NOT|EXISTS|NULL|INTEGER|TEXT|PRIMARY|KEY|DEFAULT|AND|OR|LIKE|LIMIT';
const rules = {
  js: new RegExp(`(?<comment>\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|(?<string>'(?:[^'\\\\\\n]|\\\\.)*'|"(?:[^"\\\\\\n]|\\\\.)*"|\`(?:[^\`\\\\]|\\\\.)*\`)|(?<word>\\b(?:${JS_WORDS})\\b)|(?<number>\\b\\d+\\b)`, 'g'),
  sql: new RegExp(`(?<comment>--[^\\n]*)|(?<string>'(?:[^']|'')*')|(?<word>\\b(?:${SQL_WORDS})\\b)|(?<number>\\b\\d+\\b)`, 'gi'),
  html: /(?<comment><!--[\s\S]*?-->)|(?<string>"[^"\n]*")|(?<word><\/?[a-z][\w-]*|>)/gi,
};
rules.json = rules.js;

export function highlight(text, lang) {
  const rule = rules[lang];
  if (!rule) return escapeHtml(text);
  let out = '';
  let last = 0;
  for (const match of text.matchAll(rule)) {
    const kind = Object.keys(match.groups).find((k) => match.groups[k] !== undefined);
    out += `${escapeHtml(text.slice(last, match.index))}<span class="t-${kind}">${escapeHtml(match[0])}</span>`;
    last = match.index + match[0].length;
  }
  return out + escapeHtml(text.slice(last));
}

export function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export async function copyText(button, text) {
  const label = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'คัดลอกแล้ว';
  } catch {
    button.textContent = 'คัดลอกไม่ได้ ลากคลุมข้อความแล้วกด Ctrl+C';
  }
  setTimeout(() => { button.textContent = label; }, 2000);
}
