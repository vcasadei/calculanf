import { describe, expect, it } from 'vitest';
import { corpoProblema, ErroCalculadora, Erros, js, problema, problemaDeErro } from './erros.ts';

/** Sample arguments for every factory: strings, numbers and nulls. */
const argumentos = (n: number) => ['A1', 2, null, '2026-06-01'].slice(0, n);

describe('Erros', () => {
  const fabricas = Object.entries(Erros) as [string, (...a: unknown[]) => ErroCalculadora][];

  it.each(fabricas)('%s builds an error whose class has a problem type and the status of its handler', (nome, fabrica) => {
    const erro = nome === 'aliquotaNegativa' ? fabrica('referencia') : fabrica(...argumentos(fabrica.length));
    expect(erro).toBeInstanceOf(ErroCalculadora);
    expect(erro.message.length).toBeGreaterThan(0);
    const p = problemaDeErro(erro);
    expect([400, 404, 422, 500]).toContain(p.status);
    const semTipo = ['FormaAplicacaoNaoTratadaException', 'RuntimeException'];
    if (semTipo.includes(erro.classe)) {
      expect(p).toMatchObject({ status: 500, type: 'http://localhost/errors/erro-de-sistema-nao-previsto', title: 'Erro de sistema não previsto' });
    } else {
      expect(p.type).not.toMatch(/erro-de-sistema-nao-previsto$/);
    }
  });

  it('uses the upstream messages', () => {
    expect(Erros.ufNaoEncontrada('XX').message).toBe('UF de sigla XX não encontrada');
    expect(Erros.municipioNaoEncontrado(null).message).toBe('Município de código null não encontrado');
    expect(Erros.aliquotaNegativa('padrao').message).toBe('Alíquota padrão não pode ter valor negativo');
    expect(Erros.aliquotaNegativa('aplicavel').message).toBe('Alíquota aplicável resultante não pode ter valor negativo');
    expect(Erros.dataFatoGeradorNaoInformada().categoria).toBe('campoInvalido');
  });
});

describe('problem bodies', () => {
  it('serializes with alphabetical keys and the timestamp last', () => {
    const corpo = corpoProblema(problema('UfNaoEncontradaException', 404, 'x'), new Date('2026-01-01T00:00:00.5Z'));
    expect(Object.keys(corpo)).toEqual(['detail', 'instance', 'status', 'title', 'type', 'timestamp']);
    expect(corpo).toMatchObject({ title: 'UF não encontrada', type: 'http://localhost/errors/uf-nao-encontrada', timestamp: '2026-01-01T00:00:00.500Z' });
  });

  it('replaces the title when one is given', () => {
    expect(problema('MethodArgumentNotValidException', 400, 'd', 'Campos inválidos.').title).toBe('Campos inválidos.');
  });

  it('formats values like Java %s', () => {
    expect([js(null), js(undefined), js(12), js('a')]).toEqual(['null', 'null', '12', 'a']);
  });
});
