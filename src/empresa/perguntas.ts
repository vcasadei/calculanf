/**
 * The company simulator's questions in plain Portuguese and the conversion of the answers into
 * the calculation's input (spec `company-simulator`, "Inputs in plain language"). Amounts are
 * yearly. Help texts shared with the small business simulator are copied from it word for word.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import type { DadosComparativo } from '../comparativo/dados.ts';
import type { Regime } from '../comparativo/legado.ts';
import { ATIVIDADES, atividadePorId } from '../comparativo/novo.ts';
import { formatarPontos, icmsPadrao, UFS } from '../comparativo/perguntas.ts';
import { aliquotasDasReferencias, referenciasPadrao } from '../comparativo/transicao.ts';
import { lerDinheiro, lerPercentual, NAO_SEI, type Opcao, type Pergunta, type Respostas } from '../lib/simulador.ts';
import type { Anexo } from '../pme/opcoes.ts';
import { ANOS_EMPRESA, type EntradaEmpresa, type RegimeEmpresa, type Venda } from './simular.ts';

const REGIMES_CLIENTE: Opcao[] = [
  { valor: 'simples', rotulo: 'Simples Nacional' },
  { valor: 'presumido', rotulo: 'Lucro Presumido' },
  { valor: 'real', rotulo: 'Lucro Real' },
];
const ANEXOS: Opcao[] = (['I', 'II', 'III', 'IV', 'V'] as const).map((a) => ({ valor: a, rotulo: `Anexo ${a}` }));
const tipoDe = (id: string | undefined): 'mercadorias' | 'servicos' | undefined => ATIVIDADES.find((a) => a.id === id)?.tipo;
const temTipo = (r: Respostas, t: 'mercadorias' | 'servicos'): boolean => tipoDe(r.atividade) === t || ((r.atividade2 ?? '') !== '' && tipoDe(r.atividade2) === t);
const dividiu = (r: Respostas): boolean => r.divisao === 'sim';

/** Year simulated when the visitor does not choose one. */
export const ANO_PADRAO_EMPRESA = 2027;

/**
 * The company simulator's questions.
 * @param municipios - Municipalities of a state (from the official database).
 * @param dados - The comparison data, for the editable rate fields.
 * @returns The questions, in the order the assistant asks them.
 */
export function perguntasEmpresa(municipios: (uf: string) => Opcao[], dados: DadosComparativo): Pergunta[] {
  const ref = referenciasPadrao(dados);
  const atividades = ATIVIDADES.map((a) => ({ valor: a.id, rotulo: a.rotulo }));
  return [
    {
      id: 'atividade', rotulo: 'O que a empresa vende principalmente?', tipo: 'escolha', opcoes: atividades,
      ajuda: 'Escolha o que mais se parece com a sua atividade. Algumas atividades, como saúde e educação, pagam menos imposto na reforma.',
    },
    {
      id: 'atividade2', rotulo: 'A empresa tem uma segunda atividade com outra alíquota?', tipo: 'escolha', opcional: true, opcoes: atividades,
      ajuda: 'Se parte das vendas tem alíquota reduzida ou zero (por exemplo, itens da cesta básica), escolha essa atividade. Se não tem, deixe em branco.',
    },
    {
      id: 'parte2', rotulo: 'Quanto do faturamento vem dessa segunda atividade (%)?', tipo: 'percentual', visivel: (r) => (r.atividade2 ?? '') !== '',
      ajuda: 'A parte do faturamento de um ano que vem da segunda atividade.',
    },
    {
      id: 'receita', rotulo: 'Quanto a empresa fatura por ano?', tipo: 'dinheiro',
      ajuda: 'O total das notas fiscais de um ano. É o que os clientes pagam: o simulador mantém esse preço nos dois regimes.',
      naoSei: { ondeEncontrar: 'Está na contabilidade, na DCTF ou na soma das notas fiscais emitidas nos últimos 12 meses.', suposicao: '' },
    },
    { id: 'uf', rotulo: 'Em que estado fica a empresa?', tipo: 'escolha', ajuda: 'O ICMS muda de estado para estado.', opcoes: UFS.map((u) => ({ valor: u.uf, rotulo: u.nome })) },
    {
      id: 'municipio', rotulo: 'Em que município?', tipo: 'escolha', opcional: true, visivel: (r) => (r.uf ?? '') !== '',
      ajuda: 'Se você não escolher, usamos a capital do estado.', opcoes: (r) => municipios(r.uf ?? ''),
    },
    {
      id: 'regimeAtual', rotulo: 'Como a empresa paga impostos hoje?', tipo: 'escolha',
      opcoes: [{ valor: 'presumido', rotulo: 'Lucro Presumido' }, { valor: 'real', rotulo: 'Lucro Real' }],
      ajuda: 'Com o regime atual, o resultado diz quanto você economiza mudando.',
      naoSei: { ondeEncontrar: 'O contador sabe.', suposicao: 'Sem o regime atual, o resultado compara os dois regimes entre si.' },
    },
    {
      id: 'lucro', rotulo: 'Qual é o lucro da empresa por ano, antes do IRPJ e da CSLL?', tipo: 'dinheiro',
      ajuda: 'O que sobra do faturamento depois de todos os custos, despesas e salários, antes do imposto de renda da empresa. No Lucro Real, o IRPJ e a CSLL são calculados sobre ele.',
      naoSei: { ondeEncontrar: 'Está no balanço ou na DRE (demonstração do resultado) do último ano. O contador sabe.', suposicao: 'Sem o lucro, mostramos a margem de lucro em que os dois regimes custam o mesmo.' },
    },
    {
      id: 'prejuizo', rotulo: 'A empresa tem prejuízo de anos anteriores para compensar?', tipo: 'dinheiro', opcional: true,
      ajuda: 'No Lucro Real, prejuízos de anos anteriores reduzem o lucro tributável, até 30% do lucro do ano. Se não tem ou não sabe, deixe em branco.',
    },
    {
      id: 'prolabore', rotulo: 'Quanto os sócios tiram de pró-labore por ano, somados?', tipo: 'dinheiro',
      ajuda: 'Pró-labore é o salário do dono: paga INSS. O INSS é igual nos dois regimes.',
      naoSei: { ondeEncontrar: 'Está no holerite dos sócios ou no eSocial. O contador sabe.', suposicao: 'Pró-labore suposto: zero. O INSS fica menor do que é, igual nos dois regimes.' },
    },
    {
      id: 'folha', rotulo: 'Quanto a empresa paga de salários a empregados por ano?', tipo: 'dinheiro',
      ajuda: 'Só os empregados, sem o pró-labore. A folha conta no INSS da empresa, igual nos dois regimes.',
      naoSei: { ondeEncontrar: 'Está na folha de pagamento ou no eSocial.', suposicao: 'Folha de empregados suposta: zero. O INSS fica menor do que é, igual nos dois regimes.' },
    },
    {
      id: 'compras', rotulo: 'Quanto a empresa compra por ano de mercadorias, insumos e serviços com nota?', tipo: 'dinheiro',
      ajuda: 'Essas compras geram crédito: hoje de ICMS e, no Lucro Real, de PIS/Cofins; a partir de 2027, de CBS e IBS nos dois regimes.',
      naoSei: { ondeEncontrar: 'Some as notas fiscais de compra dos últimos 12 meses.', suposicao: 'Compras supostas: zero, então sem créditos.' },
    },
    {
      id: 'divisao', rotulo: 'Você sabe quanto dessas compras vem de fornecedores do Simples ou sem crédito?', tipo: 'escolha', visivel: (r) => (r.compras ?? NAO_SEI) !== NAO_SEI,
      opcoes: [{ valor: 'sim', rotulo: 'Sim, sei dividir' }],
      ajuda: 'O crédito depende do fornecedor: do regime normal ou do Simples com CBS e IBS por fora vem o crédito cheio; do Simples com CBS e IBS dentro do DAS, só a parte desses tributos no DAS; e algumas compras não dão crédito.',
      naoSei: { ondeEncontrar: 'O cadastro de fornecedores ou o contador. O regime do fornecedor aparece na consulta do CNPJ dele.', suposicao: 'Suposto: todas as compras de fornecedores do regime normal, que dão o maior crédito. Veja abaixo o resultado se nenhuma desse crédito.' },
    },
    {
      id: 'comprasSimplesDentro', rotulo: 'Quanto por ano vem de fornecedores do Simples com CBS e IBS dentro do DAS?', tipo: 'dinheiro', visivel: dividiu,
      ajuda: 'É o caso mais comum dos fornecedores do Simples. O crédito é só a parte da CBS e do IBS dentro do DAS deles.',
    },
    {
      id: 'anexoFornecedor', rotulo: 'Em que anexo do Simples estão esses fornecedores?', tipo: 'escolha', opcional: true, opcoes: ANEXOS,
      visivel: (r) => dividiu(r) && (r.comprasSimplesDentro ?? '') !== '' && r.comprasSimplesDentro !== '0',
      ajuda: 'O anexo define as alíquotas do Simples. Comércio costuma estar no Anexo I, indústria no II, serviços no III, IV ou V. Se não souber, usamos o I para mercadorias e o III para serviços, na primeira faixa.',
    },
    {
      id: 'comprasSimplesFora', rotulo: 'Quanto por ano vem de fornecedores do Simples com CBS e IBS por fora?', tipo: 'dinheiro', visivel: dividiu,
      ajuda: 'A partir de 2027, fornecedores do Simples podem pagar CBS e IBS por fora. Eles dão o crédito cheio.',
    },
    {
      id: 'comprasSemCredito', rotulo: 'Quanto por ano são compras que não dão crédito?', tipo: 'dinheiro', visivel: dividiu,
      ajuda: 'Por exemplo, compras de pessoas físicas ou de itens isentos.',
    },
    {
      id: 'iss', rotulo: 'Qual é a alíquota de ISS do seu serviço (%)?', tipo: 'percentual', visivel: (r) => temTipo(r, 'servicos'),
      ajuda: 'O ISS é do município e vai de 2% a 5%, conforme o serviço.',
      naoSei: { ondeEncontrar: 'Está na nota fiscal de serviço que você emite, no campo "alíquota do ISS".', suposicao: 'ISS suposto: 5%, o máximo permitido pela lei.' },
    },
    {
      id: 'icms', rotulo: 'Alíquota de ICMS do seu produto (%)', tipo: 'percentual', visivel: (r) => temTipo(r, 'mercadorias') && (r.uf ?? '') !== '',
      opcional: (r) => icmsPadrao(dados, r.uf ?? '') !== null,
      padrao: (r) => {
        const p = icmsPadrao(dados, r.uf ?? '');
        return p === null ? null : { valor: formatarPontos(p.pontos), origem: `alíquota geral do estado (${p.norma})` };
      },
      ajuda: 'Já vem preenchida com a alíquota geral do seu estado. Se o seu produto tem outra alíquota, digite a dela.',
    },
    {
      id: 'clientes', rotulo: 'Quanto do seu faturamento vem de empresas?', tipo: 'escolha',
      opcoes: [{ valor: 'empresas', rotulo: 'Quase tudo de empresas' }, { valor: 'metade', rotulo: 'Mais ou menos metade' }, { valor: 'consumidores', rotulo: 'Quase tudo de pessoas físicas' }],
      ajuda: 'Clientes que são empresas podem recuperar parte do imposto como crédito.',
    },
    {
      id: 'regimeCliente', rotulo: 'Como seus clientes empresa costumam pagar impostos?', tipo: 'escolha', opcoes: REGIMES_CLIENTE, visivel: (r) => r.clientes === 'empresas' || r.clientes === 'metade',
      ajuda: 'O crédito que o cliente recupera depende do regime dele.',
      naoSei: { ondeEncontrar: 'Pergunte a um cliente frequente ou ao seu contador.', suposicao: 'Regime dos clientes suposto: Lucro Presumido, o caso mais comum.' },
    },
    {
      id: 'ano', rotulo: 'Que ano você quer ver primeiro?', tipo: 'escolha', opcional: true, opcoes: ANOS_EMPRESA.map((a) => ({ valor: String(a), rotulo: String(a) })),
      ajuda: 'O resultado mostra todos os anos de 2026 a 2033; este é o destacado. Se não escolher, usamos 2027, o primeiro ano da CBS.',
    },
    {
      id: 'cbsRef', rotulo: 'Alíquota da CBS a partir de 2029 (%)', tipo: 'percentual', opcional: true,
      padrao: () => ({ valor: formatarPontos(ref.cbs), origem: 'a de 2027, fixada pelo Senado, repetida: pode mudar' }),
      ajuda: 'O Senado fixou a CBS de 2027. Para os anos seguintes ainda não há valor, então repetimos o atual. Você pode digitar outro valor para simular.',
    },
    {
      id: 'ibsRef', rotulo: 'Alíquota do IBS em 2033 (%)', tipo: 'percentual', opcional: true,
      padrao: () => ({ valor: formatarPontos(ref.ibs), origem: 'teto de 26,5% da LC 214 menos a CBS: pode mudar' }),
      ajuda: 'Ainda não há valor para o IBS a partir de 2029. Usamos o teto de 26,5% da LC 214 para CBS e IBS somados, menos a CBS.',
    },
  ];
}

/** The calculation input and the chosen year, or what is still missing. */
export interface ConversaoEmpresa {
  entrada: EntradaEmpresa | null;
  ano: number;
  /** "Não sei" on the supplier split: also show the result with no credit at all (design Q1). */
  semDivisao: boolean;
  suposicoes: string[];
}

const dinheiro = (v: string | undefined): BigDecimal | null => {
  const s = v === undefined ? null : lerDinheiro(v);
  return s === null ? null : Big(s);
};

/**
 * Turns the answers into the simulator's input, applying the "Não sei" assumptions.
 * @param perguntas - The questions (for the assumption texts).
 * @param r - The answers.
 * @param dados - The comparison data (ICMS of the state, reference rates).
 * @returns The input, or null while a required answer is missing or invalid, the year and the assumptions.
 */
export function converterRespostasEmpresa(perguntas: readonly Pergunta[], r: Respostas, dados: DadosComparativo): ConversaoEmpresa {
  const suposicoes: string[] = [];
  const supor = (id: string): void => {
    const s = perguntas.find((p) => p.id === id)?.naoSei?.suposicao;
    if (s !== undefined && s !== '') suposicoes.push(s);
  };
  const anoEscolhido = Number.parseInt(r.ano ?? '', 10);
  const ano = ANOS_EMPRESA.includes(anoEscolhido) ? anoEscolhido : ANO_PADRAO_EMPRESA;
  const nada = (): ConversaoEmpresa => ({ entrada: null, ano, semDivisao: false, suposicoes });
  const receita = dinheiro(r.receita);
  const uf = UFS.find((u) => u.uf === r.uf);
  if (!ATIVIDADES.some((a) => a.id === r.atividade) || receita === null || receita.signum() <= 0 || uf === undefined) return nada();
  const principal = atividadePorId(r.atividade as string);

  const vendas: Venda[] = [];
  if ((r.atividade2 ?? '') !== '' && r.atividade2 !== r.atividade) {
    if (!ATIVIDADES.some((a) => a.id === r.atividade2)) return nada();
    const p = lerPercentual(r.parte2 ?? '');
    if (p === null) return nada();
    const parte = Big(p).movePointLeft(2);
    if (parte.signum() <= 0 || parte.compareTo(Big(1)) >= 0) return nada();
    vendas.push({ atividade: principal, parte: Big(1).subtract(parte) }, { atividade: atividadePorId(r.atividade2 as string), parte });
  } else vendas.push({ atividade: principal, parte: Big(1) });

  let regimeAtual: RegimeEmpresa | null = null;
  if (r.regimeAtual === 'presumido' || r.regimeAtual === 'real') regimeAtual = r.regimeAtual;
  else if (r.regimeAtual === NAO_SEI) supor('regimeAtual');
  else return nada();

  let lucroAno: BigDecimal | null = null;
  if (r.lucro === NAO_SEI) supor('lucro');
  else {
    const t = (r.lucro ?? '').trim();
    const negativo = t.startsWith('-');
    const v = dinheiro(negativo ? t.slice(1) : t);
    if (v === null) return nada();
    lucroAno = negativo ? v.negate() : v;
  }
  const prejuizo = (r.prejuizo ?? '') === '' ? Big(0) : dinheiro(r.prejuizo);
  if (prejuizo === null) return nada();

  const valorOuZero = (id: string): BigDecimal | undefined => {
    const v = dinheiro(r[id]);
    if (v !== null) return v;
    if (r[id] === NAO_SEI) { supor(id); return Big(0); }
    return undefined;
  };
  const prolabore = valorOuZero('prolabore');
  const folha = valorOuZero('folha');
  const compras = valorOuZero('compras');
  if (prolabore === undefined || folha === undefined || compras === undefined) return nada();

  let semDivisao = false;
  const zero = Big(0);
  let divididas = { simplesDentro: zero, simplesFora: zero, semCredito: zero };
  if (compras.signum() > 0) {
    if (r.divisao === 'sim') {
      const sd = dinheiro(r.comprasSimplesDentro);
      const sf = dinheiro(r.comprasSimplesFora);
      const sc = dinheiro(r.comprasSemCredito);
      if (sd === null || sf === null || sc === null || sd.add(sf).add(sc).compareTo(compras) > 0) return nada();
      divididas = { simplesDentro: sd, simplesFora: sf, semCredito: sc };
    } else if (r.divisao === NAO_SEI) {
      supor('divisao');
      semDivisao = true;
    } else return nada();
  }
  const regular = compras.subtract(divididas.simplesDentro).subtract(divididas.simplesFora).subtract(divididas.semCredito);
  const anexo = (['I', 'II', 'III', 'IV', 'V'] as const).find((a) => a === r.anexoFornecedor);
  const anexoFornecedorSimples: Anexo = anexo ?? (principal.tipo === 'mercadorias' ? 'I' : 'III');

  let aliquotaIss: BigDecimal | null = null;
  if (vendas.some((v) => v.atividade.tipo === 'servicos')) {
    const s = lerPercentual(r.iss ?? '');
    if (s !== null) aliquotaIss = Big(s).movePointLeft(2);
    else if (r.iss === NAO_SEI) supor('iss');
    else return nada();
  }
  let aliquotaIcms: BigDecimal | null = null;
  if (vendas.some((v) => v.atividade.tipo === 'mercadorias')) {
    const s = lerPercentual(r.icms ?? '');
    if (s !== null) aliquotaIcms = Big(s).movePointLeft(2);
    else if ((r.icms ?? '') !== '' || icmsPadrao(dados, uf.uf) === null) return nada();
  }

  const clientes = r.clientes === 'consumidores' ? 'consumidores' : r.clientes === 'metade' ? 'misto' : r.clientes === 'empresas' ? 'empresas' : null;
  if (clientes === null) return nada();
  let regimeCliente: Regime | null = null;
  if (clientes !== 'consumidores') {
    if (r.regimeCliente === 'simples' || r.regimeCliente === 'presumido' || r.regimeCliente === 'real') regimeCliente = r.regimeCliente;
    else if (r.regimeCliente === NAO_SEI) supor('regimeCliente');
    else return nada();
  }

  const cbsRef = lerPercentual(r.cbsRef ?? '');
  const ibsRef = lerPercentual(r.ibsRef ?? '');
  if ((cbsRef === null && (r.cbsRef ?? '') !== '') || (ibsRef === null && (r.ibsRef ?? '') !== '')) return nada();
  const editadas = cbsRef === null && ibsRef === null ? undefined : aliquotasDasReferencias(dados, {
    ...(cbsRef === null ? {} : { cbs: Big(cbsRef) }), ...(ibsRef === null ? {} : { ibs: Big(ibsRef) }),
  });
  const municipio = /^\d{7}$/.test(r.municipio ?? '') ? Number.parseInt(r.municipio as string, 10) : uf.capital;
  return {
    entrada: {
      vendas, profissaoRegulamentada: vendas.some((v) => v.atividade.id === 'profissoes-intelectuais'), uf: uf.uf, municipio, receitaAno: receita,
      compras: { regular, ...divididas }, anexoFornecedorSimples, folhaAno: folha, prolaboreAno: prolabore, lucroAno, prejuizoAnterior: prejuizo,
      aliquotaIss, aliquotaIcms, clientes, regimeCliente, regimeAtual, ...(editadas === undefined ? {} : { aliquotasEditadas: editadas }),
    },
    ano, semDivisao, suposicoes,
  };
}
