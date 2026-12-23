import { describe, expect, it } from 'vitest';
import type { Entrada } from '../../src/assistente/busca.ts';
import { aprovar, tabelaRevisao } from './assistente-base.ts';

const r = (id: string, titulo = 'Sebrae: FAQ'): Entrada => ({
  id, perguntas: ['O que é | isso?', 'outra'], palavras: [], resposta: 'Resposta.', trecho: 'Trecho\nda fonte.',
  fonte: { titulo, url: 'https://exemplo.gov.br', data: '2026-01', consultado: '2026-12-23' }, revisado: false,
});

describe('tabelaRevisao', () => {
  it('groups by source, escapes pipes and flattens line breaks', () => {
    const t = tabelaRevisao([r('a'), r('b', 'Receita: cartilha')]);
    expect(t).toContain('## Sebrae: FAQ');
    expect(t).toContain('## Receita: cartilha');
    expect(t).toContain('(publicada em 2026-01), consultada em 2026-12-23');
    expect(t).toContain('| `a` | O que é \\| isso? | Resposta. | Trecho da fonte. | 2 |');
  });
  it('escapes backslashes before pipes', () => {
    const e = r('a');
    e.resposta = 'a \\| b';
    expect(tabelaRevisao([e])).toContain('| a \\\\\\| b |');
  });
  it('omits the publication date when the source has none', () => {
    const e = r('a');
    delete e.fonte.data;
    expect(tabelaRevisao([e])).toContain('https://exemplo.gov.br, consultada em');
  });
});

describe('aprovar', () => {
  it('moves the approved drafts into the base, marked reviewed', () => {
    const s = aprovar({ versao: 'v', entradas: [] }, [r('a'), r('b')], ['b']);
    expect(s.base.entradas.map((e) => [e.id, e.revisado])).toEqual([['b', true]]);
    expect(s.rascunhos.map((e) => e.id)).toEqual(['a']);
  });
  it('refuses an id that is not a draft', () => {
    expect(() => aprovar({ versao: 'v', entradas: [] }, [r('a')], ['x'])).toThrow('Rascunho não encontrado: x');
  });
});
