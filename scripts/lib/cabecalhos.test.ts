import { describe, expect, it } from 'vitest';
import { CABECALHOS_ESPERADOS, problemasDeCabecalhos } from './cabecalhos.ts';

describe('security header check (security-hardening: Header check in CI)', () => {
  it('passes when every header is present with its value, whatever the case of the names', () => {
    const h = new Headers();
    for (const [nome, valor] of Object.entries(CABECALHOS_ESPERADOS)) h.set(nome.toUpperCase(), valor);
    expect(problemasDeCabecalhos(h)).toEqual([]);
  });

  it('names a missing header and one with a different value', () => {
    const h = new Headers(CABECALHOS_ESPERADOS as Record<string, string>);
    h.delete('x-frame-options');
    h.set('referrer-policy', 'no-referrer');
    expect(problemasDeCabecalhos(h)).toEqual([
      'referrer-policy é "no-referrer", esperado "strict-origin-when-cross-origin"',
      'x-frame-options ausente',
    ]);
  });
});
