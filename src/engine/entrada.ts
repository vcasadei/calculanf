/**
 * Input model of `POST /regime-geral`: reading the JSON the way Jackson does and the Bean
 * Validation constraints with their default (English) messages.
 * Ports: src/main/java/br/gov/serpro/rtc/api/model/input/OperacaoInput.java,
 * ItemOperacaoInput.java, ImpostoSeletivoInput.java, TributacaoRegularInput.java,
 * AliquotasNominaisInput.java, AliquotasNominaisImpostoSeletivo.java, CompraGovernamentalInput.java,
 * calculadora/enumeration/TipoEnteGovernamental.java, calculadora/enumeration/TipoOperacaoGovernamental.java,
 * src/main/java/br/gov/serpro/rtc/config/serializer/GenericCustomDeserializer.java
 */
import { Big, RoundingMode, type BigDecimal } from 'bigdecimal.js';
import { NumeroJson, type ValorJson } from './json.ts';

/** TipoEnteGovernamental codes. */
export const TIPOS_ENTE_GOVERNAMENTAL = [1, 2, 3, 4, 5, 6] as const;
/** TipoOperacaoGovernamental codes. */
export const TIPOS_OPERACAO_GOVERNAMENTAL = [1, 2, 3, 4, 5] as const;

/** CompraGovernamentalInput */
export interface CompraGovernamentalInput {
  tpEnteGov: number | null;
  tpOperGov: number | null;
}

/** ImpostoSeletivoInput */
export interface ImpostoSeletivoInput {
  cst: string | null;
  cClassTrib: string | null;
  baseCalculo: BigDecimal | null;
  quantidade: BigDecimal | null;
  unidade: string | null;
  impostoInformado: BigDecimal | null;
}

/** TributacaoRegularInput */
export interface TributacaoRegularInput {
  cst: string | null;
  cClassTrib: string | null;
}

/** AliquotasNominaisImpostoSeletivo */
export interface AliquotasNominaisImpostoSeletivo {
  adValorem: BigDecimal | null;
  adRem: BigDecimal | null;
}

/** AliquotasNominaisInput */
export interface AliquotasNominaisInput {
  cbs: BigDecimal | null;
  ibsEstadual: BigDecimal | null;
  ibsMunicipal: BigDecimal | null;
  impostoSeletivo: AliquotasNominaisImpostoSeletivo | null;
}

/** Fields of ComponentesBaseCalculoInput, in declaration order. */
export const CAMPOS_COMPONENTES_BC = [
  'vProd', 'vFrete', 'vSeg', 'vOutro', 'vII', 'vIS', 'vDesc', 'vPIS', 'vCOFINS', 'vICMS',
  'vICMSUFDest', 'vFCP', 'vFCPUFDest', 'vICMSMono', 'vISSQN',
] as const;

/** ComponentesBaseCalculoInput */
export type ComponentesBaseCalculoInput = Record<(typeof CAMPOS_COMPONENTES_BC)[number], BigDecimal | null>;

/** ItemOperacaoInput (mutable: upstream fills defaults on the input object). */
export interface ItemOperacaoInput {
  numero: number | null;
  ncm: string | null;
  nbs: string | null;
  cst: string | null;
  cClassTrib: string | null;
  baseCalculo: BigDecimal | null;
  quantidade: BigDecimal | null;
  unidade: string | null;
  impostoSeletivo: ImpostoSeletivoInput | null;
  tributacaoRegular: TributacaoRegularInput | null;
  gComponentesBC: ComponentesBaseCalculoInput | null;
  aliquotasNominais: AliquotasNominaisInput | null;
}

/** OperacaoInput */
export interface OperacaoInput {
  id: string | null;
  versao: string | null;
  /** Local date of dhFatoGerador (OffsetDateTime.toLocalDate), ISO `YYYY-MM-DD`. */
  dhFatoGerador: string | null;
  /** Local date of the deprecated dataHoraEmissao. */
  dataHoraEmissao: string | null;
  municipio: number | null;
  uf: string | null;
  tpDoc: number | null;
  gCompraGov: CompraGovernamentalInput | null;
  itens: ItemOperacaoInput[] | null;
}

/** Raised when the JSON cannot be bound to the input model (Spring's HttpMessageNotReadableException). */
export class LeituraJsonError extends Error {
  constructor(mensagem: string) {
    super(`JSON parse error: ${mensagem}`);
    this.name = 'LeituraJsonError';
  }
}

/** ImpostoSeletivoInput.getValorImpostoSeletivoInformado */
export function valorImpostoSeletivoInformado(is: ImpostoSeletivoInput): BigDecimal {
  return is.impostoInformado ?? Big(0);
}

/** OperacaoInput.getTpEnteGov */
export function tpEnteGov(op: OperacaoInput): number | null {
  return op.gCompraGov === null ? null : op.gCompraGov.tpEnteGov;
}

// ---------------------------------------------------------------- reading (Jackson)

type Objeto = { [chave: string]: ValorJson };

function ehObjeto(v: ValorJson | undefined): v is Objeto {
  return typeof v === 'object' && v !== null && !(v instanceof NumeroJson) && !Array.isArray(v);
}

function campo(o: Objeto, nome: string): ValorJson | undefined {
  return Object.prototype.hasOwnProperty.call(o, nome) ? o[nome] : undefined;
}

/**
 * Jackson's description of the JSON token a value starts with, as in its
 * "Cannot deserialize value of type X from <token>" messages (Spring shows the original
 * message, without the reference chain).
 */
function tokenJson(v: ValorJson): string {
  if (typeof v === 'boolean') return `Boolean value (token \`JsonToken.VALUE_${v ? 'TRUE' : 'FALSE'}\`)`;
  if (Array.isArray(v)) return 'Array value (token `JsonToken.START_ARRAY`)';
  return 'Object value (token `JsonToken.START_OBJECT`)';
}

function lerTexto(v: ValorJson | undefined): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v === 'string') return v;
  if (v instanceof NumeroJson) return v.texto;
  if (typeof v === 'boolean') return String(v);
  throw new LeituraJsonError(`Cannot deserialize value of type \`java.lang.String\` from ${tokenJson(v)}`);
}

const INTEIRO = /^[+-]?\d+$/;

function lerInteiro(v: ValorJson | undefined, tipo: 'Integer' | 'Long'): number | null {
  if (v === undefined || v === null) return null;
  let textoNumero: string | null = null;
  if (v instanceof NumeroJson) textoNumero = v.texto;
  else if (typeof v === 'string') {
    const t = v.trim();
    if (t === '') return null;
    if (!INTEIRO.test(t)) {
      throw new LeituraJsonError(`Cannot deserialize value of type \`java.lang.${tipo}\` from String "${v}": not a valid \`java.lang.${tipo}\` value`);
    }
    textoNumero = t;
  }
  if (textoNumero === null) {
    throw new LeituraJsonError(`Cannot deserialize value of type \`java.lang.${tipo}\` from ${tokenJson(v)}`);
  }
  const inteiro = Big(textoNumero).setScale(0, RoundingMode.DOWN).toBigInt();
  const limite = tipo === 'Integer' ? 2n ** 31n : 2n ** 63n;
  if (inteiro >= limite || inteiro < -limite) {
    const faixa = tipo === 'Integer' ? '`int` (-2147483648 - 2147483647)' : '`long` (-9223372036854775808 - 9223372036854775807)';
    throw new LeituraJsonError(`Numeric value (${textoNumero}) out of range of ${faixa}`);
  }
  return Number.parseInt(inteiro.toString(), 10);
}

function lerDecimal(v: ValorJson | undefined): BigDecimal | null {
  if (v === undefined || v === null) return null;
  if (v instanceof NumeroJson) return Big(v.texto);
  if (typeof v === 'string') {
    const t = v.trim();
    if (t === '') return null;
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) {
      throw new LeituraJsonError(`Cannot deserialize value of type \`java.math.BigDecimal\` from String "${v}": not a valid representation`);
    }
    return Big(t);
  }
  throw new LeituraJsonError(`Cannot deserialize value of type \`java.math.BigDecimal\` from ${tokenJson(v)}`);
}

function lerEnum(v: ValorJson | undefined, classe: string, valores: readonly number[]): number | null {
  if (v === undefined || v === null) return null;
  const textoValor = v instanceof NumeroJson ? v.texto : typeof v === 'string' ? v : null;
  const encontrado = valores.find((c) => String(c) === textoValor);
  if (encontrado === undefined) {
    throw new LeituraJsonError(
      `Cannot deserialize value of type \`br.gov.serpro.rtc.api.model.input.calculadora.enumeration.${classe}\` from String "${textoValor ?? ''}": not one of the values accepted for Enum class: [${valores.join(', ')}]`,
    );
  }
  return encontrado;
}

const DATA_HORA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}([+-]\d{2}:\d{2}|Z)$/;

function dataValida(ano: number, mes: number, dia: number): boolean {
  if (mes < 1 || mes > 12 || dia < 1) return false;
  const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  const dias = [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1] ?? 0;
  return dia <= dias;
}

function lerDataHora(v: ValorJson | undefined, nome: string): string | null {
  if (v === undefined || v === null) return null;
  const valor = v instanceof NumeroJson ? v.texto : typeof v === 'string' ? v : typeof v === 'boolean' ? String(v) : JSON.stringify(v);
  const falha = () =>
    new LeituraJsonError(
      `Campo '${nome}' [${valor}] inválido. Formato esperado: 'yyyy-MM-dd'T'HH:mm:ssXXX'. Exemplo de valor: '2026-01-05T13:45:00-03:00 ou 2026-05-22T10:57:23Z'`,
    );
  if (!DATA_HORA.test(valor)) throw falha();
  const [ano, mes, dia] = valor.slice(0, 10).split('-').map(Number) as [number, number, number];
  const [h, mi, s] = valor.slice(11, 19).split(':').map(Number) as [number, number, number];
  if (!dataValida(ano, mes, dia) || h > 23 || mi > 59 || s > 59) throw falha();
  const offset = valor.slice(19);
  if (offset !== 'Z' && (Number.parseInt(offset.slice(1, 3), 10) > 18 || Number.parseInt(offset.slice(4, 6), 10) > 59)) throw falha();
  return valor.slice(0, 10);
}

/**
 * Jackson's message for a JSON value that cannot become the object `tipo`
 * (`handleMissingInstantiator`, or the token message for an array).
 */
function semConstrutor(tipo: string, v: ValorJson): LeituraJsonError {
  if (Array.isArray(v)) return new LeituraJsonError(`Cannot deserialize value of type \`${tipo}\` from ${tokenJson(v)}`);
  const de = (argumento: string, origem: string, valor: string) =>
    new LeituraJsonError(
      `Cannot construct instance of \`${tipo}\` (although at least one Creator exists): no ${argumento} constructor/factory method to deserialize from ${origem} value (${valor})`,
    );
  if (typeof v === 'string') return de('String-argument', 'String', `'${v}'`);
  if (typeof v === 'boolean') return de('boolean/Boolean-argument', 'Boolean', String(v));
  const numero = v as NumeroJson;
  if (!INTEIRO.test(numero.texto)) return de('double/Double-argument', 'Number', numero.texto);
  const n = BigInt(numero.texto);
  const argumento = n >= -(2n ** 31n) && n < 2n ** 31n ? 'int/Int-argument' : n >= -(2n ** 63n) && n < 2n ** 63n ? 'long/Long-argument' : 'BigInteger-argument';
  return de(argumento, 'Number', numero.texto);
}

function lerObjeto<T>(v: ValorJson | undefined, ler: (o: Objeto) => T, tipo: string): T | null {
  if (v === undefined || v === null) return null;
  if (!ehObjeto(v)) {
    throw semConstrutor(tipo, v);
  }
  return ler(v);
}

const PACOTE = 'br.gov.serpro.rtc.api.model.input.';

function lerImpostoSeletivo(o: Objeto): ImpostoSeletivoInput {
  return {
    cst: lerTexto(campo(o, 'cst')),
    cClassTrib: lerTexto(campo(o, 'cClassTrib')),
    baseCalculo: lerDecimal(campo(o, 'baseCalculo')),
    quantidade: lerDecimal(campo(o, 'quantidade')),
    unidade: lerTexto(campo(o, 'unidade')),
    impostoInformado: lerDecimal(campo(o, 'impostoInformado')),
  };
}

function lerAliquotasNominais(o: Objeto): AliquotasNominaisInput {
  return {
    cbs: lerDecimal(campo(o, 'cbs')),
    ibsEstadual: lerDecimal(campo(o, 'ibsEstadual')),
    ibsMunicipal: lerDecimal(campo(o, 'ibsMunicipal')),
    impostoSeletivo: lerObjeto(
      campo(o, 'impostoSeletivo'),
      (is) => ({ adValorem: lerDecimal(campo(is, 'adValorem')), adRem: lerDecimal(campo(is, 'adRem')) }),
      PACOTE + 'AliquotasNominaisImpostoSeletivo',
    ),
  };
}

function lerItem(o: Objeto): ItemOperacaoInput {
  return {
    numero: lerInteiro(campo(o, 'numero'), 'Integer'),
    ncm: lerTexto(campo(o, 'ncm')),
    nbs: lerTexto(campo(o, 'nbs')),
    cst: lerTexto(campo(o, 'cst')),
    cClassTrib: lerTexto(campo(o, 'cClassTrib')),
    baseCalculo: lerDecimal(campo(o, 'baseCalculo')),
    quantidade: lerDecimal(campo(o, 'quantidade')),
    unidade: lerTexto(campo(o, 'unidade')),
    impostoSeletivo: lerObjeto(campo(o, 'impostoSeletivo'), lerImpostoSeletivo, PACOTE + 'ImpostoSeletivoInput'),
    tributacaoRegular: lerObjeto(
      campo(o, 'tributacaoRegular'),
      (t) => ({ cst: lerTexto(campo(t, 'cst')), cClassTrib: lerTexto(campo(t, 'cClassTrib')) }),
      PACOTE + 'TributacaoRegularInput',
    ),
    gComponentesBC: lerObjeto(
      campo(o, 'gComponentesBC'),
      (c) => Object.fromEntries(CAMPOS_COMPONENTES_BC.map((n) => [n, lerDecimal(campo(c, n))])) as ComponentesBaseCalculoInput,
      PACOTE + 'basecalculo.ComponentesBaseCalculoInput',
    ),
    aliquotasNominais: lerObjeto(campo(o, 'aliquotasNominais'), lerAliquotasNominais, PACOTE + 'AliquotasNominaisInput'),
  };
}

/**
 * Binds a parsed JSON document to the input model, with Jackson's coercions (numbers to
 * strings, numeric strings to numbers) and its error messages for the cases upstream tests.
 * Unknown properties are ignored, as configured upstream.
 * @param json - The parsed request body.
 * @returns The operation.
 * @throws LeituraJsonError when a value cannot be bound.
 */
export function lerOperacao(json: ValorJson): OperacaoInput {
  if (!ehObjeto(json)) {
    throw semConstrutor(`${PACOTE}OperacaoInput`, json);
  }
  const itens = campo(json, 'itens');
  let listaItens: ItemOperacaoInput[] | null = null;
  if (itens !== undefined && itens !== null) {
    if (!Array.isArray(itens)) {
      throw new LeituraJsonError(`Cannot deserialize value of type \`java.util.ArrayList<${PACOTE}ItemOperacaoInput>\` from ${tokenJson(itens)}`);
    }
    listaItens = itens.map((i) => lerObjeto(i, lerItem, PACOTE + 'ItemOperacaoInput') as ItemOperacaoInput);
  }
  return {
    id: lerTexto(campo(json, 'id')),
    versao: lerTexto(campo(json, 'versao')),
    dhFatoGerador: lerDataHora(campo(json, 'dhFatoGerador'), 'dhFatoGerador'),
    dataHoraEmissao: lerDataHora(campo(json, 'dataHoraEmissao'), 'dataHoraEmissao'),
    municipio: lerInteiro(campo(json, 'municipio'), 'Long'),
    uf: lerTexto(campo(json, 'uf')),
    tpDoc: lerInteiro(campo(json, 'tpDoc'), 'Integer'),
    gCompraGov: lerObjeto(
      campo(json, 'gCompraGov'),
      (g) => ({
        tpEnteGov: lerEnum(campo(g, 'tpEnteGov'), 'TipoEnteGovernamental', TIPOS_ENTE_GOVERNAMENTAL),
        tpOperGov: lerEnum(campo(g, 'tpOperGov'), 'TipoOperacaoGovernamental', TIPOS_OPERACAO_GOVERNAMENTAL),
      }),
      PACOTE + 'CompraGovernamentalInput',
    ),
    itens: listaItens,
  };
}

// ---------------------------------------------------------------- Bean Validation

/** One constraint violation: property path and message. */
export interface Violacao {
  campo: string;
  mensagem: string;
}

function digitosOk(v: BigDecimal, inteiros: number, fracao: number): boolean {
  const n = v.stripTrailingZeros();
  const parteInteira = n.precision() - n.scale();
  const parteFracao = n.scale() < 0 ? 0 : n.scale();
  return inteiros >= parteInteira && fracao >= parteFracao;
}

class Validador {
  readonly violacoes: Violacao[] = [];

  private add(campo: string, mensagem: string): void {
    this.violacoes.push({ campo, mensagem });
  }

  naoNulo(campo: string, v: unknown): void {
    if (v === null) this.add(campo, 'must not be null');
  }

  minimo(campo: string, v: number | null, min: number): void {
    if (v !== null && v < min) this.add(campo, `must be greater than or equal to ${String(min)}`);
  }

  maximo(campo: string, v: number | null, max: number): void {
    if (v !== null && v > max) this.add(campo, `must be less than or equal to ${String(max)}`);
  }

  tamanho(campo: string, v: string | null, min: number, max: number): void {
    if (v !== null && (v.length < min || v.length > max)) this.add(campo, `size must be between ${String(min)} and ${String(max)}`);
  }

  somenteDigitos(campo: string, v: string | null): void {
    if (v !== null && !/^\d+$/.test(v)) this.add(campo, 'Informar somente dígitos');
  }

  positivoOuZero(campo: string, v: BigDecimal | null): void {
    if (v !== null && v.signum() < 0) this.add(campo, 'must be greater than or equal to 0');
  }

  digitos(campo: string, v: BigDecimal | null, inteiros: number, fracao: number): void {
    if (v !== null && !digitosOk(v, inteiros, fracao)) {
      this.add(campo, `numeric value out of bounds (<${String(inteiros)} digits>.<${String(fracao)} digits> expected)`);
    }
  }

  decimalMaximo(campo: string, v: BigDecimal | null, max: string): void {
    if (v !== null && v.compareTo(Big(max)) > 0) this.add(campo, `must be less than or equal to ${max}`);
  }

  decimalMinimo(campo: string, v: BigDecimal | null, min: string): void {
    if (v !== null && v.compareTo(Big(min)) < 0) this.add(campo, `must be greater than or equal to ${min}`);
  }

  cstOuClassificacao(prefixo: string, cst: string | null, cClassTrib: string | null): void {
    this.naoNulo(`${prefixo}cst`, cst);
    this.somenteDigitos(`${prefixo}cst`, cst);
    this.tamanho(`${prefixo}cst`, cst, 3, 3);
    this.naoNulo(`${prefixo}cClassTrib`, cClassTrib);
    this.somenteDigitos(`${prefixo}cClassTrib`, cClassTrib);
    this.tamanho(`${prefixo}cClassTrib`, cClassTrib, 6, 6);
  }

  aliquota(campo: string, v: BigDecimal | null): void {
    this.positivoOuZero(campo, v);
    this.digitos(campo, v, 3, 4);
    this.decimalMaximo(campo, v, '100.00');
  }
}

/**
 * Checks the Bean Validation constraints of the input model (`@Valid` cascades included).
 * Upstream reports violations from a set, in no fixed order; this returns them in field order.
 * @param op - The bound operation.
 * @returns The violations; empty when the input is valid.
 */
export function validarOperacao(op: OperacaoInput): Violacao[] {
  const v = new Validador();
  v.naoNulo('id', op.id);
  v.naoNulo('versao', op.versao);
  v.naoNulo('municipio', op.municipio);
  v.minimo('municipio', op.municipio, 0);
  v.maximo('municipio', op.municipio, 9999999);
  v.tamanho('uf', op.uf, 2, 2);
  v.minimo('tpDoc', op.tpDoc, 1);
  v.maximo('tpDoc', op.tpDoc, 999);
  if (op.gCompraGov !== null) v.naoNulo('gCompraGov.tpEnteGov', op.gCompraGov.tpEnteGov);
  if (op.itens === null || op.itens.length === 0) v.violacoes.push({ campo: 'itens', mensagem: 'must not be empty' });
  (op.itens ?? []).forEach((item, i) => {
    const p = `itens[${String(i)}].`;
    v.naoNulo(`${p}numero`, item.numero);
    v.minimo(`${p}numero`, item.numero, 1);
    v.maximo(`${p}numero`, item.numero, 9999999);
    v.cstOuClassificacao(p, item.cst, item.cClassTrib);
    v.positivoOuZero(`${p}baseCalculo`, item.baseCalculo);
    v.digitos(`${p}baseCalculo`, item.baseCalculo, 13, 2);
    v.digitos(`${p}quantidade`, item.quantidade, 11, 4);
    const is = item.impostoSeletivo;
    if (is !== null) {
      const q = `${p}impostoSeletivo.`;
      v.cstOuClassificacao(q, is.cst, is.cClassTrib);
      v.naoNulo(`${q}baseCalculo`, is.baseCalculo);
      v.positivoOuZero(`${q}baseCalculo`, is.baseCalculo);
      v.digitos(`${q}baseCalculo`, is.baseCalculo, 13, 2);
      v.positivoOuZero(`${q}quantidade`, is.quantidade);
      v.digitos(`${q}quantidade`, is.quantidade, 11, 4);
      v.positivoOuZero(`${q}impostoInformado`, is.impostoInformado);
      v.digitos(`${q}impostoInformado`, is.impostoInformado, 13, 2);
    }
    if (item.gComponentesBC !== null) {
      for (const n of CAMPOS_COMPONENTES_BC) v.positivoOuZero(`${p}gComponentesBC.${n}`, item.gComponentesBC[n]);
    }
    if (item.tributacaoRegular !== null) {
      v.cstOuClassificacao(`${p}tributacaoRegular.`, item.tributacaoRegular.cst, item.tributacaoRegular.cClassTrib);
    }
    const an = item.aliquotasNominais;
    if (an !== null) {
      const q = `${p}aliquotasNominais.`;
      v.aliquota(`${q}cbs`, an.cbs);
      v.aliquota(`${q}ibsEstadual`, an.ibsEstadual);
      v.aliquota(`${q}ibsMunicipal`, an.ibsMunicipal);
      if (an.impostoSeletivo !== null) {
        v.aliquota(`${q}impostoSeletivo.adValorem`, an.impostoSeletivo.adValorem);
        v.decimalMinimo(`${q}impostoSeletivo.adRem`, an.impostoSeletivo.adRem, '0.00');
      }
    }
  });
  return v.violacoes;
}

/** OperacaoInput.getFatoGeradorAplicavel without the exception: the date, or null when absent. */
export function fatoGeradorAplicavel(op: OperacaoInput): string | null {
  return op.dhFatoGerador ?? op.dataHoraEmissao;
}
