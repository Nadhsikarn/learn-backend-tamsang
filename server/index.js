// จุดเริ่มของเกม: เปิด server แล้วรอรับ request
import { createApp } from './app.js';
import { stopLab } from './runner.js';

const PORT = Number(process.env.PORT) || 4321;

// ฟังเฉพาะ 127.0.0.1 (เครื่องตัวเอง) เพราะเกมนี้รันโค้ดที่ผู้เล่นพิมพ์จริง ๆ
// ห้ามเปลี่ยนเป็น 0.0.0.0 และห้ามเอา server นี้ขึ้นอินเทอร์เน็ต
const server = createApp(PORT, process.env.TAMSANG_DB).listen(PORT, '127.0.0.1', (error) => {
  if (error) {
    console.error(
      error.code === 'EADDRINUSE'
        ? `พอร์ต ${PORT} มีโปรแกรมอื่นใช้อยู่ (อาจเปิดเกมค้างไว้อีกหน้าต่าง) ปิดอันเดิมก่อนแล้วลองใหม่`
        : error,
    );
    process.exit(1);
  }
  console.log(`\n  ร้านเปิดแล้ว เข้าเล่นที่ http://localhost:${PORT}\n  ปิดเกม: กด Ctrl + C\n`);
});

async function shutdown() {
  await stopLab();
  server.close();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
