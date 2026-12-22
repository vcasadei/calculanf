import { Big } from 'bigdecimal.js';
import initSqlJs from 'sql.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bytesDoBanco, temBanco } from '../../tests/support/dados.ts';
import { createEngine, type Engine } from '../engine/index.ts';
import { dadosExemplo } from './exemplo.fixture.ts';
import { ATIVIDADES, atividadePorId, criarCalculoNovo, montarEntradaMotor, MotorRecusouError, type EntradaNovo } from './novo.ts';
import { anoDaTransicao } from './transicao.ts';

const dados = dadosExemplo();
const ZERO = Big(0);
const semLegado = { icms: ZERO, iss: ZERO, pis: ZERO, cofins: ZERO };
const entrada = (ano: number, atividade = 'servicos-geral', m: Partial<EntradaNovo> = {}): EntradaNovo => ({
  ano: anoDaTransicao(dados, ano), municipio: 3550308, uf: 'SP', atividade: atividadePorId(atividade),
  valor: Big('10000'), componentes: semLegado, ...m,
});

describe('engine input', () => {
  it('writes numbers exactly and passes nominal rates only from 2027', () => {
    const bens = montarEntradaMotor(entrada(2030, 'mercadorias-geral', { componentes: { ...semLegado, icms: Big('1.5') } }));
    expect(bens).toContain('"tpDoc":55');
    expect(bens).toContain('"vICMS":1.5');
    expect(montarEntradaMotor(entrada(2030, 'servicos-geral', { componentes: { ...semLegado, iss: Big('400') } }))).toContain('"baseCalculo":9600');
    const j2026 = JSON.parse(montarEntradaMotor(entrada(2026))) as { itens: Record<string, unknown>[] };
    expect(j2026.itens[0]?.aliquotasNominais).toBeUndefined();
    const texto = montarEntradaMotor(entrada(2033, 'servicos-geral', { valor: Big('1234.56'), aliquotasEditadas: { cbs: Big('9.1') } }));
    expect(texto).toContain('"baseCalculo":1234.56');
    expect(texto).toContain('"aliquotasNominais":{"cbs":9.1,"ibsEstadual":8.85,"ibsMunicipal":8.85}');
    expect(texto).toContain('"dhFatoGerador":"2033-07-01T12:00:00-03:00"');
  });

  it('finds activities by id and rejects unknown ones', () => {
    expect(atividadePorId('saude').cClassTrib).toBe('200029');
    expect(() => atividadePorId('astrologia')).toThrow('desconhecida');
  });
});

describe.skipIf(!temBanco)('new system through the official engine', () => {
  let motor: Engine;
  beforeAll(async () => {
    motor = createEngine({ sqlJs: await initSqlJs(), database: bytesDoBanco() });
  });
  afterAll(() => {
    motor.fechar();
  });

  it('every activity is accepted by the engine in every year from 2026 to 2033', () => {
    const calcular = criarCalculoNovo(motor);
    for (const a of ATIVIDADES) {
      for (let ano = 2026; ano <= 2033; ano++) {
        expect(() => calcular(entrada(ano, a.id)), `${a.id} ${String(ano)}`).not.toThrow();
      }
    }
  });

  it('2026 uses the official test rates; 2033 the given rates, flagged as simulated', () => {
    const calcular = criarCalculoNovo(motor);
    const r2026 = calcular(entrada(2026));
    expect([r2026.cbs.toPlainString(), r2026.ibsUf.toPlainString(), r2026.simulado]).toEqual(['90.00', '10.00', false]);
    const r2033 = calcular(entrada(2033));
    expect([r2033.cbs.toPlainString(), r2033.total.toPlainString(), r2033.simulado]).toEqual(['880.00', '2650.00', true]);
    expect(r2033.memoria.cbs).toContain('8,80%');
  });

  it('legacy taxes inside the amount leave the CBS/IBS base (LC 214/2025, art. 12, § 2º)', () => {
    const r = criarCalculoNovo(motor)(entrada(2030, 'mercadorias-geral', { componentes: { ...semLegado, icms: Big('1440') } }));
    expect(r.base.toPlainString()).toBe('8560.00');
  });

  it('Health service with reduction: the official reduction applies', () => {
    const calcular = criarCalculoNovo(motor);
    const geral = calcular(entrada(2033));
    const saude = calcular(entrada(2033, 'saude'));
    expect(saude.total.compareTo(geral.total)).toBeLessThan(0);
    expect(saude.memoria.cbs).toMatch(/redu/i);
  });

  it('an engine refusal becomes an error with its message', () => {
    expect(() => criarCalculoNovo(motor)(entrada(2026, 'servicos-geral', { municipio: 1 }))).toThrow(MotorRecusouError);
  });
});
