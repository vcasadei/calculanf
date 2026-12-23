import { describe, expect, it } from 'vitest';
import { EVENTO_RELATO, pedirRelato, textoRelatoContinha, type PreRelato } from './pedir-relato.ts';

describe('pedirRelato', () => {
  it('dispatches the report event with the text', () => {
    const alvo = new EventTarget();
    let recebido: PreRelato | null = null;
    alvo.addEventListener(EVENTO_RELATO, (e) => { recebido = (e as CustomEvent<PreRelato>).detail; });
    pedirRelato({ problema: 'p', esperado: 'e' }, alvo);
    expect(recebido).toEqual({ problema: 'p', esperado: 'e' });
  });
});

describe('textoRelatoContinha', () => {
  it('names the question, the entry and the base for a wrong answer', () => {
    const t = textoRelatoContinha({ tipo: 'resposta', pergunta: 'o que é a CBS?', id: 'cbs', versao: 'assistente-2026.12.3' });
    expect(t).toContain('respondeu algo errado');
    expect(t).toContain('"o que é a CBS?"');
    expect(t).toContain('cbs (base assistente-2026.12.3)');
    expect(t.endsWith('O que está errado: ')).toBe(true);
  });

  it('names the question and the base when she did not know', () => {
    const t = textoRelatoContinha({ tipo: 'nao-sei', pergunta: 'e o IPVA?', versao: 'v1' });
    expect(t).toContain('não soube responder');
    expect(t).toContain('"e o IPVA?" (base v1)');
    expect(t.endsWith('O que eu queria saber: ')).toBe(true);
  });
});
