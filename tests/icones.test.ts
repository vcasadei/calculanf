/** The icons the manifest and the pages point to are real images, not single-colour placeholders. */
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

interface Png { largura: number; altura: number; cores: number }

/** Reads the size and counts the distinct pixel values of an 8-bit RGB/RGBA PNG. */
function lerPng(arquivo: string): Png {
  const b = readFileSync(arquivo);
  const largura = b.readUInt32BE(16), altura = b.readUInt32BE(20), tipo = b[25];
  const canais = tipo === 6 ? 4 : 3;
  const partes: Buffer[] = [];
  for (let i = 8; i < b.length; ) {
    const tam = b.readUInt32BE(i), nome = b.toString('ascii', i + 4, i + 8);
    if (nome === 'IDAT') partes.push(b.subarray(i + 8, i + 8 + tam));
    i += 12 + tam;
  }
  const dados = inflateSync(Buffer.concat(partes));
  const linha = largura * canais;
  // Filters change the bytes but not whether a row repeats; distinct filtered bytes per row is
  // enough to tell a flat image from a drawn one.
  const valores = new Set<number>();
  for (let y = 0; y < altura; y++) for (let x = 1; x <= linha; x++) valores.add(dados[y * (linha + 1) + x] ?? 0);
  return { largura, altura, cores: valores.size };
}

const manifesto = JSON.parse(readFileSync('public/manifest.json', 'utf8')) as { icons: { src: string; sizes: string }[] };

describe('icons', () => {
  it.each(manifesto.icons)('$src has the declared size and is drawn', ({ src, sizes }) => {
    const png = lerPng(`public${src}`);
    expect(`${String(png.largura)}x${String(png.altura)}`).toBe(sizes);
    expect(png.cores).toBeGreaterThan(8);
  });

  it('the link preview is 1200 × 630 and drawn', () => {
    const png = lerPng('public/og-image.png');
    expect([png.largura, png.altura]).toEqual([1200, 630]);
    expect(png.cores).toBeGreaterThan(8);
  });
});
