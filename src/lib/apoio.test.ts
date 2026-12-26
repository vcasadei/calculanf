import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APOIO } from './apoio.ts';

/** CRC-16/CCITT-FALSE, the check Pix codes end with. */
function crc(texto: string): string {
  let c = 0xffff;
  for (const b of Buffer.from(texto)) {
    c ^= b << 8;
    for (let i = 0; i < 8; i++) c = ((c & 0x8000) === 0 ? c << 1 : (c << 1) ^ 0x1021) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

describe('support links', () => {
  it('the Pix code is intact and carries the key', () => {
    expect(APOIO.pixCopiaECola.slice(-4)).toBe(crc(APOIO.pixCopiaECola.slice(0, -4)));
    expect(APOIO.pixCopiaECola).toContain(`0136${APOIO.chavePix}`);
  });
  it('the QR code is the one checked by hand against the Pix code: a change needs a new check', () => {
    expect(createHash('sha256').update(readFileSync('public/pix-qr.svg')).digest('hex')).toBe('6b5ca8e991196b71499bbf21addc3a13700bcbc48a6540bd57cb7909eaaf2571');
  });
});
