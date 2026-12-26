import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import base from './base.json' with { type: 'json' };
import { BASE, type Entrada } from './busca.ts';
import { acrescimos } from './conferencia.ts';

const rascunhos: Entrada[] = existsSync('src/assistente/rascunhos.json')
  ? (JSON.parse(readFileSync('src/assistente/rascunhos.json', 'utf8')) as { entradas: Entrada[] }).entradas
  : [];

/** The rules every entry follows, reviewed or not: never invent, always cite. */
function confere(e: Entrada): void {
  expect(e.perguntas.length, e.id).toBeGreaterThan(0);
  expect(e.trecho.trim(), e.id).not.toBe('');
  expect(e.fonte.titulo.trim(), e.id).not.toBe('');
  expect(e.fonte.url, e.id).toMatch(/^(\/|https:\/\/)/);
  if (e.fonte.url.startsWith('https://')) expect(e.fonte.consultado, e.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(acrescimos(e.resposta, e.trecho), e.id).toEqual([]);
}

describe('reviewed base', () => {
  it('ships only reviewed entries', () => {
    expect(base.entradas.every((e) => e.revisado)).toBe(true);
    expect(BASE).toHaveLength(base.entradas.length);
  });

  it('quotes sentences that are in the guide it cites', () => {
    const limpo = (t: string): string => t.replace(/\]\[\w+\]|[*[\]]/g, '').replace(/\s+/g, ' ');
    for (const e of base.entradas) {
      const guia = /^\/guia\/([\w-]+)/.exec(e.fonte.url)?.[1];
      if (guia !== undefined) expect(limpo(readFileSync(`src/content/guides/${guia}.md`, 'utf8')), e.id).toContain(limpo(e.trecho));
    }
  });

  it('cites a source and adds nothing to its excerpt', () => {
    for (const e of base.entradas as Entrada[]) confere(e);
  });

  it('has unique ids, also against the drafts', () => {
    const ids = [...base.entradas, ...rascunhos].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('drafts waiting for review', () => {
  it('are not reviewed and follow the same rules', () => {
    for (const e of rascunhos) {
      expect(e.revisado, e.id).toBe(false);
      confere(e);
    }
  });
});
