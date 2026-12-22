// โหลดก่อนโค้ดของผู้เล่น: บังคับให้ server ฝึกเปิดเฉพาะในเครื่องนี้ ที่พอร์ตซึ่งเกมจองไว้
// แล้วส่งสัญญาณบอกเกมเมื่อ server พร้อมรับ request
import net from 'node:net';

const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  const callback = args.find((a) => typeof a === 'function');
  this.once('listening', () => process.send?.('ready'));
  return listen.call(this, { port: Number(process.env.LAB_PORT), host: '127.0.0.1' }, callback);
};

// ถ้าเกมปิดไป server ฝึกต้องปิดตาม
process.on('disconnect', () => process.exit(0));
