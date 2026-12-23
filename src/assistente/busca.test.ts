import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BASE, buscar, palavrasDe } from './busca.ts';

/** Questions a visitor may type and the entry they must get (null: "não sei"). */
const CASOS: readonly [string, string | null][] = [
  ['o que é a CBS?', 'cbs'],
  ['CBS substitui o PIS?', 'cbs'],
  ['o que é IBS', 'ibs'],
  ['o que vai substituir o ICMS', 'ibs'],
  ['imposto seletivo', 'is'],
  ['imposto do pecado sobre bebida', 'is'],
  ['o que é a reforma tributária', 'reforma'],
  ['quando começa a reforma?', 'quando'],
  ['até quando vai a transição', 'quando'],
  ['por que fizeram a reforma', 'por-que'],
  ['qual alíquota vocês usam nos próximos anos', 'valores-futuros'],
  ['o cálculo é oficial?', 'motor'],
  ['posso confiar no resultado', 'motor'],
  ['vocês guardam meus dados?', 'privacidade'],
  ['isso substitui meu contador', 'contador'],
  ['vocês emitem nota fiscal?', 'contador'],
  ['o que é pró-labore', 'pro-labore'],
  ['o que é fator R?', 'fator-r'],
  ['em qual anexo do simples eu fico', 'anexo'],
  ['minha empresa é nova, o que coloco no faturamento dos 12 meses', 'rbt12'],
  ['posso ser MEI?', 'mei'],
  ['vale a pena pagar CBS e IBS por fora do DAS', 'por-fora'],
  ['o que é crédito de imposto', 'credito'],
  ['ISS fixo de sociedade de médicos', 'iss-fixo'],
  ['e se eu não souber um valor', 'nao-sei'],
  ['qual a capital da França', null],
  ['receita de bolo de cenoura', null],
  ['', null],
  ['???', null],
];

describe('buscar (tax-assistant: Answers only from reviewed content)', () => {
  it.each(CASOS)('"%s" → %s', (pergunta, esperado) => {
    const achado = buscar(pergunta);
    expect(achado.tipo === 'resposta' ? achado.entrada.id : null).toBe(esperado);
  });

  it('every entry is found by its own first question, or by an earlier entry asked the same way', () => {
    const mesma = (x: string, y: string): boolean => palavrasDe(x).join(' ') === palavrasDe(y).join(' ');
    BASE.forEach((e, i) => {
      const q = e.perguntas[0] ?? '';
      const achado = buscar(q);
      const id = achado.tipo === 'resposta' ? achado.entrada.id : null;
      const aceitos = [e.id, ...BASE.slice(0, i).filter((o) => o.perguntas.some((p) => mesma(p, q))).map((o) => o.id)];
      expect(aceitos, q).toContain(id);
    });
  });

  it('every answer points to a page of the site or to an official https source', () => {
    const paginas = new Set(['/glossario/cbs', '/glossario/ibs', '/glossario/is', '/guia/reforma-tributaria', '/guia/como-usar-a-calculadora']);
    for (const e of BASE) {
      const url = e.fonte.url;
      if (url.startsWith('https://')) continue;
      const arquivo = `src/pages${url}.astro`;
      expect(paginas.has(url) || existsSync(arquivo), `${e.id}: ${url}`).toBe(true);
    }
  });

  it('ids are unique', () => {
    expect(new Set(BASE.map((e) => e.id)).size).toBe(BASE.length);
  });

  it('palavrasDe drops accents, stop words and plurals', () => {
    expect(palavrasDe('O que são as Contribuições?')).toEqual(['contribuicoe']);
    expect(palavrasDe('Pró-labore, já!')).toEqual(['pro-labore', 'ja']);
  });
});
