// ตัวช่วยเขียนบทเรียน
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// กล่องโค้ดในเนื้อหา
export const code = (text, lang = 'js') =>
  `<pre class="code" data-lang="${lang}"><code>${escapeHtml(text.trim())}</code></pre>`;

// อธิบายโค้ดทีละบรรทัด: [[โค้ด, คำอธิบาย], ...]
export const lines = (rows) =>
  `<dl class="lines">${rows.map(([c, t]) => `<div><dt><code>${escapeHtml(c)}</code></dt><dd>${t}</dd></div>`).join('')}</dl>`;
