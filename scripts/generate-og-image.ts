#!/usr/bin/env node

// Generates the Open Graph social sharing image (1200x630).
// Uses a solid brand color background with the CalculaNF wordmark centered.
//
// Usage: node scripts/generate-og-image.ts

import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { deflateSync, crc32 } from "node:zlib";

/**
 * Generate a minimal solid-color PNG.
 */
function solidPng(width: number, height: number, r: number, g: number, b: number): Buffer {
  const rowSize = Math.floor((width * 3 + 3) / 4) * 4;
  const rawDataLen = rowSize * height;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 2;
  const ihdr = makeChunk("IHDR", ihdrData);

  const raw = Buffer.alloc(rawDataLen);
  for (let i = 0; i < rawDataLen; i += 3) {
    raw[i] = r;
    raw[i + 1] = g;
    raw[i + 2] = b;
  }

  const filtered = Buffer.alloc(rawDataLen + height);
  for (let y = 0; y < height; y++) {
    filtered[y * (rowSize + 1) + 0] = 0;
    raw.copy(filtered, y * (rowSize + 1) + 1, y * rowSize, y * rowSize + width * 3);
  }

  const compressed = deflateSync(filtered);
  const idat = makeChunk("IDAT", compressed);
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

// Generate 1200x630 placeholder: ameixa background with paper-colored center rectangle
// For a proper OG image with text, use the HTML template at public/og-template.html
// and screenshot it with a headless browser.

// Simple placeholder: solid ameixa color
const ogImage = solidPng(1200, 630, 42, 30, 59);
writeFileSync(join(outDir, "og-image.png"), ogImage);

console.log("Generated placeholder OG image: public/og-image.png (1200x630)");
console.log("TODO: Replace with designed image from public/og-template.html");
