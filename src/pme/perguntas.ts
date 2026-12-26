/**
 * The small business simulator's questions in plain Portuguese and the conversion of the answers
 * into the calculation's input (spec `small-business-simulator`, Profiles drive the questions, and
 * `owner-income`, Split explained in the assistant).
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import type { DadosComparativo } from '../comparativo/dados.ts';
import { formatarPontos, icmsPadrao, UFS } from '../comparativo/perguntas.ts';
import type { Regime } from '../comparativo/legado.ts';
import { aliquotasDasReferencias, referenciasPadrao } from '../comparativo/transicao.ts';
import { lerDinheiro, lerPercentual, NAO_SEI, type Opcao, type Pergunta, type Respostas } from '../lib/simulador.ts';
import type { Anexo, EntradaPme, OpcaoId } from './opcoes.ts';
import { atividadeDoPme, perfilPorId, PERFIS, PROFISSOES, RESTAURANTE } from './perfis.ts';

const SIM_NAO: Opcao[] = [{ valor: 'sim', rotulo: 'Sim' }, { valor: 'nao', rotulo: 'Não' }];
const REGIMES_CLIENTE: Opcao[] = [
  { valor: 'simples', rotulo: 'Simples Nacional' },
  { valor: 'presumido', rotulo: 'Lucro Presumido' },
  { valor: 'real', rotulo: 'Lucro Real' },
];
const ATUAL: Opcao[] = [
  { valor: 'nova', rotulo: 'Ainda não tenho empresa' },
  { valor: 'mei', rotulo: 'MEI' },
  { valor: 'simples', rotulo: 'Simples Nacional' },
  { valor: 'presumido', rotulo: 'Lucro Presumido' },
];
const PARTE_EMPRESAS: Record<string, string> = { empresas: '1', metade: '0.5', consumidores: '0' };

/** What the restaurant profile assumes (LC 214/2025, art. 273, § 2º). */
const SUPOSICAO_RESTAURANTE = 'Restaurante: toda a venda foi tratada como comida ou bebida sem álcool preparada na casa, com redução de 40% na CBS e no IBS (LC 214/2025, arts. 273 e 275). Bebidas com álcool e produtos comprados prontos pagam a alíquota normal: se eles pesam no seu caso, o imposto por fora do DAS e no Lucro Presumido é maior. O seu cliente empresa não recupera crédito da refeição (art. 276).';

const tipoDe = (r: Respostas): 'mercadorias' | 'servicos' | undefined => {
  const perfil = perfilPorId(r.perfil ?? '');
  const id = perfil?.atividade ?? r.atividadeMei;
  return atividadeDoPme(id)?.tipo;
};
const temSocio = (r: Respostas): boolean => r.regimeAtual !== 'mei';

/**
 * The simulator's questions.
 * @param municipios - Municipalities of a state (from the official database).
 * @param dados - The comparison data, for the editable rate fields.
 * @returns The questions, in the order the assistant asks them.
 */
export function perguntasPme(municipios: (uf: string) => Opcao[], dados: DadosComparativo): Pergunta[] {
  const ref = referenciasPadrao(dados);
  return [
    {
      id: 'perfil', rotulo: 'O que melhor descreve você?', tipo: 'escolha', opcoes: PERFIS.map((p) => ({ valor: p.id, rotulo: p.rotulo })),
      ajuda: 'O perfil já preenche o anexo do Simples, se o fator R vale para você e as reduções da reforma para a sua profissão. Tudo pode ser mudado depois.',
    },
    {
      id: 'profissao', rotulo: 'Qual é a sua profissão?', tipo: 'escolha', visivel: (r) => r.perfil === 'profissoes',
      opcoes: PROFISSOES.map((p) => ({ valor: p.id, rotulo: p.rotulo })),
      ajuda: 'No Simples, a advocacia fica no Anexo IV, a contabilidade no III e as demais no V, ou no III com o fator R.',
    },
    {
      id: 'atividadeMei', rotulo: 'Você vende mercadorias ou presta serviços?', tipo: 'escolha', visivel: (r) => r.perfil === 'mei',
      opcoes: [{ valor: 'mercadorias-geral', rotulo: 'Vendo mercadorias' }, { valor: 'servicos-geral', rotulo: 'Presto serviços' }],
      ajuda: 'O MEI paga ICMS fixo quando vende mercadorias e ISS fixo quando presta serviços.',
    },
    {
      id: 'meiPossivel', rotulo: 'Sua atividade está na lista do MEI, você não tem sócio e tem no máximo um empregado?', tipo: 'escolha', opcoes: SIM_NAO,
      visivel: (r) => perfilPorId(r.perfil ?? '')?.meiPossivel === true,
      ajuda: 'O MEI só vale para as ocupações da lista oficial, sem sócio e com até um empregado (dois a partir de 2027).',
      naoSei: { ondeEncontrar: 'A lista de ocupações está no Portal do Empreendedor (gov.br/mei), em "Atividades permitidas".', suposicao: 'Suposto: o MEI não vale para você.' },
    },
    {
      id: 'receita', rotulo: 'Quanto você fatura por mês?', tipo: 'dinheiro',
      ajuda: 'O total das notas fiscais de um mês típico. É o que os clientes pagam: o simulador mantém esse preço em todas as opções.',
      naoSei: { ondeEncontrar: 'Some as notas fiscais emitidas no último mês. O extrato bancário da empresa também dá uma ideia.', suposicao: '' },
    },
    {
      id: 'rbt12', rotulo: 'Quanto faturou nos últimos 12 meses?', tipo: 'dinheiro', opcional: true,
      ajuda: 'No Simples, a alíquota depende do faturamento dos últimos 12 meses. Se a empresa é nova ou você não sabe, deixe em branco (ou 0): usamos 12 vezes o faturamento do mês, como a lei manda para quem está começando.',
    },
    { id: 'uf', rotulo: 'Em que estado fica a empresa?', tipo: 'escolha', ajuda: 'O ICMS muda de estado para estado.', opcoes: UFS.map((u) => ({ valor: u.uf, rotulo: u.nome })) },
    {
      id: 'municipio', rotulo: 'Em que município?', tipo: 'escolha', opcional: true, visivel: (r) => (r.uf ?? '') !== '',
      ajuda: 'Se você não escolher, usamos a capital do estado.', opcoes: (r) => municipios(r.uf ?? ''),
    },
    {
      id: 'regimeAtual', rotulo: 'Como sua empresa paga impostos hoje?', tipo: 'escolha', opcoes: ATUAL,
      ajuda: 'Com a sua opção atual, o resultado diz quanto você economiza mudando.',
      naoSei: { ondeEncontrar: 'O contador sabe. Também dá para consultar o CNPJ no Portal do Simples Nacional, em "Consulta Optantes".', suposicao: 'Sem a opção atual, o resultado compara as opções entre si.' },
    },
    {
      id: 'prolabore', rotulo: 'Quanto você tira de pró-labore por mês?', tipo: 'dinheiro', visivel: temSocio,
      ajuda: 'Pró-labore é o salário do dono: paga INSS e imposto de renda. O lucro que sobra depois dos impostos da empresa é outra coisa, distribuído com regras próprias. O simulador procura a divisão mais barata entre os dois.',
      naoSei: { ondeEncontrar: 'Está no holerite do sócio ou no extrato do eSocial. O contador sabe.', suposicao: 'Pró-labore atual suposto: um salário mínimo.' },
    },
    {
      id: 'folha', rotulo: 'Quanto a empresa paga de salários a empregados por mês?', tipo: 'dinheiro', visivel: temSocio,
      ajuda: 'Só os empregados, sem o seu pró-labore. A folha conta no fator R e no INSS da empresa. Se não tem empregados, digite 0.',
      naoSei: { ondeEncontrar: 'Está na folha de pagamento ou no eSocial.', suposicao: 'Folha de empregados suposta: zero.' },
    },
    {
      id: 'custos', rotulo: 'Quanto a empresa gasta por mês com o resto (aluguel, fornecedores, contador)?', tipo: 'dinheiro',
      ajuda: 'Os custos definem o lucro que sobra para você. Sem eles, o lucro fica maior do que é e pode acionar regras de dividendos por engano.',
      naoSei: { ondeEncontrar: 'Some as contas pagas pela empresa num mês típico, sem impostos e salários.', suposicao: 'Custos supostos: zero. O lucro a distribuir pode estar maior do que o real.' },
    },
    {
      id: 'compras', rotulo: 'Quanto desses gastos são compras de empresas que emitem nota (mercadorias, insumos, serviços)?', tipo: 'dinheiro',
      ajuda: 'A partir de 2027, quem paga CBS e IBS por fora do DAS recupera o imposto dessas compras como crédito.',
      naoSei: { ondeEncontrar: 'Some as notas fiscais de compra de um mês típico.', suposicao: 'Compras supostas: zero, então sem créditos.' },
    },
    {
      id: 'iss', rotulo: 'Qual é a alíquota de ISS do seu serviço (%)?', tipo: 'percentual', visivel: (r) => tipoDe(r) === 'servicos' && r.issFixo !== 'sim',
      ajuda: 'O ISS é do município e vai de 2% a 5%. Ele conta no Lucro Presumido; no Simples, está dentro do DAS.',
      naoSei: { ondeEncontrar: 'Está na nota fiscal de serviço que você emite, no campo "alíquota do ISS".', suposicao: 'ISS suposto: 5%, o máximo permitido pela lei.' },
    },
    {
      id: 'issFixo', rotulo: 'A sua sociedade paga ISS fixo por profissional?', tipo: 'escolha', opcoes: SIM_NAO, visivel: (r) => perfilPorId(r.perfil ?? '')?.issFixo === true,
      ajuda: 'Sociedades de médicos, advogados, contadores e outras profissões podem pagar ao município um valor fixo por profissional, em vez de uma porcentagem do faturamento, se o município aceitar.',
      naoSei: { ondeEncontrar: 'A prefeitura ou o contador sabem. Em São Paulo, chama-se "sociedade de profissionais (SUP)".', suposicao: 'Suposto: ISS pela alíquota, sem o regime fixo.' },
    },
    {
      id: 'profissionais', rotulo: 'Quantos profissionais habilitados a sociedade tem?', tipo: 'escolha', visivel: (r) => r.issFixo === 'sim',
      opcoes: Array.from({ length: 10 }, (_, i) => ({ valor: String(i + 1), rotulo: String(i + 1) })),
      ajuda: 'Sócios, empregados ou não, que prestam o serviço em nome da sociedade.',
    },
    {
      id: 'issFixoValor', rotulo: 'Quanto é o ISS fixo por profissional por ano?', tipo: 'dinheiro', visivel: (r) => r.issFixo === 'sim',
      ajuda: 'Cada município define o valor. Em São Paulo, em 2026, é R$ 579,24 por ano para profissões de saúde e R$ 1.448,16 para engenharia e contabilidade.',
    },
    {
      id: 'icms', rotulo: 'Alíquota de ICMS do seu produto (%)', tipo: 'percentual', visivel: (r) => tipoDe(r) === 'mercadorias' && (r.uf ?? '') !== '',
      opcional: (r) => icmsPadrao(dados, r.uf ?? '') !== null,
      padrao: (r) => {
        const p = icmsPadrao(dados, r.uf ?? '');
        return p === null ? null : { valor: formatarPontos(p.pontos), origem: `alíquota geral do estado (${p.norma})` };
      },
      ajuda: 'Já vem preenchida com a alíquota geral do seu estado. Se o seu produto ou o seu tipo de negócio tem outra alíquota, digite a dela.',
    },
    {
      id: 'clientes', rotulo: 'Quanto do seu faturamento vem de empresas?', tipo: 'escolha',
      opcoes: [{ valor: 'empresas', rotulo: 'Quase tudo de empresas' }, { valor: 'metade', rotulo: 'Mais ou menos metade' }, { valor: 'consumidores', rotulo: 'Quase tudo de pessoas físicas' }],
      ajuda: 'Clientes que são empresas recuperam parte do imposto como crédito. Pagar CBS e IBS por fora do DAS dá mais crédito a eles.',
    },
    {
      id: 'regimeCliente', rotulo: 'Como seus clientes empresa costumam pagar impostos?', tipo: 'escolha', opcoes: REGIMES_CLIENTE, visivel: (r) => r.clientes === 'empresas' || r.clientes === 'metade',
      ajuda: 'O crédito que o cliente recupera depende do regime dele.',
      naoSei: { ondeEncontrar: 'Pergunte a um cliente frequente ou ao seu contador.', suposicao: 'Regime dos clientes suposto: Lucro Presumido, o caso mais comum.' },
    },
    {
      id: 'dependentes', rotulo: 'Quantos dependentes você tem no imposto de renda?', tipo: 'escolha', opcional: true, visivel: temSocio,
      opcoes: Array.from({ length: 7 }, (_, i) => ({ valor: String(i), rotulo: String(i) })),
      ajuda: 'Cada dependente reduz o imposto de renda sobre o pró-labore. Se não responder, consideramos nenhum.',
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

/** The calculation input, or what is still missing. */
export interface ConversaoPme {
  entrada: EntradaPme | null;
  /** Assumptions made from "Não sei" and empty answers, for the result. */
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
 * Turns the answers into the simulator's input, applying the "Não sei" assumptions.
 * @param perguntas - The questions (for the assumption texts).
 * @param r - The answers.
 * @param dados - The comparison data (ICMS of the state, reference rates).
 * @returns The input, or null while a required answer is missing or invalid, and the assumptions.
 */
export function converterRespostasPme(perguntas: readonly Pergunta[], r: Respostas, dados: DadosComparativo): ConversaoPme {
  const suposicoes: string[] = [];
  const supor = (id: string): void => {
    const s = perguntas.find((p) => p.id === id)?.naoSei?.suposicao;
    if (s !== undefined && s !== '') suposicoes.push(s);
  };
  const nada = (): ConversaoPme => ({ entrada: null, suposicoes });
  const perfil = perfilPorId(r.perfil ?? '');
  const receita = dinheiro(r.receita);
  const uf = UFS.find((u) => u.uf === r.uf);
  if (perfil === undefined || receita === null || receita.signum() <= 0 || uf === undefined) return nada();

  let anexo: Anexo = perfil.anexo;
  let fatorR = perfil.fatorR;
  if (perfil.id === 'profissoes') {
    const prof = PROFISSOES.find((p) => p.id === r.profissao);
    if (prof === undefined) return nada();
    anexo = prof.anexo;
    fatorR = prof.fatorR;
  }
  const atividade = atividadeDoPme(perfil.atividade ?? r.atividadeMei);
  if (atividade === undefined) return nada();
  if (atividade === RESTAURANTE) suposicoes.push(SUPOSICAO_RESTAURANTE);
  if (perfil.id === 'mei' && atividade.tipo === 'mercadorias') anexo = 'I';

  let podeMei = false;
  if (perfil.meiPossivel) {
    if (r.meiPossivel === 'sim') podeMei = true;
    else if (r.meiPossivel === NAO_SEI) supor('meiPossivel');
    else if (r.meiPossivel !== 'nao') return nada();
  }

  let opcaoAtual: OpcaoId | null = null;
  const mapa: Record<string, OpcaoId | null> = { nova: null, mei: 'mei', simples: 'simples-dentro', presumido: 'presumido' };
  if (r.regimeAtual === NAO_SEI) supor('regimeAtual');
  else if (r.regimeAtual !== undefined && r.regimeAtual in mapa) opcaoAtual = mapa[r.regimeAtual] ?? null;
  else return nada();

  const valorOuSuposto = (id: string, visivel: boolean): BigDecimal | null | undefined => {
    if (!visivel) return Big(0);
    const v = dinheiro(r[id]);
    if (v !== null) return v;
    if (r[id] === NAO_SEI) { supor(id); return Big(0); }
    return undefined;
  };
  const socio = temSocio(r);
  let prolaboreAtual: BigDecimal | null = null;
  if (socio) {
    prolaboreAtual = dinheiro(r.prolabore);
    if (prolaboreAtual === null) {
      if (r.prolabore !== NAO_SEI) return nada();
      supor('prolabore');
    }
  }
  const folha = valorOuSuposto('folha', socio);
  const custos = valorOuSuposto('custos', true);
  const compras = valorOuSuposto('compras', true);
  if (folha == null || custos == null || compras == null) return nada();

  let issFixoMensal: BigDecimal | null = null;
  if (perfil.issFixo && r.issFixo === 'sim') {
    const n = Number.parseInt(r.profissionais ?? '', 10);
    const valor = dinheiro(r.issFixoValor);
    if (Number.isNaN(n) || valor === null) return nada();
    issFixoMensal = valor.multiply(Big(n)).divide(Big(12), 2, RoundingMode.HALF_EVEN);
  } else if (perfil.issFixo && r.issFixo === NAO_SEI) supor('issFixo');
  else if (perfil.issFixo && r.issFixo !== 'nao') return nada();

  let aliquotaIss: BigDecimal | null = null;
  if (atividade.tipo === 'servicos' && issFixoMensal === null) {
    aliquotaIss = fracao(r.iss);
    if (aliquotaIss === null) {
      if (r.iss !== NAO_SEI) return nada();
      supor('iss');
    }
  }
  let aliquotaIcms: BigDecimal | null = null;
  if (atividade.tipo === 'mercadorias') {
    aliquotaIcms = fracao(r.icms);
    if (aliquotaIcms === null && ((r.icms ?? '') !== '' || icmsPadrao(dados, uf.uf) === null)) return nada();
  }

  const parte = PARTE_EMPRESAS[r.clientes ?? ''];
  if (parte === undefined) return nada();
  const clientes = r.clientes === 'consumidores' ? 'consumidores' : r.clientes === 'metade' ? 'misto' : 'empresas';
  let regimeCliente: Regime | null = null;
  if (clientes !== 'consumidores') {
    if (r.regimeCliente === 'simples' || r.regimeCliente === 'presumido' || r.regimeCliente === 'real') regimeCliente = r.regimeCliente;
    else if (r.regimeCliente === NAO_SEI) supor('regimeCliente');
    else return nada();
  }

  const rbt12 = (r.rbt12 ?? '') === '' ? null : dinheiro(r.rbt12);
  if ((r.rbt12 ?? '') !== '' && rbt12 === null) return nada();
  const cbsRef = lerPercentual(r.cbsRef ?? '');
  const ibsRef = lerPercentual(r.ibsRef ?? '');
  if ((cbsRef === null && (r.cbsRef ?? '') !== '') || (ibsRef === null && (r.ibsRef ?? '') !== '')) return nada();
  const editadas = cbsRef === null && ibsRef === null ? undefined : aliquotasDasReferencias(dados, {
    ...(cbsRef === null ? {} : { cbs: Big(cbsRef) }), ...(ibsRef === null ? {} : { ibs: Big(ibsRef) }),
  });
  const dependentes = Number.parseInt(r.dependentes ?? '0', 10);
  const municipio = /^\d{7}$/.test(r.municipio ?? '') ? Number.parseInt(r.municipio as string, 10) : uf.capital;
  return {
    entrada: {
      atividade, profissaoRegulamentada: perfil.profissaoRegulamentada, uf: uf.uf, municipio, receitaMes: receita, rbt12,
      folhaMes: folha, custosMes: custos, comprasMes: compras, anexo, fatorR, aliquotaIss, aliquotaIcms, issFixoMensal,
      clientes, parteEmpresas: Big(parte), regimeCliente, dependentes: Number.isNaN(dependentes) ? 0 : dependentes,
      prolaboreAtual, opcaoAtual, podeMei, ...(editadas === undefined ? {} : { aliquotasEditadas: editadas }),
    },
    suposicoes,
  };
}
