/**
 * Evaluates the arithmetic formulas stored in the official tables.
 * Ports: src/main/java/br/gov/serpro/rtc/domain/service/calculotributo/AvaliadorExpressaoAritmetica.java
 *
 * Upstream uses JEXL with an empty sandbox and BigDecimal arithmetic. This port
 * accepts only what the stored formulas use (numbers, variable names, `+ - * /`
 * and parentheses) and never runs code: anything else is rejected.
 */
import { Big, type BigDecimal } from 'bigdecimal.js';
import { dividir } from './arredondamento.ts';

/** Error raised for a formula that cannot be evaluated; names the formula. */
export class ExpressaoInvalidaError extends Error {
  /** The formula text, as stored. */
  readonly expressao: string;

  /**
   * @param expressao - The formula text.
   * @param motivo - What is wrong with it.
   */
  constructor(expressao: string, motivo: string) {
    super(`Erro ao avaliar expressão "${expressao}": ${motivo}`);
    this.name = 'ExpressaoInvalidaError';
    this.expressao = expressao;
  }
}

type No =
  | { tipo: 'numero'; valor: BigDecimal }
  | { tipo: 'variavel'; nome: string }
  | { tipo: 'binario'; operador: '+' | '-' | '*' | '/'; esquerda: No; direita: No };

type Token = { tipo: 'numero' | 'nome'; texto: string } | { tipo: 'simbolo'; texto: '+' | '-' | '*' | '/' | '(' | ')' };

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|([-+*/()]))/y;

function tokenizar(expressao: string): Token[] {
  const tokens: Token[] = [];
  TOKEN.lastIndex = 0;
  let posicao = 0;
  while (posicao < expressao.length) {
    if (expressao.slice(posicao).trim() === '') break;
    TOKEN.lastIndex = posicao;
    const match = TOKEN.exec(expressao);
    if (match === null) throw new ExpressaoInvalidaError(expressao, `caractere não permitido na posição ${String(posicao)}`);
    const [inteiro, numero, nome, simbolo] = match;
    if (numero !== undefined) tokens.push({ tipo: 'numero', texto: numero });
    else if (nome !== undefined) tokens.push({ tipo: 'nome', texto: nome });
    else if (simbolo !== undefined) tokens.push({ tipo: 'simbolo', texto: simbolo as '+' | '-' | '*' | '/' | '(' | ')' });
    posicao += inteiro.length;
  }
  return tokens;
}

/**
 * Converts a numeric literal the way JEXL does before upstream's arithmetic sees it:
 * an integer literal keeps its digits; a decimal literal becomes a Java `Double`, whose
 * `toString()` drops trailing zeros but keeps one decimal place ("1.10" → 1.1, "2.0" → 2.0).
 * Valid for the plain-notation literals the grammar accepts with up to 15 significant digits.
 */
function literal(texto: string): BigDecimal {
  if (!texto.includes('.')) return Big(texto);
  const valor = Big(texto).stripTrailingZeros();
  return valor.scale() < 1 ? valor.setScale(1) : valor;
}

function analisar(expressao: string): No {
  const tokens = tokenizar(expressao);
  let i = 0;
  const atual = (): Token | undefined => tokens[i];
  const falhar = (motivo: string): never => {
    throw new ExpressaoInvalidaError(expressao, motivo);
  };

  const fator = (): No => {
    const token = atual();
    if (token === undefined) return falhar('expressão incompleta');
    i++;
    if (token.tipo === 'numero') return { tipo: 'numero', valor: literal(token.texto) };
    if (token.tipo === 'nome') {
      const seguinte = atual();
      if (seguinte?.texto === '(') falhar(`chamada de função não permitida: ${token.texto}`);
      return { tipo: 'variavel', nome: token.texto };
    }
    if (token.texto === '(') {
      const dentro = soma();
      if (atual()?.texto !== ')') falhar('parêntese não fechado');
      i++;
      return dentro;
    }
    return falhar(`símbolo inesperado: ${token.texto}`);
  };

  const produto = (): No => {
    let no = fator();
    for (let t = atual(); t?.texto === '*' || t?.texto === '/'; t = atual()) {
      i++;
      no = { tipo: 'binario', operador: t.texto, esquerda: no, direita: fator() };
    }
    return no;
  };

  const soma = (): No => {
    let no = produto();
    for (let t = atual(); t?.texto === '+' || t?.texto === '-'; t = atual()) {
      i++;
      no = { tipo: 'binario', operador: t.texto, esquerda: no, direita: produto() };
    }
    return no;
  };

  const raiz = soma();
  const sobra = atual();
  if (sobra !== undefined) falhar(`símbolo inesperado: ${sobra.texto}`);
  return raiz;
}

const cache = new Map<string, No>();

function calcular(no: No, variaveis: ReadonlyMap<string, BigDecimal | null>, expressao: string): BigDecimal {
  switch (no.tipo) {
    case 'numero':
      return no.valor;
    case 'variavel': {
      if (!variaveis.has(no.nome)) throw new ExpressaoInvalidaError(expressao, `variável não informada: ${no.nome}`);
      const valor = variaveis.get(no.nome);
      if (valor === null || valor === undefined) throw new ExpressaoInvalidaError(expressao, `variável sem valor: ${no.nome}`);
      return valor;
    }
    case 'binario': {
      const a = calcular(no.esquerda, variaveis, expressao);
      const b = calcular(no.direita, variaveis, expressao);
      switch (no.operador) {
        case '+':
          return a.add(b);
        case '-':
          return a.subtract(b);
        case '*':
          return a.multiply(b);
        case '/': {
          if (b.signum() === 0) throw new ExpressaoInvalidaError(expressao, 'Division by zero');
          const quociente = dividir(a, b);
          if (quociente === null) throw new ExpressaoInvalidaError(expressao, 'divisão sem operandos');
          return quociente;
        }
      }
    }
  }
}

/**
 * Evaluates a stored formula with exact BigDecimal arithmetic; only division rounds,
 * with the 34-digit division context. A formula that is just a variable name returns
 * that variable, as upstream does.
 * @param expressao - Formula text from the official tables.
 * @param variaveis - Variable values available to the formula.
 * @returns The exact result, not rounded.
 * @throws {ExpressaoInvalidaError} For a syntax outside the grammar, an unknown or empty
 * variable, or a division by zero.
 */
export function avaliarExpressao(expressao: string, variaveis: ReadonlyMap<string, BigDecimal | null>): BigDecimal {
  const texto = expressao.trim();
  if (variaveis.has(texto)) {
    const valor = variaveis.get(texto);
    if (valor === null || valor === undefined) throw new ExpressaoInvalidaError(expressao, `Valor não mapeado corretamente: ${texto}`);
    return valor;
  }
  let arvore = cache.get(expressao);
  if (arvore === undefined) {
    arvore = analisar(expressao);
    cache.set(expressao, arvore);
  }
  return calcular(arvore, variaveis, expressao);
}
