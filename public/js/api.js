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
  if (!response.ok) throw new Error(data.error);
  return data;
}

// ความคืบหน้าล่าสุดจาก backend
export let state = null;
const keep = async (promise) => { state = await promise; return state; };

export const loadState = () => keep(call('GET', '/api/state'));
export const finishStep = (id) => keep(call('POST', `/api/steps/${id}/done`));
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
