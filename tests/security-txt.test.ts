import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const texto = readFileSync('public/.well-known/security.txt', 'utf8');

describe('security.txt (spec supply-chain-security, Vulnerability disclosure)', () => {
  it('has a contact and the canonical address', () => {
    expect(texto).toMatch(/^Contact: https:\/\/calculanf\.com\.br\/contato$/m);
    expect(texto).toMatch(/^Canonical: https:\/\/calculanf\.com\.br\/\.well-known\/security\.txt$/m);
  });

  it('expires more than 30 days from now (renew it before this test fails)', () => {
    const linha = /^Expires: (.+)$/m.exec(texto);
    expect(linha).not.toBeNull();
    const expira = Date.parse(linha?.[1] ?? '');
    expect(expira - Date.now()).toBeGreaterThan(30 * 24 * 60 * 60 * 1000);
  });
});
