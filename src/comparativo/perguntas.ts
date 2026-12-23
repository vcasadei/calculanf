/**
 * The comparison's questions in plain Portuguese and the conversion of the answers into the
 * calculation's input (spec `legacy-vs-new-comparison`, requirement Comparison inputs).
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { lerDinheiro, lerPercentual, NAO_SEI, type Opcao, type Pergunta, type Respostas } from '../lib/simulador.ts';
import type { EntradaComparacao } from './comparar.ts';
import { valorEm, type DadosComparativo } from './dados.ts';
import type { Regime } from './legado.ts';
import { ATIVIDADES, atividadePorId } from './novo.ts';
import { aliquotasDasReferencias, PRIMEIRO_ANO, referenciasPadrao } from './transicao.ts';
import type { AtividadeSimples } from '../data/lookups/atividades-simples.ts';
import { anexoDaAtividade } from './simples.ts';

/** States with the IBGE code of their capital, the default municipality. */
export const UFS: readonly { uf: string; nome: string; capital: number }[] = [
  { uf: 'AC', nome: 'Acre', capital: 1200401 }, { uf: 'AL', nome: 'Alagoas', capital: 2704302 },
  { uf: 'AP', nome: 'Amapá', capital: 1600303 }, { uf: 'AM', nome: 'Amazonas', capital: 1302603 },
  { uf: 'BA', nome: 'Bahia', capital: 2927408 }, { uf: 'CE', nome: 'Ceará', capital: 2304400 },
  { uf: 'DF', nome: 'Distrito Federal', capital: 5300108 }, { uf: 'ES', nome: 'Espírito Santo', capital: 3205309 },
  { uf: 'GO', nome: 'Goiás', capital: 5208707 }, { uf: 'MA', nome: 'Maranhão', capital: 2111300 },
  { uf: 'MT', nome: 'Mato Grosso', capital: 5103403 }, { uf: 'MS', nome: 'Mato Grosso do Sul', capital: 5002704 },
  { uf: 'MG', nome: 'Minas Gerais', capital: 3106200 }, { uf: 'PA', nome: 'Pará', capital: 1501402 },
  { uf: 'PB', nome: 'Paraíba', capital: 2507507 }, { uf: 'PR', nome: 'Paraná', capital: 4106902 },
  { uf: 'PE', nome: 'Pernambuco', capital: 2611606 }, { uf: 'PI', nome: 'Piauí', capital: 2211001 },
  { uf: 'RJ', nome: 'Rio de Janeiro', capital: 3304557 }, { uf: 'RN', nome: 'Rio Grande do Norte', capital: 2408102 },
  { uf: 'RS', nome: 'Rio Grande do Sul', capital: 4314902 }, { uf: 'RO', nome: 'Rondônia', capital: 1100205 },
  { uf: 'RR', nome: 'Roraima', capital: 1400100 }, { uf: 'SC', nome: 'Santa Catarina', capital: 4205407 },
  { uf: 'SP', nome: 'São Paulo', capital: 3550308 }, { uf: 'SE', nome: 'Sergipe', capital: 2800308 },
  { uf: 'TO', nome: 'Tocantins', capital: 1721000 },
];

const REGIMES: Opcao[] = [
  { valor: 'simples', rotulo: 'Simples Nacional' },
  { valor: 'presumido', rotulo: 'Lucro Presumido' },
  { valor: 'real', rotulo: 'Lucro Real' },
];
const SIM_NAO: Opcao[] = [{ valor: 'nao', rotulo: 'Não' }, { valor: 'sim', rotulo: 'Sim' }];
const tipoDe = (r: Respostas): string | undefined => ATIVIDADES.find((a) => a.id === r.atividade)?.tipo;

/** "Today" for the default values: the middle of the first transition year. */
const HOJE = `${String(PRIMEIRO_ANO)}-07-01`;

/**
 * A percentage in Brazilian format.
 * @param pontos - Percentage points (20.5).
 * @returns For example "20,5".
 */
export function formatarPontos(pontos: BigDecimal): string {
  return pontos.stripTrailingZeros().toPlainString().replace('.', ',');
}

/**
 * The state's general ICMS rate today, as percentage points.
 * @param dados - The comparison data.
 * @param uf - The state.
 * @returns The rate and its law, or null when the data has no rate for the state.
 */
export function icmsPadrao(dados: DadosComparativo, uf: string): { pontos: BigDecimal; norma: string } | null {
  const v = valorEm(dados.icms[uf] ?? [], HOJE);
  return v === null ? null : { pontos: v.valor.movePointRight(2), norma: v.fonte.norma };
}

/**
 * The comparison's questions.
 * @param municipios - Municipalities of a state (from the official database), for the municipality question.
 * @param dados - The comparison data, for the values shown in the editable rate fields.
 * @param atividadesSimples - Kinds of revenue of the Simples from the official table (empty until the database loads).
 * @returns The questions, in the order the assistant asks them.
 */
export function perguntasComparativo(municipios: (uf: string) => Opcao[], dados: DadosComparativo, atividadesSimples: readonly AtividadeSimples[] = []): Pergunta[] {
  const ref = referenciasPadrao(dados);
  const receitaSimples = (r: Respostas): AtividadeSimples | undefined => atividadesSimples.find((a) => String(a.id) === r.receitaSimples);
  const pedeFolha = (r: Respostas): boolean => {
    const a = receitaSimples(r);
    return r.regime === 'simples' && a !== undefined && (a.anexoComFatorR !== null || a.anexo === 'IV');
  };
  return [
    {
      id: 'atividade', rotulo: 'O que você vende?', tipo: 'escolha',
      ajuda: 'Escolha o que mais se parece com a sua atividade. Algumas atividades, como saúde e educação, pagam menos imposto na reforma.',
      opcoes: ATIVIDADES.map((a) => ({ valor: a.id, rotulo: a.rotulo })),
      naoSei: { ondeEncontrar: 'Se nenhuma opção se encaixa, escolha "Serviços em geral" ou "Venda de mercadorias em geral".', suposicao: '' },
    },
    {
      id: 'valor', rotulo: 'Quanto você fatura por mês?', tipo: 'dinheiro',
      ajuda: 'O total das notas fiscais de um mês típico, antes de qualquer desconto de imposto.',
      naoSei: { ondeEncontrar: 'Some as notas fiscais emitidas no último mês. O extrato bancário da empresa também dá uma ideia.', suposicao: '' },
    },
    { id: 'uf', rotulo: 'Em que estado fica a empresa?', tipo: 'escolha', ajuda: 'O ICMS muda de estado para estado.', opcoes: UFS.map((u) => ({ valor: u.uf, rotulo: u.nome })) },
    {
      id: 'municipio', rotulo: 'Em que município?', tipo: 'escolha', opcional: true,
      ajuda: 'Se você não escolher, usamos a capital do estado. Para o cálculo, o que muda de um município para outro é o ISS, que você informa abaixo.',
      opcoes: (r) => municipios(r.uf ?? ''), visivel: (r) => (r.uf ?? '') !== '',
    },
    {
      id: 'regime', rotulo: 'Como sua empresa paga impostos hoje?', tipo: 'escolha', opcoes: REGIMES,
      ajuda: 'É o regime tributário da empresa. Ele define quais impostos ela paga hoje.',
      naoSei: {
        perguntaFacil: {
          pergunta: 'Qual destas frases descreve melhor a sua empresa?',
          opcoes: [
            { valor: 'simples', rotulo: 'Pago um boleto único todo mês, chamado DAS' },
            { valor: 'presumido', rotulo: 'Pago vários impostos separados, e o contador fala em "lucro presumido"' },
            { valor: 'real', rotulo: 'O contador fala em "lucro real"' },
          ],
        },
        ondeEncontrar: 'O contador sabe. Você também pode consultar o CNPJ no Portal do Simples Nacional, em "Consulta Optantes".',
        suposicao: 'Regime suposto: Simples Nacional, o mais comum entre pequenas empresas.',
      },
    },
    {
      id: 'empresaNova', rotulo: 'A empresa tem menos de 12 meses de atividade?', tipo: 'escolha', opcoes: SIM_NAO, visivel: (r) => r.regime === 'simples',
      ajuda: 'Nos primeiros meses, o Simples usa a média do faturamento dos meses de atividade vezes 12 (LC 123/2006, art. 18, § 2º).',
    },
    {
      id: 'rbt12', rotulo: 'Quanto a empresa faturou nos últimos 12 meses?', tipo: 'dinheiro', visivel: (r) => r.regime === 'simples' && r.empresaNova !== 'sim',
      ajuda: 'No Simples, a alíquota depende do faturamento dos últimos 12 meses.',
      naoSei: { ondeEncontrar: 'Aparece no extrato do PGDAS-D como "RBT12".', suposicao: 'Faturamento de 12 meses suposto: 12 vezes o faturamento mensal informado.' },
    },
    {
      id: 'receitaSimples', rotulo: 'Que tipo de receita a empresa tem no Simples?', tipo: 'escolha', visivel: (r) => r.regime === 'simples',
      ajuda: 'O tipo de receita define o anexo do Simples, pela tabela oficial da Receita. Nos serviços sujeitos ao fator R, o anexo depende da folha de pagamento.',
      opcoes: atividadesSimples.map((a) => ({
        valor: String(a.id),
        rotulo: `${a.descricao} (${a.anexoComFatorR === null ? `Anexo ${a.anexo}` : `Anexo ${a.anexoComFatorR} ou ${a.anexo}, pelo fator R`})`,
      })),
      naoSei: { ondeEncontrar: 'Aparece no extrato do PGDAS-D. O contador também sabe.', suposicao: 'Anexo suposto: Anexo I para mercadorias e Anexo III para serviços.' },
    },
    {
      id: 'folhaSimples', rotulo: 'Quanto a empresa paga por mês de salários e pró-labore, com encargos?', tipo: 'dinheiro', visivel: pedeFolha,
      ajuda: 'No fator R, a folha de 12 meses dividida pelo faturamento decide entre o Anexo III e o V. No Anexo IV, o INSS da empresa (CPP) é pago fora do DAS, sobre a folha.',
      naoSei: { ondeEncontrar: 'Está na folha de pagamento ou no eSocial. O contador também sabe.', suposicao: 'Folha não informada: no fator R usamos o anexo sem ele, e no Anexo IV o INSS da empresa aparece sem valor.' },
    },
    {
      id: 'foraDoDas', rotulo: 'A partir de 2027, a empresa vai pagar CBS e IBS fora do DAS?', tipo: 'escolha', opcoes: SIM_NAO, visivel: (r) => r.regime === 'simples',
      ajuda: 'A reforma permite que empresas do Simples paguem CBS e IBS por fora, como as grandes. Isso dá mais crédito aos clientes que são empresas.',
      naoSei: { ondeEncontrar: 'É uma escolha que ainda vai ser feita. Converse com o contador.', suposicao: 'Suposto: CBS e IBS dentro do DAS.' },
    },
    {
      id: 'iss', rotulo: 'Qual é a alíquota de ISS do seu serviço (%)?', tipo: 'percentual',
      visivel: (r) => tipoDe(r) === 'servicos' && r.regime !== 'simples',
      ajuda: 'O ISS é do município e vai de 2% a 5%, conforme o serviço.',
      naoSei: { ondeEncontrar: 'Está na nota fiscal de serviço que você emite, no campo "alíquota do ISS".', suposicao: 'ISS suposto: 5%, o máximo permitido pela lei.' },
    },
    {
      id: 'compras', rotulo: 'Quanto você compra por mês para revender ou produzir?', tipo: 'dinheiro',
      visivel: (r) => r.regime !== 'simples' && (tipoDe(r) === 'mercadorias' || r.regime === 'real'),
      ajuda: 'Mercadorias para revenda e insumos. Essas compras geram crédito de impostos.',
      naoSei: { ondeEncontrar: 'Some as notas fiscais de compra de um mês típico.', suposicao: 'Compras supostas: nenhuma, então sem créditos.' },
    },
    {
      id: 'icms', rotulo: 'Alíquota de ICMS do seu produto (%)', tipo: 'percentual',
      visivel: (r) => tipoDe(r) === 'mercadorias' && r.regime !== 'simples' && (r.uf ?? '') !== '',
      opcional: (r) => icmsPadrao(dados, r.uf ?? '') !== null,
      padrao: (r) => {
        const p = icmsPadrao(dados, r.uf ?? '');
        return p === null ? null : { valor: formatarPontos(p.pontos), origem: `alíquota geral do estado (${p.norma})` };
      },
      ajuda: 'Já vem preenchida com a alíquota geral do seu estado. Se o seu produto tem outra alíquota, digite a dela.',
    },
    {
      id: 'ipi', rotulo: 'Seu produto paga IPI? Se sim, qual a alíquota (%)?', tipo: 'percentual', opcional: true,
      visivel: (r) => tipoDe(r) === 'mercadorias' && r.regime !== 'simples',
      ajuda: 'O IPI vale para produtos industrializados. Deixe em branco se a empresa só revende.',
    },
    {
      id: 'clientes', rotulo: 'Quem são seus clientes?', tipo: 'escolha',
      ajuda: 'Clientes que são empresas podem recuperar parte do imposto como crédito.',
      opcoes: [{ valor: 'consumidores', rotulo: 'Principalmente pessoas físicas' }, { valor: 'misto', rotulo: 'Pessoas e empresas' }, { valor: 'empresas', rotulo: 'Principalmente empresas' }],
    },
    {
      id: 'regimeCliente', rotulo: 'Como seus clientes empresa costumam pagar impostos?', tipo: 'escolha', opcoes: REGIMES,
      visivel: (r) => r.clientes === 'empresas' || r.clientes === 'misto',
      ajuda: 'Hoje, o crédito que o cliente recupera depende do regime dele.',
      naoSei: { ondeEncontrar: 'Pergunte a um cliente frequente ou ao seu contador.', suposicao: 'Regime dos clientes suposto: Lucro Presumido, o caso mais comum.' },
    },
    {
      id: 'cbsRef', rotulo: 'Alíquota da CBS a partir de 2029 (%)', tipo: 'percentual', opcional: true,
      padrao: () => ({ valor: formatarPontos(ref.cbs), origem: 'a de 2027, fixada pelo Senado, repetida: pode mudar' }),
      ajuda: 'O Senado fixou a CBS de 2027. Para os anos seguintes ainda não há valor, então repetimos o atual. Você pode digitar outro valor para simular.',
    },
    {
      id: 'ibsRef', rotulo: 'Alíquota do IBS em 2033 (%)', tipo: 'percentual', opcional: true,
      padrao: () => ({ valor: formatarPontos(ref.ibs), origem: 'teto de 26,5% da LC 214 menos a CBS: pode mudar' }),
      ajuda: 'Ainda não há valor para o IBS a partir de 2029. Usamos o teto de 26,5% da LC 214 para CBS e IBS somados, menos a CBS. De 2029 a 2032, o IBS cresce na mesma proporção em que o ICMS e o ISS caem.',
    },
  ];
}

/** The calculation input, or what is still missing. */
export interface Conversao {
  entrada: EntradaComparacao | null;
  /** Assumptions made from "Não sei" answers, for the result. */
  suposicoes: string[];
}

const dinheiro = (v: string | undefined): BigDecimal | null => {
  const s = v === undefined ? null : lerDinheiro(v);
  return s === null ? null : Big(s);
};
const fracao = (v: string | undefined): BigDecimal | null => {
  const s = v === undefined ? null : lerPercentual(v);
  return s === null ? null : Big(s).movePointLeft(2);
};

/**
 * Turns the answers into the comparison input, applying the "Não sei" assumptions.
 * @param perguntas - The questions (for the assumption texts).
 * @param r - The answers.
 * @param dados - The comparison data (ICMS of the state, reference rates).
 * @param atividadesSimples - Kinds of revenue of the Simples from the official table.
 * @returns The input, or null while a required answer is missing or invalid, and the assumptions.
 */
export function converterRespostas(perguntas: readonly Pergunta[], r: Respostas, dados: DadosComparativo, atividadesSimples: readonly AtividadeSimples[] = []): Conversao {
  const suposicoes: string[] = [];
  const supor = (id: string): void => {
    const s = perguntas.find((p) => p.id === id)?.naoSei?.suposicao;
    if (s !== undefined && s !== '') suposicoes.push(s);
  };
  const atividadeId = r.atividade ?? '';
  const valor = dinheiro(r.valor);
  const uf = UFS.find((u) => u.uf === r.uf);
  if (!ATIVIDADES.some((a) => a.id === atividadeId) || valor === null || uf === undefined) return { entrada: null, suposicoes };
  const atividade = atividadePorId(atividadeId);

  let regime: Regime;
  if (r.regime === 'simples' || r.regime === 'presumido' || r.regime === 'real') regime = r.regime;
  else if (r.regime === NAO_SEI) { regime = 'simples'; supor('regime'); }
  else return { entrada: null, suposicoes };

  let simples: EntradaComparacao['simples'] = null;
  if (regime === 'simples') {
    const proporcional = r.empresaNova === 'sim';
    let rbt12 = proporcional ? valor.multiply(Big(12)) : dinheiro(r.rbt12);
    if (rbt12 === null) {
      if (r.rbt12 !== NAO_SEI && r.regime !== NAO_SEI) return { entrada: null, suposicoes };
      rbt12 = valor.multiply(Big(12));
      supor('rbt12');
    }
    const tipoReceita = atividadesSimples.find((a) => String(a.id) === r.receitaSimples);
    let anexo: 'I' | 'II' | 'III' | 'IV' | 'V';
    let folhaMes: BigDecimal | null = null;
    let escolha: ReturnType<typeof anexoDaAtividade> | null = null;
    if (tipoReceita === undefined) {
      if (r.receitaSimples !== NAO_SEI && r.regime !== NAO_SEI) return { entrada: null, suposicoes };
      anexo = atividade.tipo === 'mercadorias' ? 'I' : 'III';
      supor('receitaSimples');
    } else {
      if (tipoReceita.anexoComFatorR !== null || tipoReceita.anexo === 'IV') {
        folhaMes = dinheiro(r.folhaSimples);
        if (folhaMes === null) {
          if (r.folhaSimples !== NAO_SEI) return { entrada: null, suposicoes };
          supor('folhaSimples');
        }
      }
      escolha = anexoDaAtividade(dados, `${String(PRIMEIRO_ANO + 1)}-07-01`, tipoReceita, folhaMes?.multiply(Big(12)) ?? null, rbt12);
      anexo = escolha.anexo;
    }
    if (r.foraDoDas === NAO_SEI) supor('foraDoDas');
    simples = { anexo, rbt12, cbsIbsForaDoDas: r.foraDoDas === 'sim', proporcional, folhaMes, tipoReceita: tipoReceita?.descricao, fatorR: escolha?.fatorR ?? null };
  }

  let aliquotaIss: BigDecimal | null = null;
  if (atividade.tipo === 'servicos' && regime !== 'simples') {
    aliquotaIss = fracao(r.iss);
    if (aliquotaIss === null) {
      if (r.iss !== NAO_SEI) return { entrada: null, suposicoes };
      supor('iss');
    }
  }
  let aliquotaIcms: BigDecimal | null = null;
  if (atividade.tipo === 'mercadorias' && regime !== 'simples') {
    aliquotaIcms = fracao(r.icms);
    if (aliquotaIcms === null && ((r.icms ?? '') !== '' || icmsPadrao(dados, uf.uf) === null)) return { entrada: null, suposicoes };
  }
  const cbsRef = lerPercentual(r.cbsRef ?? '');
  const ibsRef = lerPercentual(r.ibsRef ?? '');
  if ((cbsRef === null && (r.cbsRef ?? '') !== '') || (ibsRef === null && (r.ibsRef ?? '') !== '')) return { entrada: null, suposicoes };
  const editadas = cbsRef === null && ibsRef === null ? undefined : aliquotasDasReferencias(dados, {
    ...(cbsRef === null ? {} : { cbs: Big(cbsRef) }), ...(ibsRef === null ? {} : { ibs: Big(ibsRef) }),
  });
  let compras = Big(0);
  if (regime !== 'simples' && (atividade.tipo === 'mercadorias' || regime === 'real')) {
    const c = dinheiro(r.compras);
    if (c === null) {
      if (r.compras !== NAO_SEI) return { entrada: null, suposicoes };
      supor('compras');
    } else compras = c;
  }
  const clientes = r.clientes;
  if (clientes !== 'consumidores' && clientes !== 'misto' && clientes !== 'empresas') return { entrada: null, suposicoes };
  let regimeCliente: Regime | null = null;
  if (clientes !== 'consumidores') {
    if (r.regimeCliente === 'simples' || r.regimeCliente === 'presumido' || r.regimeCliente === 'real') regimeCliente = r.regimeCliente;
    else if (r.regimeCliente === NAO_SEI) supor('regimeCliente');
    else return { entrada: null, suposicoes };
  }
  const municipio = /^\d{7}$/.test(r.municipio ?? '') ? Number.parseInt(r.municipio as string, 10) : uf.capital;
  return {
    entrada: {
      regime, uf: uf.uf, municipio, atividade, valor, compras, aliquotaIss, aliquotaIcms,
      aliquotaIpi: atividade.tipo === 'mercadorias' ? fracao(r.ipi) : null, simples, clientes, regimeCliente,
      ...(editadas === undefined ? {} : { aliquotasEditadas: editadas }),
    },
    suposicoes,
  };
}
