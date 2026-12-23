import { describe, expect, it } from 'vitest';
import { ESTILOS, relaxarEstilos } from './csp-estilos.ts';

describe('relaxarEstilos', () => {
  it('replaces style-src and keeps script-src with its hashes', () => {
    const html = `<head><meta http-equiv="content-security-policy" content="default-src 'self';script-src 'self' 'sha256-abc=';style-src 'self' 'sha256-def='"></head>`;
    const r = relaxarEstilos(html);
    expect(r.trocas).toBe(1);
    expect(r.html).toContain(`script-src 'self' 'sha256-abc='`);
    expect(r.html).toContain(ESTILOS);
    expect(r.html).not.toContain('sha256-def=');
  });
  it('adds style-src when missing, and leaves pages without a CSP alone', () => {
    expect(relaxarEstilos(`<meta http-equiv="content-security-policy" content="default-src 'self'">`).html).toContain(`default-src 'self';${ESTILOS}`);
    expect(relaxarEstilos('<p>sem política</p>')).toEqual({ html: '<p>sem política</p>', trocas: 0 });
  });
});
