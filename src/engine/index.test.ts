import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { compareWithReference } from '../../scripts/lib/parity.ts';
import type { Reference } from '../../scripts/lib/references.ts';
import { bytesDoBanco, PASTA_REFERENCIAS, temBanco, temReferencias } from '../../tests/support/dados.ts';
import { avisoDadosSimulados, createEngine, VERSAO_APLICACAO_OFICIAL, type Engine } from './index.ts';
import type { OperacaoInput } from './entrada.ts';

const referencia = (caminho: string): Reference =>
  JSON.parse(readFileSync(join(PASTA_REFERENCIAS, 'regime-geral', 'receita', caminho), 'utf8')) as Reference;

describe('avisoDadosSimulados', () => {
  const op = (itens: { cst: string; impostoSeletivo: unknown }[]) => ({ itens }) as unknown as OperacaoInput;
  it('picks the warning header value by date, CST and Imposto Seletivo', () => {
    expect(avisoDadosSimulados(op([{ cst: '000', impostoSeletivo: null }]), '2026-06-01')).toBeNull();
    expect(avisoDadosSimulados(op([{ cst: '010', impostoSeletivo: null }]), '2026-06-01')).toBe(5);
    expect(avisoDadosSimulados(op([{ cst: '000', impostoSeletivo: null }]), '2027-01-01')).toBe(6);
    expect(avisoDadosSimulados(op([{ cst: '000', impostoSeletivo: null }]), '2025-06-01')).toBeNull();
    expect(avisoDadosSimulados({ itens: null } as unknown as OperacaoInput, '2026-12-31')).toBeNull();
  });
});

describe.skipIf(!temBanco || !temReferencias)('createEngine', () => {
  let sqlJs: SqlJsStatic;
  let engine: Engine;
  const relogio = () => new Date('2026-12-18T12:00:00.000Z');
  const versao = { upstreamCommit: '0d4b073da96db8d015e50736d1552bbc7623224e', buildDate: '2026-12-18T14:41:30.914Z' };

  beforeAll(async () => {
    sqlJs = await initSqlJs();
    engine = createEngine({ sqlJs, database: bytesDoBanco(), agora: relogio, versao });
  });
  afterAll(() => {
    engine.fechar();
  });

  const confere = (caminho: string, entrada?: unknown) => {
    const ref = referencia(caminho);
    const resposta = engine.calcularRegimeGeral(entrada ?? ref.input);
    expect(compareWithReference(ref, resposta).difference).toBeUndefined();
    return resposta;
  };

  it('Single-item operation: same answer as the official API', () => {
    const resposta = confere('calculoscorretos/Teste_000001_1.json');
    expect(resposta.status).toBe(200);
    expect(resposta.headers).toEqual({ 'x-calc-app-version': VERSAO_APLICACAO_OFICIAL, 'x-calc-db-version': engine.versaoDados });
  });

  it('Multi-item operation: same items, totals and order as the official API', () => {
    const resposta = confere('calculoscorretos/varios_itens/Teste_Varios_Itens.json');
    expect((resposta.body['objetos'] as unknown[]).length).toBeGreaterThan(1);
    expect(resposta.body).toHaveProperty('total');
  });

  it('accepts an already parsed object as input', () => {
    const ref = referencia('calculoscorretos/Teste_000001_1.json');
    confere('calculoscorretos/Teste_000001_1.json', JSON.parse(ref.input ?? '') as unknown);
  });

  it('Unknown cClassTrib: the official 404 body, with no partial result and no exception', () => {
    const resposta = confere('validacoes/Teste_validacao_7_ClassificacaoTributariaNaoEncontradaException.json');
    expect(resposta).toMatchObject({ status: 404, headers: {} });
    expect(resposta.body).not.toHaveProperty('objetos');
    expect(resposta.body['timestamp']).toBe('2026-12-18T12:00:00Z');
  });

  describe('Malformed input', () => {
    it.each([
      ['broken JSON', '{"id": '],
      ['an empty body', ''],
      ['a blank body', '   '],
      ['undefined', undefined],
      ['a number where an object is expected', '{"id":"1","versao":"1","municipio":"abc","itens":[]}'],
    ])('answers 400 for %s without throwing', (_nome, entrada) => {
      const resposta = engine.calcularRegimeGeral(entrada);
      expect(resposta.status).toBe(400);
      expect(resposta.body).toMatchObject({ status: 400, instance: '/api/calculadora/regime-geral' });
      expect(resposta.body).not.toHaveProperty('objetos');
      expect(resposta.headers).toEqual({});
    });

    it('reports every invalid field as the official validation does', () => {
      const resposta = engine.calcularRegimeGeral('{"itens":[]}');
      expect(resposta.status).toBe(400);
      expect(resposta.body['title']).toBe('Campos inválidos.');
      expect(resposta.body['detail']).toMatch(/^Um ou mais campos são inválidos - (\[[^\]]+\] )+$/);
    });
  });

  it('Offline calculation: no network request', () => {
    const espiao = vi.fn();
    vi.stubGlobal('fetch', espiao);
    try {
      confere('calculoscorretos/varios_itens/Teste_Varios_Itens.json');
      confere('validacoes/Teste_validacao_7_ClassificacaoTributariaNaoEncontradaException.json');
      expect(espiao).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('Version shown with the result: commit, database version and build date, with the body unchanged', () => {
    const resposta = confere('calculoscorretos/Teste_000001_1.json');
    expect(resposta.dataVersion).toEqual({ upstreamCommit: versao.upstreamCommit, versaoBaseDado: engine.versaoDados, buildDate: versao.buildDate });
    expect(engine.versaoDados).toMatch(/^V\d{4}$/);
    expect(JSON.stringify(resposta.body)).not.toContain(versao.upstreamCommit);
    expect(engine.calcularRegimeGeral('').dataVersion).toEqual(resposta.dataVersion);
  });

  it('works without a version record and with another application version', () => {
    const outro = createEngine({ sqlJs, database: bytesDoBanco(), versaoAplicacao: '9.9.9' });
    const resposta = outro.calcularRegimeGeral(referencia('calculoscorretos/Teste_000001_1.json').input);
    expect(resposta.headers['x-calc-app-version']).toBe('9.9.9');
    expect(resposta.dataVersion).toEqual({ upstreamCommit: null, versaoBaseDado: outro.versaoDados, buildDate: null });
    outro.fechar();
  });

  it('answers an unexpected internal failure with a 500 body instead of throwing', () => {
    const quebrado = createEngine({ sqlJs, database: bytesDoBanco(), agora: relogio });
    quebrado.fechar();
    const resposta = quebrado.calcularRegimeGeral(referencia('calculoscorretos/Teste_000001_1.json').input);
    expect(resposta.status).toBe(500);
    expect(resposta.body).toMatchObject({ status: 500, type: expect.stringMatching(/erro-de-sistema-nao-previsto$/) as unknown });
  });
});

describe('instanteJava', () => {
  it('formats like Java Instant.toString', async () => {
    const { instanteJava } = await import('./erros.ts');
    expect(instanteJava(new Date('2026-12-18T12:00:00.000Z'))).toBe('2026-12-18T12:00:00Z');
    expect(instanteJava(new Date('2026-12-18T12:00:00.120Z'))).toBe('2026-12-18T12:00:00.120Z');
  });
});
