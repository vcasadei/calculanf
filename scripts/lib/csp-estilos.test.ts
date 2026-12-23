import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { ESTILOS, hashesInline, relaxarEstilos } from './csp-estilos.ts';

const hash = (s: string): string => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;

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
  it('adds to script-src the hash of each inline script Astro left out, once', () => {
    const tema = 'document.documentElement.dataset.tema = "dark";';
    const html = `<meta http-equiv="content-security-policy" content="script-src 'self' ${hash('ja()')}"><script>ja()</script><script>${tema}</script><script>${tema}</script><script type="module" src="/a.js"></script>`;
    expect(hashesInline(html)).toEqual([hash('ja()'), hash(tema)]);
    const r = relaxarEstilos(html).html;
    expect(r).toContain(`script-src 'self' ${hash('ja()')} ${hash(tema)};`);
    expect(r.split(hash('ja()')).length).toBe(2);
  });
});
