// จุดเดียวที่หน้าเว็บคุยกับ backend ของเกม
async function call(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('ต่อกับเกมไม่ได้ เช็กว่าหน้าต่างที่สั่ง npm start ยังเปิดอยู่');
  }
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.error), { status: response.status });
  return data;
}

// ความคืบหน้าล่าสุดจาก backend
export let state = null;
const keep = async (promise) => {
  const fresh = await promise;
  state = { ...fresh, done: [...new Set([...fresh.done, ...pending()])] };
  return state;
};

// ขั้นที่ทำผ่านแล้วแต่ backend ยังไม่ได้บันทึก เก็บไว้ในเบราว์เซอร์ก่อน แล้วส่งใหม่ตอนเปิดเกมรอบหน้า
const PENDING = 'tamsang-pending';
const pending = () => JSON.parse(localStorage.getItem(PENDING) || '[]');
const setPending = (ids) => localStorage.setItem(PENDING, JSON.stringify(ids));
export const needsRestart = () => Boolean(state?.stale) || pending().length > 0;

export async function loadState() {
  for (const id of pending()) {
    try {
      await call('POST', `/api/steps/${id}/done`);
      setPending(pending().filter((p) => p !== id));
    } catch { /* ยังบันทึกไม่ได้ เก็บไว้ก่อน */ }
  }
  return keep(call('GET', '/api/state'));
}
export async function finishStep(id) {
  try {
    await keep(call('POST', `/api/steps/${id}/done`));
  } catch (error) {
    setPending([...new Set([...pending(), id])]);
    state.done = [...new Set([...state.done, id])];
    throw error;
  }
}
export const answerCard = (id, remembered) => keep(call('POST', `/api/cards/${id}/answer`, { remembered }));
export const saveField = (field, value) => {
  state.workbook[field] = value;
  return call('PUT', `/api/workbook/${field}`, { value });
};
export const labFiles = (id) => call('GET', `/api/labs/${id}/files`);
export const saveLab = (id, files) => call('PUT', `/api/labs/${id}/files`, { files });
export const checkLab = (id, files) => call('POST', `/api/labs/${id}/check`, { files });
export const sendRequest = (id, request) => call('POST', `/api/labs/${id}/send`, request);
export const runSql = (id, sql) => call('POST', `/api/sql/${id}`, { sql });
