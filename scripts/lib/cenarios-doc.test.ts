import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CENARIOS, type Cenario } from '../../e2e/cenarios-continha.ts';
import { imagensCenarios, paginaCenarios } from './cenarios-doc.ts';

describe('docs/assistente-cenarios.md', () => {
  it('is what scripts/cenarios-doc.ts writes from the scenario list (run it after changing a scenario)', () => {
    expect(readFileSync('docs/assistente-cenarios.md', 'utf8')).toBe(paginaCenarios(CENARIOS));
  });

  it('has a screenshot for every scenario (retake them with CAPTURAR=1)', () => {
    for (const arquivo of imagensCenarios(CENARIOS)) expect(existsSync(`docs/${arquivo}`), arquivo).toBe(true);
  });

  it('documents the 24 scenarios of the spec, numbered in order', () => {
    expect(CENARIOS.map((c) => c.numero)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  });
});

describe('paginaCenarios', () => {
  const base: Cenario = { numero: 3, frase: 'faturo 10 | mil', pagina: '/', escolhas: [['É por mês?', 'por mês']], fim: 'recibo', simulador: 'PME', mostra: 'Abre o PME.', linhas: [['Quanto?', 'R$ 10.000,00']] };

  it('writes a summary row and a section with the questions, the lines and the screenshot', () => {
    const md = paginaCenarios([base]);
    expect(md).toContain('| [03](#03) | faturo 10 \\| mil | PME |');
    expect(md).toContain('## 03\n\n> faturo 10 \\| mil\n');
    expect(md).toContain('| A Continha pergunta | É por mês? → **por mês** |');
    expect(md).toContain('| Quanto? | R$ 10.000,00 |');
    expect(md).toContain('![Cenário 03: o que a Continha mostra e o que ela preenche](imagens/cenarios/03.jpg)');
    expect(md).not.toContain('Por quê');
  });

  it('shows the old value of a corrected line and the reason for the simulator', () => {
    const md = paginaCenarios([{ ...base, motivo: 'Acima do limite.', pagina: '/simulador-pme/#receita=1', linhas: [['Quanto?', 'R$ 25.000,00', 'R$ 10.000,00']] }]);
    expect(md).toContain('| Começa em | `/simulador-pme`, com o formulário já preenchido |');
    expect(md).toContain('| Por quê | Acima do limite. |');
    expect(md).toContain('| Quanto? | R$ 10.000,00 | R$ 25.000,00 |');
  });

  it('escapes backslashes before pipes in a cell', () => {
    expect(paginaCenarios([{ ...base, frase: 'a \\| b' }])).toContain('> a \\\\\\| b');
  });

  it('names the endings without a receipt', () => {
    const md = paginaCenarios([{ ...base, fim: 'itens', pagina: '/calculadora-itens/' }, { ...base, numero: 4, fim: 'nao-entendi', linhas: [] }]);
    expect(md).toContain('| Vai para | Calculadora de itens da nota |');
    expect(md).toContain('| Começa em | `/calculadora-itens` |');
    expect(md).toContain('| Vai para | "Não entendi" e a triagem |');
  });
});
