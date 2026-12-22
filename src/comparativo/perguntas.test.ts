import initSqlJs from 'sql.js';
import { describe, expect, it } from 'vitest';
import { bytesDoBanco, temBanco } from '../../tests/support/dados.ts';
import { faltando, NAO_SEI, type Respostas } from '../lib/simulador.ts';
import { dadosBrutosExemplo, dadosExemplo } from './exemplo.fixture.ts';
import { validarDados } from './dados.ts';
import { converterRespostas as converter, formatarPontos, icmsPadrao, perguntasComparativo, UFS } from './perguntas.ts';
import type { Pergunta } from '../lib/simulador.ts';

const dados = dadosExemplo();
const perguntas = perguntasComparativo((uf) => (uf === 'SP' ? [{ valor: '3509502', rotulo: 'Campinas' }] : []), dados);
const converterRespostas = (p: readonly Pergunta[], r: Respostas) => converter(p, r, dados);
const base: Respostas = { atividade: 'servicos-geral', valor: '10.000,00', uf: 'SP', regime: 'presumido', iss: '5', clientes: 'consumidores' };

describe('comparison inputs (spec legacy-vs-new-comparison)', () => {
  it('converts plain answers; the municipality defaults to the capital', () => {
    const { entrada, suposicoes } = converterRespostas(perguntas, base);
    expect(entrada).toMatchObject({ regime: 'presumido', uf: 'SP', municipio: 3550308, clientes: 'consumidores', regimeCliente: null, simples: null });
    expect(entrada?.valor.toPlainString()).toBe('10000.00');
    expect(entrada?.aliquotaIss?.toPlainString()).toBe('0.05');
    expect(suposicoes).toEqual([]);
    expect(converterRespostas(perguntas, { ...base, municipio: '3509502' }).entrada?.municipio).toBe(3509502);
  });

  it('asks only what applies: ISS for services outside the Simples, Simples questions only in the Simples', () => {
    expect(faltando(perguntas, { atividade: 'servicos-geral', regime: 'presumido' })).toEqual(['valor', 'uf', 'iss', 'clientes']);
    expect(faltando(perguntas, { atividade: 'servicos-geral', regime: 'simples' })).toEqual(['valor', 'uf', 'rbt12', 'anexo', 'foraDoDas', 'clientes']);
    expect(faltando(perguntas, { atividade: 'mercadorias-geral', regime: 'presumido', clientes: 'misto' })).toEqual(['valor', 'uf', 'compras', 'regimeCliente']);
    expect(faltando(perguntas, { atividade: 'mercadorias-geral', regime: 'presumido', uf: 'RJ' })).toContain('icms');
    expect(perguntas.find((p) => p.id === 'municipio')?.opcoes).toBeTypeOf('function');
  });

  it('Visitor does not know the ISS rate, the regime or the customers\' regime: assumptions are listed', () => {
    const r = converterRespostas(perguntas, { ...base, iss: NAO_SEI, clientes: 'empresas', regimeCliente: NAO_SEI });
    expect(r.entrada?.aliquotaIss).toBeNull();
    expect(r.suposicoes).toEqual(['ISS suposto: 5%, o máximo permitido pela lei.', 'Regime dos clientes suposto: Lucro Presumido, o caso mais comum.']);
    const s = converterRespostas(perguntas, { ...base, regime: NAO_SEI });
    expect(s.entrada).toMatchObject({ regime: 'simples', simples: { anexo: 'III', cbsIbsForaDoDas: false } });
    expect(s.entrada?.simples?.rbt12.toPlainString()).toBe('120000.00');
    expect(s.suposicoes).toHaveLength(3);
  });

  it('Simples answers, and goods with purchases and IPI', () => {
    const s = converterRespostas(perguntas, { ...base, regime: 'simples', rbt12: '240.000,00', anexo: 'V', foraDoDas: 'sim' });
    expect(s.entrada?.simples).toMatchObject({ anexo: 'V', cbsIbsForaDoDas: true });
    const naoSei = converterRespostas(perguntas, { ...base, atividade: 'mercadorias-geral', regime: 'simples', rbt12: NAO_SEI, anexo: NAO_SEI, foraDoDas: NAO_SEI });
    expect(naoSei.entrada?.simples?.anexo).toBe('I');
    expect(naoSei.suposicoes).toHaveLength(3);
    const g = converterRespostas(perguntas, { ...base, atividade: 'mercadorias-geral', compras: '2.000,00', ipi: '10' });
    expect([g.entrada?.compras.toPlainString(), g.entrada?.aliquotaIpi?.toPlainString()]).toEqual(['2000.00', '0.10']);
    expect(converterRespostas(perguntas, { ...base, atividade: 'mercadorias-geral', compras: NAO_SEI }).suposicoes).toEqual(['Compras supostas: nenhuma, então sem créditos.']);
    expect(converterRespostas(perguntas, { ...base, regime: 'real', compras: '0', clientes: 'empresas', regimeCliente: 'real' }).entrada?.regimeCliente).toBe('real');
  });

  it('returns no input while an answer is missing or invalid', () => {
    for (const r of [
      { ...base, valor: 'dez' }, { ...base, uf: 'XX' }, { ...base, atividade: 'x' }, { ...base, regime: '' },
      { ...base, regime: 'simples' }, { ...base, regime: 'simples', rbt12: '1,00' }, { ...base, iss: '' },
      { ...base, atividade: 'mercadorias-geral' }, { ...base, clientes: '' }, { ...base, clientes: 'misto' },
    ]) expect(converterRespostas(perguntas, r).entrada, JSON.stringify(r)).toBeNull();
  });
  it('Every rate is editable: ICMS prefilled from the state, typed when the state has no data, CBS and IBS references', () => {
    expect(icmsPadrao(dados, 'SP')?.pontos.toPlainString()).toBe('18');
    expect(icmsPadrao(dados, 'MT')).toBeNull();
    expect(formatarPontos(icmsPadrao(dados, 'SP')?.pontos as never)).toBe('18');
    const icms = perguntas.find((p) => p.id === 'icms') as Pergunta;
    expect(icms.padrao?.({ uf: 'SP' })?.valor).toBe('18');
    expect(icms.padrao?.({ uf: 'MT' })).toBeNull();
    const bens = { ...base, atividade: 'mercadorias-geral', compras: '0' };
    expect(converterRespostas(perguntas, bens).entrada?.aliquotaIcms).toBeNull();
    expect(converterRespostas(perguntas, { ...bens, icms: '12' }).entrada?.aliquotaIcms?.toPlainString()).toBe('0.12');
    expect(converterRespostas(perguntas, { ...bens, icms: '1x' }).entrada).toBeNull();
    expect(converterRespostas(perguntas, { ...bens, uf: 'MT' }).entrada).toBeNull();
    expect(converterRespostas(perguntas, { ...bens, uf: 'MT', icms: '17' }).entrada?.aliquotaIcms?.toPlainString()).toBe('0.17');
    expect(perguntas.find((p) => p.id === 'cbsRef')?.padrao?.({})?.valor).toBe('8,8');
    expect(perguntas.find((p) => p.id === 'ibsRef')?.padrao?.({})?.valor).toBe('17,7');
    expect(converterRespostas(perguntas, base).entrada?.aliquotasEditadas).toBeUndefined();
    expect(converterRespostas(perguntas, { ...base, cbsRef: 'x' }).entrada).toBeNull();
    const bruto = dadosBrutosExemplo();
    for (const a of bruto.transicao as { ano: number; cbs: { tipo: string } | null; ibsEstadual: { tipo: string } | null; ibsMunicipal: { tipo: string } | null }[]) {
      if (a.ano >= 2029) for (const x of [a.cbs, a.ibsEstadual, a.ibsMunicipal]) if (x !== null) x.tipo = 'referencia';
    }
    const ref = validarDados(bruto);
    const comRef = perguntasComparativo(() => [], ref);
    const ed = converter(comRef, { ...base, cbsRef: '10', ibsRef: '20' }, ref).entrada?.aliquotasEditadas ?? {};
    expect(ed[2033]?.cbs?.stripTrailingZeros().toPlainString()).toBe('10');
    expect(ed[2029]?.cbs?.stripTrailingZeros().toPlainString()).toBe('10');
    expect(ed[2033]?.ibsEstadual?.add(ed[2033].ibsMunicipal as never).stripTrailingZeros().toPlainString()).toBe('20');
    expect(ed[2027]).toBeUndefined();
    expect(converter(comRef, { ...base, ibsRef: '20' }, ref).entrada?.aliquotasEditadas?.[2033]?.cbs).toBeUndefined();
  });
});

describe.skipIf(!temBanco)('capitals exist in the official database', () => {
  it('every UF capital is a municipality of that UF', async () => {
    const db = new (await initSqlJs()).Database(bytesDoBanco());
    const linhas = db.exec('select MUNI_CD, UF_SIGLA from MUNICIPIO m join UF u on u.UF_CD = m.MUNI_UF_CD')[0]?.values ?? [];
    const mapa = new Map(linhas.map((l) => [String(l[0]), String(l[1])]));
    for (const u of UFS) expect(mapa.get(String(u.capital)), u.uf).toBe(u.uf);
    db.close();
  });
});
