import { Big } from 'bigdecimal.js';
import { describe, expect, it } from 'vitest';
import { comparar, type EntradaComparacao } from './comparar.ts';
import { centavos } from './dados.ts';
import { dadosExemplo } from './exemplo.fixture.ts';
import { atividadePorId, type CalcularNovo } from './novo.ts';
import { passosDoAno, passosDoSimples, type Passo } from './passos.ts';
import { calcularFatorR } from './simples.ts';

const dados = dadosExemplo();
const ZERO = Big(0);

/** A fake engine: CBS/IBS at the year's rates on the value minus the legacy taxes. */
const novoFalso: CalcularNovo = (e) => {
  const a = e.ano.aliquotas;
  const cbsP = a === null ? Big('0.009') : a.cbs.valor;
  const ibsP = a === null ? Big('0.001') : a.ibsEstadual.valor.add(a.ibsMunicipal.valor);
  const c = e.componentes;
  const base = e.valor.subtract(c.icms).subtract(c.iss).subtract(c.pis).subtract(c.cofins);
  const cbs = centavos(base.multiply(cbsP));
  const ibs = centavos(base.multiply(ibsP));
  return {
    base, cbs, ibsUf: ibs, ibsMun: ZERO, total: cbs.add(ibs), aliquotas: { cbs: cbsP.movePointRight(2), ibsUf: ibsP.movePointRight(2), ibsMun: ZERO },
    memoria: { cbs: 'memória da CBS', ibsUF: 'memória do IBS UF', ibsMun: 'memória do IBS Mun' }, simulado: a !== null,
  };
};

const entrada = (m: Partial<EntradaComparacao> = {}): EntradaComparacao => ({
  regime: 'presumido', uf: 'SP', municipio: 3550308, atividade: atividadePorId('servicos-geral'), valor: Big('10000'),
  compras: ZERO, aliquotaIss: Big('0.05'), aliquotaIcms: null, aliquotaIpi: null, simples: null,
  clientes: 'consumidores', regimeCliente: null, ...m,
});
const textos = (p: Passo[]) => p.map((x) => x.texto);

/** Every step that shows an amount has its legal basis. */
function todosComFonte(p: Passo[]): void {
  for (const x of p) if (x.texto.includes('R$')) expect(x.fonte, x.texto).not.toBeNull();
}

describe('plain-language steps (task 7.2)', () => {
  const r = comparar(dados, novoFalso, entrada());
  const primeiro = r.anos[0];
  const ultimo = r.anos[r.anos.length - 1];
  if (primeiro === undefined || ultimo === undefined) throw new Error('sem anos');

  it('today in Lucro Presumido: each legacy tax with rate, base and amount, then the CBS/IBS test', () => {
    const p = passosDoAno(r.hoje, primeiro.transicao);
    todosComFonte(p);
    expect(textos(p).slice(0, 3)).toEqual([
      'PIS: 0,65% sobre R$ 10.000,00 = R$ 65,00. Fica R$ 65,00.',
      'COFINS: 3% sobre R$ 10.000,00 = R$ 300,00. Fica R$ 300,00.',
      'ISS: 5% sobre R$ 10.000,00 = R$ 500,00. Fica R$ 500,00.',
    ]);
    expect(p[3]?.texto).toBe('CBS: 0,9% sobre R$ 9.135,00 = R$ 82,22, calculado pelo motor oficial da Receita. É um teste: compensado com PIS/Cofins, não soma ao imposto.');
    const cbs = p.find((x) => x.texto.startsWith('CBS:'));
    expect(cbs?.texto).toMatch(/calculado pelo motor oficial da Receita\. É um teste: compensado com PIS\/Cofins, não soma ao imposto\.$/);
    expect(cbs?.detalhe).toBe('memória da CBS');
    expect(p.filter((x) => x.texto.startsWith('IBS'))).toHaveLength(2);
  });

  it('2033: PIS/Cofins and ICMS/ISS are gone, each with the law that ended them; CBS and IBS with the rate source', () => {
    const p = passosDoAno(r.ano2033, ultimo.transicao);
    todosComFonte(p);
    expect(textos(p)).toEqual(expect.arrayContaining([
      'Em 2033, o PIS e a Cofins já não existem: a CBS ficou no lugar deles.',
      'Em 2033, o ICMS e o ISS já não existem: o IBS ficou no lugar deles.',
    ]));
    expect(p.find((x) => x.texto.startsWith('CBS:'))?.fonte).toEqual(ultimo.transicao.aliquotas?.cbs.fonte);
    expect(p.some((x) => x.texto.includes('teste'))).toBe(false);
  });

  it('a year in the middle shows the share of ICMS and ISS still charged', () => {
    const meio = r.anos.find((a) => a.transicao.fatorIcmsIss.signum() > 0 && a.transicao.fatorIcmsIss.compareTo(Big(1)) < 0);
    if (meio === undefined) throw new Error('sem ano intermediário nos dados de exemplo');
    const p = passosDoAno(meio.mesmoPreco, meio.transicao);
    expect(textos(p).some((t) => /o ICMS e o ISS são cobrados a \d+% da alíquota de hoje\.$/.test(t))).toBe(true);
  });

  it('Simples: DAS, Annex IV CPP apart, sub-limit notice, and how the annex was found', () => {
    const simples = (m: Partial<NonNullable<EntradaComparacao['simples']>>) =>
      comparar(dados, novoFalso, entrada({ regime: 'simples', valor: Big('20000'), simples: { anexo: 'III', rbt12: Big('240000'), cbsIbsForaDoDas: false, ...m } }));
    const fatorR = calcularFatorR(dados, '2027-07-01', Big('48000'), Big('240000'));
    const s = simples({ tipoReceita: 'Serviços sujeitos ao fator R', fatorR, proporcional: true });
    const hoje = passosDoAno(s.hoje, (s.anos[0] ?? primeiro).transicao);
    todosComFonte(hoje);
    expect(hoje[0]?.texto).toMatch(/^DAS: faixa \d+ do Anexo III, alíquota efetiva de .* Desse valor, R\$ .* são impostos sobre o consumo\.$/);
    expect(textos(passosDoSimples(s))).toEqual([
      'Anexo III do Simples, pela tabela oficial da Receita para "Serviços sujeitos ao fator R".',
      'Fator R: folha de 12 meses ÷ faturamento de 12 meses = 20%, abaixo de 28%: Anexo V. Com R$ 1.600,00 a mais de folha por mês, seria o Anexo III.',
      'Empresa com menos de 12 meses: o faturamento de 12 meses é a média dos meses de atividade vezes 12.',
    ]);
    todosComFonte(passosDoSimples(s));
    expect(passosDoSimples(s)[0]?.fonte?.artigo).toBe('tabela ATIVIDADE_SIMPLES_NACIONAL');
    expect(textos(passosDoSimples(simples({})))).toEqual(['Anexo III do Simples (suposto: a empresa não informou o tipo de receita).']);
    const acima = simples({ fatorR: calcularFatorR(dados, '2027-07-01', Big('72000'), Big('240000')), rbt12: Big('4000000') });
    expect(textos(passosDoSimples(acima))[1]).toMatch(/a partir de 28%: Anexo III\.$/);
    expect(textos(passosDoAno(acima.hoje, (acima.anos[0] ?? primeiro).transicao)).some((t) => t.includes('(sublimite)'))).toBe(true);
    expect(passosDoSimples(r)).toEqual([]);
  });
});
