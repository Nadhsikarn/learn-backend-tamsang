import { h, highlight } from './dom.js';

// ช่องเขียนโค้ด: textarea โปร่งใสวางทับข้อความที่ลงสีแล้ว
export function createEditor({ value, lang, readOnly = false, label, oninput, onrun }) {
  const paint = h('code');
  const gutter = h('div.gutter', { 'aria-hidden': 'true' });
  const input = h('textarea', {
    value, readOnly, spellcheck: false, wrap: 'off', autocapitalize: 'off', autocomplete: 'off',
    'aria-label': `${label}${readOnly ? ' (อ่านอย่างเดียว)' : ' กด Esc แล้ว Tab เพื่อออกจากช่องนี้'}`,
  });
  const layers = h('div.layers', h('pre', { 'aria-hidden': 'true' }, paint), input);
  const el = h(`div.editor${readOnly ? '.locked' : ''}`, gutter, layers);
  let escaped = false;

  const refresh = () => {
    paint.innerHTML = `${highlight(input.value, lang)}\n`;
    gutter.textContent = input.value.split('\n').map((_, i) => i + 1).join('\n');
  };
  const insert = (text) => {
    // execCommand ยังเป็นวิธีเดียวที่ทำให้ Ctrl+Z ทำงานต่อได้
    if (!document.execCommand('insertText', false, text)) {
      input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end');
      input.dispatchEvent(new Event('input'));
    }
  };

  input.addEventListener('input', () => { refresh(); oninput?.(input.value); });
  input.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); onrun?.(); return; }
    if (e.key === 'Escape') { escaped = true; return; }
    if (readOnly || e.isComposing) return;
    if (e.key === 'Tab' && !e.shiftKey && !escaped) { e.preventDefault(); insert('  '); }
    if (e.key === 'Enter') {
      const line = input.value.slice(0, input.selectionStart).split('\n').at(-1);
      const indent = line.match(/^ */)[0] + (/[{[(]\s*$/.test(line) ? '  ' : '');
      if (indent) { e.preventDefault(); insert(`\n${indent}`); }
    }
    escaped = false;
  });
  refresh();
  return {
    el,
    get value() { return input.value; },
    set value(text) { input.value = text; refresh(); },
  };
}
