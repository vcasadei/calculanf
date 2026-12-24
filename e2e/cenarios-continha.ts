/**
 * The 24 documented scenarios of Continha filling the forms (change add-assistant-form-filling,
 * design decision 11). One list feeds the end-to-end test (`cenarios-continha.spec.ts`), the
 * screenshots (`CAPTURAR=1`) and the docs page (`scripts/cenarios-doc.ts` →
 * `docs/assistente-cenarios.md`).
 */

/** Where the scenario ends. */
export type Fim =
  /** The "Entendi" receipt, then "Preencher" fills the simulator. */
  | 'recibo'
  /** A link to the item calculator with the product searched. */
  | 'itens'
  /** "Não entendi" and the triage's first question. */
  | 'nao-entendi';

/** One documented scenario. */
export interface Cenario {
  /** Its number, also the screenshot's name (`NN.jpg`). */
  numero: number;
  /** What the visitor types. */
  frase: string;
  /** The page it starts on; a hash fills the form first. */
  pagina: string;
  /** Continha's questions before the receipt, and the button the visitor presses on each. */
  escolhas: readonly (readonly [pergunta: string, botao: string])[];
  /** Where it ends. */
  fim: Fim;
  /** The receipt's heading, after "Entendi: ". */
  simulador?: string;
  /** Why Continha chose this simulator, when the receipt says it. */
  motivo?: string;
  /** The receipt's lines: question, value shown and, for a change, the old value. */
  linhas?: readonly (readonly [rotulo: string, valor: string, antes?: string])[];
  /** Answers the simulator must hold after "Preencher", as in its URL. */
  preenche?: Readonly<Record<string, string>>;
  /** What the simulator shows next, in words, for the docs. */
  mostra: string;
  /** A text the page must show after filling, when the scenario is about it. */
  texto?: string;
}

const PME = 'Simulador PME (pequena empresa e MEI)';
const EMPRESA = 'Simulador de empresas (Lucro Presumido ou Real)';
/** The receipt's reason when the revenue is above the Simples limit. */
const ACIMA_DO_SIMPLES = 'Acima de R$ 4.800.000,00 por ano a empresa não pode ficar no Simples: comparo o Lucro Presumido e o Lucro Real.';
const COMPARATIVO = 'Comparativo (hoje e depois da reforma)';

const TECH = 'PJ de tecnologia (desenvolvimento, consultoria de TI, design)';
const SAUDE = 'Médico, dentista ou outro profissional de saúde';
const PROFISSOES = 'Advogado, contador, engenheiro ou outra profissão regulamentada';
const RECEITA_MES = 'Quanto você fatura por mês?';
const RECEITA_ANO = 'Quanto a empresa fatura por ano?';
const UF = 'Em que estado fica a empresa?';
const MUNICIPIO = 'Em que município?';
const ATIVIDADE = 'O que a empresa vende principalmente?';
const REGIME_PME = 'Como sua empresa paga impostos hoje?';
const LUCRO = 'Qual é o lucro da empresa por ano, antes do IRPJ e da CSLL?';

/** The 24 scenarios of the spec ("Scenarios page"), in its order. */
export const CENARIOS: readonly Cenario[] = [
  {
    numero: 1, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Sou PJ numa consultoria de desenvolvimento de software, gero 20 mil de nota por mês. Qual o melhor pró-labore para pagar menos imposto e levar mais para casa?',
    linhas: [['O que melhor descreve você?', TECH], [RECEITA_MES, 'R$ 20.000,00']],
    preenche: { perfil: 'tech', receita: '20.000,00' },
    mostra: 'O simulador PME abre uma pergunta por vez, na primeira que falta; com tudo respondido, mostra o pró-labore que custa menos.',
  },
  {
    numero: 2, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Sou programador, faturo 15k por mês, moro em Floripa',
    linhas: [['O que melhor descreve você?', TECH], [RECEITA_MES, 'R$ 15.000,00'], [UF, 'Santa Catarina'], [MUNICIPIO, 'Florianópolis']],
    preenche: { perfil: 'tech', receita: '15.000,00', uf: 'SC', municipio: '4205407' },
    mostra: 'O simulador PME com o estado e o município já escolhidos; segue pelas perguntas que faltam.',
  },
  {
    numero: 3, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Sou médica, atendo em consultório em Belo Horizonte e faturo 40 mil por mês pelo Simples',
    linhas: [['O que melhor descreve você?', SAUDE], [RECEITA_MES, 'R$ 40.000,00'], [UF, 'Minas Gerais'], [MUNICIPIO, 'Belo Horizonte'], [REGIME_PME, 'Simples Nacional']],
    preenche: { perfil: 'saude', receita: '40.000,00', uf: 'MG', municipio: '3106200', regimeAtual: 'simples' },
    mostra: 'O simulador PME com o Simples como regime atual; segue pelo pró-labore e pelos gastos.',
  },
  {
    numero: 4, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Sou advogado, o escritório fatura 600 mil por ano',
    linhas: [['O que melhor descreve você?', PROFISSOES], ['Qual é a sua profissão?', 'Advocacia'], [RECEITA_MES, 'R$ 50.000,00'], ['Quanto faturou nos últimos 12 meses?', 'R$ 600.000,00']],
    preenche: { perfil: 'profissoes', profissao: 'advocacia', receita: '50.000,00', rbt12: '600.000,00' },
    mostra: 'O faturamento por mês vem de 600 mil ÷ 12, com a conta no recibo; o simulador PME segue pelas perguntas que faltam.',
  },
  {
    numero: 5, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Sou contador, tiro 8 mil de pró-labore e a empresa fatura 30 mil por mês',
    linhas: [['O que melhor descreve você?', PROFISSOES], ['Qual é a sua profissão?', 'Contabilidade'], [RECEITA_MES, 'R$ 30.000,00'], ['Quanto você tira de pró-labore por mês?', 'R$ 8.000,00']],
    preenche: { perfil: 'profissoes', profissao: 'contabilidade', receita: '30.000,00', prolabore: '8.000,00' },
    mostra: 'O simulador PME com o pró-labore atual; o resultado compara com o pró-labore que custa menos.',
  },
  {
    numero: 6, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Sou MEI, vendo bolos e faturo uns 6 mil por mês',
    linhas: [['O que melhor descreve você?', 'MEI, ou quem quer abrir um'], ['Você vende mercadorias ou presta serviços?', 'Vendo mercadorias'], [RECEITA_MES, 'R$ 6.000,00'], [REGIME_PME, 'MEI']],
    preenche: { perfil: 'mei', atividadeMei: 'mercadorias-geral', receita: '6.000,00', regimeAtual: 'mei' },
    mostra: 'O simulador PME no caminho do MEI, com o faturamento e a atividade.',
  },
  {
    numero: 7, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Quero abrir um MEI de manutenção de computadores, vou faturar 5 mil por mês',
    linhas: [['O que melhor descreve você?', 'MEI, ou quem quer abrir um'], ['Você vende mercadorias ou presta serviços?', 'Presto serviços'], [RECEITA_MES, 'R$ 5.000,00'], [REGIME_PME, 'MEI']],
    preenche: { perfil: 'mei', atividadeMei: 'servicos-geral', receita: '5.000,00', regimeAtual: 'mei' },
    mostra: 'O simulador PME no caminho do MEI, para quem vai abrir a empresa.',
  },
  {
    numero: 8, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Loja de roupas em Curitiba, vendo 80 mil por mês, compro 45 mil de mercadoria e pago 12 mil de salários',
    linhas: [['O que melhor descreve você?', 'Comércio (loja, revenda, e-commerce)'], [RECEITA_MES, 'R$ 80.000,00'], [UF, 'Paraná'], [MUNICIPIO, 'Curitiba'], ['Quanto a empresa paga de salários a empregados por mês?', 'R$ 12.000,00'], ['Quanto desses gastos são compras de empresas que emitem nota (mercadorias, insumos, serviços)?', 'R$ 45.000,00']],
    preenche: { perfil: 'comercio', receita: '80.000,00', uf: 'PR', municipio: '4106902', folha: '12.000,00', compras: '45.000,00' },
    mostra: 'O simulador PME com faturamento, salários e compras; cada valor tem a sua origem no recibo.',
  },
  {
    numero: 9, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Sou designer freelancer, faturo vinte mil por mês e só atendo empresas',
    linhas: [['O que melhor descreve você?', TECH], [RECEITA_MES, 'R$ 20.000,00'], ['Quanto do seu faturamento vem de empresas?', 'Quase tudo de empresas']],
    preenche: { perfil: 'tech', receita: '20.000,00', clientes: 'empresas' },
    mostra: '"Vinte mil" escrito por extenso vira R$ 20.000,00; os clientes empresa já vêm marcados.',
  },
  {
    numero: 10, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Dentista no Lucro Presumido com faturamento de 1,2 milhão por ano',
    linhas: [['O que melhor descreve você?', SAUDE], [RECEITA_MES, 'R$ 100.000,00'], ['Quanto faturou nos últimos 12 meses?', 'R$ 1.200.000,00'], [REGIME_PME, 'Lucro Presumido']],
    preenche: { perfil: 'saude', receita: '100.000,00', rbt12: '1.200.000,00', regimeAtual: 'presumido' },
    mostra: 'O simulador PME, com o Lucro Presumido como regime atual; por mês, 1,2 milhão ÷ 12.',
  },
  {
    numero: 11, pagina: '/', escolhas: [], fim: 'recibo', simulador: EMPRESA,
    frase: 'Vendo 300 mil por mês, é melhor ser Lucro Presumido ou Real?',
    linhas: [[RECEITA_ANO, 'R$ 3.600.000,00']],
    preenche: { receita: '3.600.000,00' },
    mostra: 'O faturamento por ano vem de 300 mil × 12; o simulador de empresas pergunta primeiro o que a empresa vende.',
    texto: ATIVIDADE,
  },
  {
    numero: 12, pagina: '/', escolhas: [], fim: 'recibo', simulador: EMPRESA, motivo: ACIMA_DO_SIMPLES,
    frase: 'Fábrica de móveis, fatura 12 milhões por ano, lucro de 1,5 milhão e compras de 6 milhões',
    linhas: [[ATIVIDADE, 'Venda de mercadorias em geral'], [RECEITA_ANO, 'R$ 12.000.000,00'], [LUCRO, 'R$ 1.500.000,00'], ['Quanto a empresa compra por ano de mercadorias, insumos e serviços com nota?', 'R$ 6.000.000,00']],
    preenche: { atividade: 'mercadorias-geral', receita: '12.000.000,00', lucro: '1.500.000,00', compras: '6.000.000,00' },
    mostra: 'O único período da frase ("por ano") vale para o lucro e as compras.',
  },
  {
    numero: 13, pagina: '/', escolhas: [], fim: 'recibo', simulador: EMPRESA, motivo: ACIMA_DO_SIMPLES,
    frase: 'Empresa de software com faturamento de 8 milhões por ano e margem de 30%',
    linhas: [[ATIVIDADE, 'Serviços em geral'], [RECEITA_ANO, 'R$ 8.000.000,00'], [LUCRO, 'R$ 2.400.000,00']],
    preenche: { atividade: 'servicos-geral', receita: '8.000.000,00', lucro: '2.400.000,00' },
    mostra: 'O lucro vem de 30% de 8 milhões, com a conta no recibo.',
  },
  {
    numero: 14, pagina: '/', escolhas: [], fim: 'recibo', simulador: EMPRESA, motivo: ACIMA_DO_SIMPLES,
    frase: 'Distribuidora em Goiânia no Presumido, faturamento anual de R$ 20.000.000 e folha de 1,8 milhão',
    linhas: [[ATIVIDADE, 'Venda de mercadorias em geral'], [RECEITA_ANO, 'R$ 20.000.000,00'], [UF, 'Goiás'], [MUNICIPIO, 'Goiânia'], ['Como a empresa paga impostos hoje?', 'Lucro Presumido'], ['Quanto a empresa paga de salários a empregados por ano?', 'R$ 1.800.000,00']],
    preenche: { atividade: 'mercadorias-geral', receita: '20.000.000,00', uf: 'GO', municipio: '5208707', regimeAtual: 'presumido', folha: '1.800.000,00' },
    mostra: 'O simulador de empresas com o lugar, o regime atual e a folha.',
  },
  {
    numero: 15, pagina: '/', escolhas: [], fim: 'recibo', simulador: EMPRESA, motivo: ACIMA_DO_SIMPLES,
    frase: 'Temos prejuízo de 500 mil do ano passado e faturamos 6 milhões no ano, vale migrar para o Real?',
    linhas: [[RECEITA_ANO, 'R$ 6.000.000,00'], ['A empresa tem prejuízo de anos anteriores para compensar?', 'R$ 500.000,00']],
    preenche: { receita: '6.000.000,00', prejuizo: '500.000,00' },
    mostra: 'O prejuízo de anos anteriores entra no Lucro Real; o simulador pergunta o que falta.',
  },
  {
    numero: 16, pagina: '/', escolhas: [], fim: 'recibo', simulador: EMPRESA, motivo: ACIMA_DO_SIMPLES,
    frase: 'Construtora em Recife que fatura 90 milhões por ano',
    linhas: [[RECEITA_ANO, 'R$ 90.000.000,00'], [UF, 'Pernambuco'], [MUNICIPIO, 'Recife']],
    preenche: { receita: '90.000.000,00', uf: 'PE', municipio: '2611606' },
    mostra: 'A Continha não barra o valor: com o resto respondido, o próprio simulador avisa "Com esse faturamento, só o Lucro Real é permitido."',
  },
  {
    numero: 17, pagina: '/', escolhas: [], fim: 'recibo', simulador: EMPRESA, motivo: ACIMA_DO_SIMPLES,
    frase: 'Sou PJ de TI e faturo 6 milhões por ano, como pago menos?',
    linhas: [[ATIVIDADE, 'Serviços em geral'], [RECEITA_ANO, 'R$ 6.000.000,00']],
    preenche: { atividade: 'servicos-geral', receita: '6.000.000,00' },
    mostra: 'Acima do limite do Simples (R$ 4,8 milhões por ano) a Continha vai para o simulador de empresas.',
  },
  {
    numero: 18, pagina: '/', escolhas: [], fim: 'recibo', simulador: COMPARATIVO,
    frase: 'Tenho uma loja de materiais de construção no Simples em Salvador, vendo 120 mil por mês. Quanto vou pagar depois da reforma?',
    linhas: [['O que você vende?', 'Venda de mercadorias em geral'], [RECEITA_MES, 'R$ 120.000,00'], [UF, 'Bahia'], [MUNICIPIO, 'Salvador'], [REGIME_PME, 'Simples Nacional']],
    preenche: { atividade: 'mercadorias-geral', valor: '120.000,00', uf: 'BA', municipio: '2927408', regime: 'simples' },
    mostra: '"Depois da reforma" leva ao comparativo, que mostra hoje e 2033.',
  },
  {
    numero: 19, pagina: '/', escolhas: [['O que é “50 mil”?', 'faturamento']], fim: 'recibo', simulador: COMPARATIVO,
    frase: 'Vendo peças de carro, 50 mil por mês, como fica hoje e em 2033?',
    linhas: [['O que você vende?', 'Venda de mercadorias em geral'], [RECEITA_MES, 'R$ 50.000,00']],
    preenche: { atividade: 'mercadorias-geral', valor: '50.000,00' },
    mostra: 'O valor está numa parte da frase sem "vendo" ou "faturo", então a Continha pergunta o que ele é; depois, o comparativo.',
  },
  {
    numero: 20, pagina: '/', escolhas: [], fim: 'itens',
    frase: 'Quanto de imposto tem num notebook de 5 mil reais?',
    preenche: { busca: 'notebook' },
    mostra: 'Um produto vai para a calculadora de itens, que já abre buscando "notebook" nos códigos oficiais.',
  },
  {
    numero: 21, pagina: '/', escolhas: [['A frase dá dois valores diferentes para “Quanto você fatura por mês?”. Qual está certo?', '20 mil (R$ 240.000,00 por ano)']], fim: 'recibo', simulador: PME,
    frase: 'Faturo 20 mil por mês, uns 500 mil por ano',
    linhas: [[RECEITA_MES, 'R$ 20.000,00']],
    preenche: { receita: '20.000,00' },
    mostra: 'Dois valores que não batem (R$ 240.000 ou R$ 500.000 por ano): a Continha pergunta qual está certo antes de preencher.',
    texto: 'O que melhor descreve você?',
  },
  {
    numero: 22, pagina: '/', escolhas: [], fim: 'recibo', simulador: PME,
    frase: 'Crio cavalos de raça e faturo 40 mil por mês',
    linhas: [[RECEITA_MES, 'R$ 40.000,00']],
    preenche: { receita: '40.000,00' },
    mostra: 'A atividade não está na lista de palavras: o faturamento fica, e o simulador pergunta o perfil.',
    texto: 'O que melhor descreve você?',
  },
  {
    numero: 23, pagina: '/', escolhas: [], fim: 'nao-entendi',
    frase: 'Tenho um negócio e quero pagar menos',
    mostra: '"Não entendi", com a primeira pergunta da triagem e o "Avise a gente".',
  },
  {
    numero: 24, pagina: '/simulador-pme/#perfil=tech&receita=10.000%2C00&uf=SP&regimeAtual=simples&prolabore=1.621%2C00&folha=0', escolhas: [['“25 mil” é por mês ou por ano?', 'por mês']], fim: 'recibo', simulador: PME,
    frase: 'Na verdade faturo 25 mil',
    linhas: [[RECEITA_MES, 'R$ 25.000,00', 'R$ 10.000,00']],
    preenche: { perfil: 'tech', receita: '25.000,00', uf: 'SP', regimeAtual: 'simples', prolabore: '1.621,00' },
    mostra: 'No formulário já aberto, o recibo mostra R$ 10.000,00 → R$ 25.000,00 e as outras respostas ficam.',
  },
];
