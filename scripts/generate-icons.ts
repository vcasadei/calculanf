#!/usr/bin/env node

// Generates simple solid-color PNG icons for favicon and app icon use.
// The actual icons should be designed from the SVG symbol.
//
// Usage: node scripts/generate-icons.ts

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync, crc32 } from "node:zlib";

/**
 * Generate a minimal solid-color PNG.
 * @param width - Width in pixels.
 * @param height - Height in pixels.
 * @param r - Red (0-255).
 * @param g - Green (0-255).
 * @param b - Blue (0-255).
 * @returns PNG file as Buffer.
 */
function solidPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  const rowSize = Math.floor((width * 3 + 3) / 4) * 4;
  const rawDataLen = rowSize * height;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type: RGB
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdr = makeChunk("IHDR", ihdrData);

  // IDAT chunk (image data)
  const raw = Buffer.alloc(rawDataLen);
  for (let i = 0; i < rawDataLen; i += 3) {
    raw[i] = r;
    raw[i + 1] = g;
    raw[i + 2] = b;
  }

  // Filtered data: each row starts with filter byte 0 (none)
  const filtered = Buffer.alloc(rawDataLen + height);
  for (let y = 0; y < height; y++) {
    filtered[y * (rowSize + 1) + 0] = 0; // filter: none
    raw.copy(filtered, y * (rowSize + 1) + 1, y * rowSize, y * rowSize + width * 3);
  }

  const compressed = deflateSync(filtered);
  const idat = makeChunk("IDAT", compressed);

  // IEND chunk
  const iend = makeChunk("IEND", Buffer.alloc(0));

  return Buffer.concat([signature, ihdr, idat, iend]);
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crc = crc32(Buffer.concat([typeBuf, data]));
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc >>> 0, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const outDir = join(process.cwd(), "public");
mkdirSync(outDir, { recursive: true });

// Favicon sizes
writeFileSync(join(outDir, "favicon-16x16.png"), solidPng(16, 16, 42, 30, 59)); // ameixa
writeFileSync(join(outDir, "favicon-32x32.png"), solidPng(32, 32, 42, 30, 59)); // ameixa

// App icons
writeFileSync(join(outDir, "apple-touch-icon.png"), solidPng(180, 180, 42, 30, 59)); // ameixa
writeFileSync(join(outDir, "icon-192.png"), solidPng(192, 192, 42, 30, 59)); // ameixa
writeFileSync(join(outDir, "icon-512.png"), solidPng(512, 512, 42, 30, 59)); // ameixa

console.log("Generated placeholder PNG icons in public/");
console.log("TODO: Replace with designed icons from the SVG symbol.");
