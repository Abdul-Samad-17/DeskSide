import fs from "fs";
import path from "path";

const imgPath = path.join(process.cwd(), "public", "images", "room-scene.png");
const buffer = fs.readFileSync(imgPath);

// PNG header: width is at byte 16 (4 bytes), height is at byte 20 (4 bytes)
const width = buffer.readUInt32BE(16);
const height = buffer.readUInt32BE(20);

console.log(`Natural Image Dimensions: ${width} x ${height} (Aspect Ratio: ${(width / height).toFixed(4)})`);
