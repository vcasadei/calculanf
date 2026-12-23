import { afterEach, describe, expect, it } from 'vitest';
import { dadosOficiais } from '../comparativo/dados/index.ts';
import { perguntasComparativo } from '../comparativo/perguntas.ts';
import { perguntasPme } from '../pme/perguntas.ts';
import { calculadoraDaPagina, definirModo, ESPERA_SIMULACAO_MS, filtrar, PERGUNTAS_MEDIDAS, registrar, registrarSimulacao, usarAmbienteMedicao, type AmbienteMedicao } from './medicao.ts';

function falso(sorteio = 0.5, comUmami = true): { a: AmbienteMedicao; enviados: [string, Record<string, string>][]; rodar: () => void } {
  const enviados: [string, Record<string, string>][] = [];
  let tarefa: (() => void) | null = null;
  const a: AmbienteMedicao = {
    umami: () => (comUmami ? { track: (n, d) => { enviados.push([n, d]); } } : undefined),
    sorteio: () => sorteio,
    agendar: (f, ms) => { expect(ms).toBe(ESPERA_SIMULACAO_MS); tarefa = f; return 1; },
    cancelar: () => { tarefa = null; },
  };
  return { a, enviados, rodar: () => { tarefa?.(); tarefa = null; } };
}

afterEach(() => { usarAmbienteMedicao(); });

describe('allow-list (spec usage-analytics, Value outside the allow-list)', () => {
  it('drops unknown properties and values, keeps allowed ones', () => {
    expect(filtrar('simulacao', { calculadora: 'pme', perfil: 'tech', receita: '20000', modo: 'robo' })).toEqual({ calculadora: 'pme', perfil: 'tech' });
    expect(filtrar('cnpj', { usou: 'sim', cnpj: '11222333000181' })).toEqual({ usou: 'sim' });
    expect(filtrar('nao-sei', { calculadora: 'pme', pergunta: 'R$ 1.000' })).toEqual({ calculadora: 'pme' });
  });
  it('unknown events are not sent', () => {
    const f = falso();
    usarAmbienteMedicao(f.a);
    expect(filtrar('pagina', {})).toBeNull();
    expect(registrar('pagina' as never, {})).toBe(false);
    expect(f.enviados).toEqual([]);
  });
  it('every "Não sei" question of the simulators is in the list', () => {
    const d = dadosOficiais();
    const ids = [...perguntasPme(() => [], d), ...perguntasComparativo(() => [], d)].filter((p) => p.naoSei !== undefined).map((p) => p.id);
    for (const id of ids) expect(PERGUNTAS_MEDIDAS).toContain(id);
  });
});

describe('registrar', () => {
  it('sends to Umami when loaded and in the sample', () => {
    const f = falso();
    usarAmbienteMedicao(f.a);
    expect(registrar('formulario', { tipo: 'contato' })).toBe(true);
    expect(f.enviados).toEqual([['formulario', { tipo: 'contato' }]]);
  });
  it('does nothing when the script is blocked', () => {
    usarAmbienteMedicao(falso(0.5, false).a);
    expect(registrar('formulario', { tipo: 'contato' })).toBe(false);
  });
  it('a visit outside the sample sends nothing (rate 1 keeps every visit below 1)', () => {
    usarAmbienteMedicao(falso(1).a);
    expect(registrar('formulario', { tipo: 'contato' })).toBe(false);
  });
  it('a failing tracker never breaks the page', () => {
    usarAmbienteMedicao({ ...falso().a, umami: () => ({ track: () => { throw new Error('x'); } }) });
    expect(registrar('formulario', { tipo: 'contato' })).toBe(false);
  });
});

describe('registrarSimulacao (debounce, once per distinct result)', () => {
  it('only the last result of a burst counts, and the same result once per visit', () => {
    const f = falso();
    usarAmbienteMedicao(f.a);
    registrarSimulacao({ calculadora: 'pme', categoria: 'mei' });
    registrarSimulacao({ calculadora: 'pme', categoria: 'presumido' });
    f.rodar();
    registrarSimulacao({ calculadora: 'pme', categoria: 'presumido' });
    f.rodar();
    registrarSimulacao({ calculadora: 'pme', categoria: 'mei' });
    f.rodar();
    expect(f.enviados).toEqual([['simulacao', { modo: 'formulario', calculadora: 'pme', categoria: 'presumido' }], ['simulacao', { modo: 'formulario', calculadora: 'pme', categoria: 'mei' }]]);
  });
  it('carries the answering mode', () => {
    const f = falso();
    usarAmbienteMedicao(f.a);
    definirModo('assistente');
    registrarSimulacao({ calculadora: 'empresa', categoria: 'real' });
    f.rodar();
    expect(f.enviados).toEqual([['simulacao', { modo: 'assistente', calculadora: 'empresa', categoria: 'real' }]]);
  });
});

describe('calculadoraDaPagina', () => {
  it.each([['/comparativo/', 'comparativo'], ['/simulador-pme/', 'pme'], ['/simulador-empresa', 'empresa'], ['/contato', undefined]])('%s', (c, e) => {
    expect(calculadoraDaPagina(c)).toBe(e);
  });
});
