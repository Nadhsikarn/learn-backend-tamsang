// โหลดก่อนโค้ดของผู้เล่น: บังคับให้ server ฝึกเปิดเฉพาะในเครื่องนี้ ที่พอร์ตซึ่งเกมจองไว้
// แล้วส่งสัญญาณบอกเกมเมื่อ server พร้อมรับ request
import express from 'express';
import net from 'node:net';

const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  const callback = args.find((a) => typeof a === 'function');
  this.once('listening', () => process.send?.('ready'));
  return listen.call(this, { port: Number(process.env.LAB_PORT), host: '127.0.0.1' }, callback);
};

// ถ้าเกมปิดไป server ฝึกต้องปิดตาม
process.on('disconnect', () => process.exit(0));

// ถ้าลืม return แล้วตอบซ้ำ บางครั้ง Express เงียบไปเฉย ๆ เกมจึงเตือนให้เห็นใน log
const { json } = express.response;
express.response.json = function (body) {
  if (this.headersSent) console.error('[ตามสั่ง] ตอบซ้ำ: route นี้ตอบไปแล้ว แต่โค้ดยังทำต่อจนตอบอีกครั้ง');
  return json.call(this, body);
};
