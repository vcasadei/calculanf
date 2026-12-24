import { describe, expect, it } from 'vitest';
import { abrirPassos, cabecalhoNota, estiloRodape, linhaRodape } from './nota-impressao.ts';

const DIA = new Date(2026, 0, 5, 10, 0, 0);

describe('cabecalhoNota', () => {
  it('names each calculator and dates the note', () => {
    expect(cabecalhoNota('/simulador-pme/', null, DIA)).toEqual({ simulador: 'Simulador PME: MEI, Simples ou Lucro Presumido', data: '05/01/2026', dados: [] });
    expect(cabecalhoNota('/simulador-empresa/', null, DIA)?.simulador).toBe('Simulador de empresas: Lucro Presumido ou Lucro Real');
    expect(cabecalhoNota('/comparativo/', null, DIA)?.simulador).toBe('Antes e depois: quanto muda o imposto');
    expect(cabecalhoNota('/calculadora-itens/', null, DIA)?.simulador).toBe('Calculadora de itens da nota');
  });

  it('lists what the visitor filled in, as the page shows it', () => {
    const contexto = { calculadora: 'pme', respostas: { receita: { rotulo: 'Quanto você fatura por mês?', texto: 'R$ 20.000,00' } }, resultado: {} };
    expect(cabecalhoNota('/simulador-pme/', contexto, DIA)?.dados).toEqual([{ rotulo: 'Quanto você fatura por mês?', texto: 'R$ 20.000,00' }]);
  });

  it('has no note outside a calculator', () => {
    expect(cabecalhoNota('/', null, DIA)).toBeNull();
    expect(cabecalhoNota('/guias/', null, DIA)).toBeNull();
  });
});

describe('linhaRodape', () => {
  it('carries the origin, date, source, data version and notice', () => {
    expect(linhaRodape('05/01/2026', 'V0074')).toBe('Impresso de calculanf.com.br em 05/01/2026. Fonte: calculadora oficial RTC da Receita Federal, dados V0074. Simulação educativa, sem valor fiscal: confirme com um contador.');
  });

  it('leaves the version out while unknown', () => {
    expect(linhaRodape('05/01/2026', null)).toContain('Receita Federal. Simulação');
  });
});

describe('estiloRodape', () => {
  it('writes the line and the page number in the bottom margin, print only', () => {
    const css = estiloRodape('Uma linha');
    expect(css.startsWith('@media print { @page {')).toBe(true);
    expect(css).toContain('@bottom-left { content: "Uma linha";');
    expect(css).toContain('counter(page) " / " counter(pages)');
  });

  it('escapes quotes and backslashes so the line cannot end the CSS string', () => {
    expect(estiloRodape('a "b" \\ c')).toContain('content: "a \\"b\\" \\\\ c";');
  });
});

describe('abrirPassos', () => {
  it('opens the closed result sections in main, except the optional inputs', () => {
    const detalhe = (aberto: boolean, classe = ''): { open: boolean; classe: string } => ({ open: aberto, classe });
    const todos = [detalhe(false), detalhe(true), detalhe(false, 'itens__avancados')];
    const raiz = {
      querySelectorAll: (seletor: string) => {
        expect(seletor).toBe('main details:not([open]):not(.itens__avancados)');
        return todos.filter((d) => !d.open && d.classe !== 'itens__avancados');
      },
    } as unknown as ParentNode;
    const abertos = abrirPassos(raiz);
    expect(abertos).toHaveLength(1);
    expect(todos.map((d) => d.open)).toEqual([true, true, false]);
  });
});
