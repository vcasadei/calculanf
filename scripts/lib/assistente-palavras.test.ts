import { describe, expect, it } from 'vitest';
import { aprovarPalavras, problemasPalavras, tabelaPalavras } from './assistente-palavras.ts';
import type { ArquivoPalavras } from '../../src/assistente/entendimento/negocio.ts';

describe('tabelaPalavras', () => {
  const vazio: ArquivoPalavras = { entradas: [], apelidos: [] };
  it('shows the reviewed list and the drafts, one row per entry and nickname', () => {
    const revisado: ArquivoPalavras = {
      entradas: [{ id: 'tech', termos: ['dev', 'programador'], perfil: 'tech', atividade: 'servicos-geral', revisado: true }],
      apelidos: [{ termo: 'bh', municipio: 3106200, revisado: true }],
    };
    const rascunho: ArquivoPalavras = { entradas: [{ id: 'saude', termos: ['medico'], perfil: 'saude', revisado: false }], apelidos: [] };
    const doc = tabelaPalavras(revisado, rascunho);
    expect(doc).toContain('# Lista de palavras da Continha');
    expect(doc.indexOf('| `tech` |')).toBeLessThan(doc.indexOf('## Rascunhos'));
    expect(doc.indexOf('| `saude` |')).toBeGreaterThan(doc.indexOf('## Rascunhos'));
    expect(doc).toContain('| `bh` | 3106200 |');
  });

  it('says "Nenhuma." for an empty list', () => {
    expect(tabelaPalavras(vazio, vazio).match(/Nenhuma\./g)).toHaveLength(2);
  });

  it('escapes pipes in terms', () => {
    expect(tabelaPalavras({ entradas: [{ id: 'x', termos: ['a | b'], revisado: true }], apelidos: [] }, vazio)).toContain('a \\| b');
  });
});

describe('aprovarPalavras', () => {
  it('moves approved entries to revisado with revisado: true', () => {
    const revisado: ArquivoPalavras = { entradas: [], apelidos: [] };
    const rascunho: ArquivoPalavras = {
      entradas: [{ id: 'a', termos: ['x'], revisado: false }],
      apelidos: [],
    };
    const result = aprovarPalavras(revisado, rascunho, ['a']);
    expect(result.revisado.entradas.map((e) => [e.id, e.revisado])).toEqual([['a', true]]);
    expect(result.rascunho.entradas).toHaveLength(0);
  });

  it('throws Error for an unknown id', () => {
    const revisado: ArquivoPalavras = { entradas: [], apelidos: [] };
    const rascunho: ArquivoPalavras = { entradas: [], apelidos: [] };
    expect(() => aprovarPalavras(revisado, rascunho, ['x'])).toThrow('Rascunho não encontrado: x');
  });

  it('moves nickname approvals', () => {
    const revisado: ArquivoPalavras = { entradas: [], apelidos: [] };
    const rascunho: ArquivoPalavras = {
      entradas: [],
      apelidos: [{ termo: 'bh', municipio: 3106200, revisado: false }],
    };
    const result = aprovarPalavras(revisado, rascunho, ['bh']);
    expect(result.revisado.apelidos.map((a) => [a.termo, a.revisado])).toEqual([['bh', true]]);
    expect(result.rascunho.apelidos).toHaveLength(0);
  });
});

describe('problemasPalavras', () => {
  it('detects an entry without revisado: true', () => {
    const revisado: ArquivoPalavras = {
      entradas: [{ id: 'x', termos: ['a'], revisado: false }],
      apelidos: [],
    };
    const rascunho: ArquivoPalavras = { entradas: [], apelidos: [] };
    expect(problemasPalavras(revisado, rascunho)).toContain('Entrada "x" sem revisado: true');
  });

  it('detects a duplicate term within revisado', () => {
    const revisado: ArquivoPalavras = {
      entradas: [
        { id: 'a', termos: ['x', 'y'], revisado: true },
        { id: 'b', termos: ['y', 'z'], revisado: true },
      ],
      apelidos: [],
    };
    const rascunho: ArquivoPalavras = { entradas: [], apelidos: [] };
    expect(problemasPalavras(revisado, rascunho)).toContain('Termo repetido: "y"');
  });

  it('detects a duplicate term between revisado and rascunho', () => {
    const revisado: ArquivoPalavras = {
      entradas: [{ id: 'a', termos: ['x'], revisado: true }],
      apelidos: [],
    };
    const rascunho: ArquivoPalavras = {
      entradas: [{ id: 'b', termos: ['x', 'y'], revisado: false }],
      apelidos: [],
    };
    expect(problemasPalavras(revisado, rascunho)).toContain('Termo repetido entre revisado e rascunho: "x"');
  });

  it('returns empty when both lists are clean', () => {
    const revisado: ArquivoPalavras = {
      entradas: [{ id: 'a', termos: ['x'], revisado: true }],
      apelidos: [],
    };
    const rascunho: ArquivoPalavras = {
      entradas: [{ id: 'b', termos: ['y'], revisado: false }],
      apelidos: [],
    };
    expect(problemasPalavras(revisado, rascunho)).toEqual([]);
  });

  it('returns empty for the real files', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = process.cwd();

    const rascunhoPath = path.join(root, 'src/assistente/palavras-rascunho.json');
    const revisadoPath = path.join(root, 'src/assistente/palavras.json');

    const rascunho = JSON.parse(fs.readFileSync(rascunhoPath, 'utf8')) as ArquivoPalavras;
    const revisado = JSON.parse(fs.readFileSync(revisadoPath, 'utf8')) as ArquivoPalavras;

    expect(problemasPalavras(revisado, rascunho)).toEqual([]);
  });
});
