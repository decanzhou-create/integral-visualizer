const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SIZES = [16, 32, 48, 64, 128, 256];

async function svgToPng(svgPath, size) {
  const svgBuffer = fs.readFileSync(svgPath);
  return sharp(svgBuffer)
    .resize(size, size)
    .png()
    .toBuffer();
}

function createIco(pngBuffers) {
  // ICO header
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);     // reserved
  header.writeUInt16LE(1, 2);     // type: 1 = ICO
  header.writeUInt16LE(pngBuffers.length, 4);  // image count

  // Directory entries
  const dirSize = 16;  // size of each dir entry
  const headerSize = 6;
  const dirStart = headerSize;
  const imageStart = headerSize + dirSize * pngBuffers.length;

  let dirEntries = [];
  let images = [];
  let offset = imageStart;

  for (let i = 0; i < pngBuffers.length; i++) {
    const png = pngBuffers[i];
    const size = SIZES[i];
    const w = size >= 256 ? 0 : size;  // 0 means 256
    const h = size >= 256 ? 0 : size;

    const entry = Buffer.alloc(16);
    entry.writeUInt8(w, 0);           // width
    entry.writeUInt8(h, 1);           // height
    entry.writeUInt8(0, 2);           // color palette
    entry.writeUInt8(0, 3);           // reserved
    entry.writeUInt16LE(1, 4);        // color planes
    entry.writeUInt16LE(32, 6);       // bits per pixel
    entry.writeUInt32LE(png.length, 8); // image size
    entry.writeUInt32LE(offset, 12);  // offset to image data

    dirEntries.push(entry);
    images.push(png);
    offset += png.length;
  }

  return Buffer.concat([header, ...dirEntries, ...images]);
}

(async () => {
  const svgPath = path.join(__dirname, '..', 'public', 'icon.svg');
  const icoPath = path.join(__dirname, '..', 'public', 'icon.ico');
  const faviconPath = path.join(__dirname, '..', 'app', 'favicon.ico');

  console.log('Generating ICO from SVG...');
  console.log('Rendering at sizes:', SIZES.join(', '));

  const pngBuffers = [];
  for (const size of SIZES) {
    process.stdout.write(`  ${size}x${size}...`);
    const png = await svgToPng(svgPath, size);
    pngBuffers.push(png);
    console.log(` ${png.length} bytes`);
  }

  const ico = createIco(pngBuffers);

  fs.writeFileSync(icoPath, ico);
  console.log(`\nICO written: ${icoPath} (${ico.length} bytes)`);

  // Also update favicon
  fs.writeFileSync(faviconPath, ico);
  console.log(`Favicon updated: ${faviconPath}`);

  console.log('Done!');
})();
