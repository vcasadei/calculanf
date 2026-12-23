import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBancoDeTeste, temBanco } from '../../../tests/support/dados.ts';
import type { BancoDados } from '../db.ts';
import { listarAtividadesSimples } from './atividades-simples.ts';

describe.skipIf(!temBanco)('kinds of revenue of the Simples Nacional (official table)', () => {
  let db: BancoDados;
  beforeAll(async () => {
    db = await abrirBancoDeTeste();
  });
  afterAll(() => {
    db.fechar();
  });

  it('Annex chosen from the official table: each kind of revenue gives its annex, fator R where it applies', () => {
    const lista = listarAtividadesSimples(db, '2027-03-01');
    expect(lista.length).toBeGreaterThanOrEqual(10);
    expect(lista[0]).toMatchObject({ anexo: 'I', anexoComFatorR: null });
    expect(lista[0]?.descricao).toMatch(/^Revenda de mercadorias/);
    const fatorR = lista.filter((a) => a.anexoComFatorR !== null);
    expect(fatorR).toEqual([expect.objectContaining({ anexo: 'V', anexoComFatorR: 'III' })]);
    expect(lista.some((a) => a.anexo === 'IV')).toBe(true);
    expect(lista.every((a) => !/não tributáveis/i.test(a.descricao))).toBe(true);
  });

  it('is empty before the table starts', () => {
    expect(listarAtividadesSimples(db, '2026-06-01')).toEqual([]);
  });
});
