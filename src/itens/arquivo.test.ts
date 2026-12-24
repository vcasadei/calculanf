import { describe, expect, it } from 'vitest';
import { definirCampo, duplicarItem, novaOperacao, paraTexto, valorDigitado, type ObjetoJson } from './estado.ts';
import {
  exportarRequisicao,
  exportarResposta,
  fragmentoDoLink,
  importarRequisicao,
  lerFragmento,
  nomeArquivo,
  TAMANHO_MAXIMO_ARQUIVO,
  TAMANHO_MAXIMO_LINK,
} from './arquivo.ts';

const operacao = (): ObjetoJson => {
  let op = novaOperacao('2027-03-01T10:00:00-03:00');
  op = definirCampo(op, ['municipio'], valorDigitado('4314902', 'numero'));
  op = definirCampo(op, ['uf'], 'RS');
  op = definirCampo(op, ['itens', 0, 'ncm'], '10063011');
  op = definirCampo(op, ['itens', 0, 'cst'], '000');
  op = definirCampo(op, ['itens', 0, 'cClassTrib'], '000001');
  op = definirCampo(op, ['itens', 0, 'baseCalculo'], valorDigitado('200,00', 'numero'));
  op = definirCampo(op, ['itens', 0, 'quantidade'], valorDigitado('1', 'numero'));
  op = definirCampo(op, ['itens', 0, 'unidade'], 'KG');
  return definirCampo(op, ['itens', 0, 'aliquotasNominais', 'cbs'], valorDigitado('8.8', 'numero'));
};

describe('import and export (invoice-item-calculator: Import and export in the official format)', () => {
  it('Export and re-import: the same operation and items come back, numbers as typed', () => {
    const op = duplicarItem(operacao(), 0);
    const volta = importarRequisicao(exportarRequisicao(op));
    expect(volta.ok).toBe(true);
    if (volta.ok) expect(paraTexto(volta.operacao)).toBe(paraTexto(op));
    expect(exportarRequisicao(op)).toContain('"baseCalculo": 200.00');
  });

  it('Invalid file: names the field with the API message', () => {
    const texto = exportarRequisicao(definirCampo(operacao(), ['uf'], 'RSX'));
    expect(importarRequisicao(texto)).toEqual({ ok: false, mensagem: 'Um ou mais campos são inválidos - [uf: size must be between 2 and 2]' });
  });

  it('Invalid file: not JSON, the wrong shape, empty or too large', () => {
    const naoJson = importarRequisicao('lixo');
    expect(naoJson.ok).toBe(false);
    if (!naoJson.ok) expect(naoJson.mensagem).toMatch(/^JSON parse error: Unrecognized token 'lixo'/);
    const lista = importarRequisicao('[1]');
    expect(lista.ok).toBe(false);
    if (!lista.ok) expect(lista.mensagem).toMatch(/OperacaoInput/);
    expect(importarRequisicao('  ')).toEqual({ ok: false, mensagem: 'O arquivo está vazio.' });
    expect(importarRequisicao(' '.repeat(TAMANHO_MAXIMO_ARQUIVO + 1)).ok).toBe(false);
  });

  it('exports the response exactly as the engine returned it', () => {
    const roc = { objetos: [{ nObj: 1, tribCalc: { IBSCBS: { CST: '000' } } }], total: {} };
    expect(JSON.parse(exportarResposta(roc))).toEqual(roc);
  });

  it('names the files by kind and date', () => {
    expect(nomeArquivo('requisicao', new Date(2027, 2, 1))).toBe('calculanf-requisicao-2027-03-01.json');
    expect(nomeArquivo('resposta', new Date(2026, 11, 23))).toBe('calculanf-resposta-2026-12-23.json');
  });
});

describe('share link', () => {
  it('restores the operation from the link', async () => {
    const op = operacao();
    const fragmento = await fragmentoDoLink(op);
    expect(fragmento).toMatch(/^op=[\w-]+$/);
    const volta = await lerFragmento(`#${fragmento ?? ''}`);
    expect(volta).toEqual({ ok: true, operacao: expect.anything() as unknown });
    if (volta?.ok === true) expect(paraTexto(volta.operacao)).toBe(paraTexto(op));
  });

  it('refuses an operation too large for a link', async () => {
    let op = operacao();
    let semente = 12345;
    const letra = (): string => { semente = (semente * 1103515245 + 12345) % 2147483648; return String.fromCharCode(65 + (semente % 26)); };
    op = definirCampo(op, ['id'], Array.from({ length: TAMANHO_MAXIMO_LINK * 2 }, letra).join(''));
    expect(await fragmentoDoLink(op)).toBeNull();
  });

  it('ignores fragments of other pages and explains a broken link', async () => {
    expect(await lerFragmento('#perfil=tech')).toBeNull();
    expect(await lerFragmento('op=%%%')).toEqual({ ok: false, mensagem: 'O link está incompleto ou foi alterado. Peça um link novo a quem enviou.' });
  });
});

describe('product search from Continha (#busca=)', () => {
  it('reads the search text, decoded, trimmed and cut at 80 characters', async () => {
    const { lerBusca } = await import('./arquivo.ts');
    expect(lerBusca('#busca=notebook')).toBe('notebook');
    expect(lerBusca('#busca=caf%C3%A9%20em%20gr%C3%A3os')).toBe('café em grãos');
    expect(lerBusca(`#busca=${'a'.repeat(100)}`)).toHaveLength(80);
  });

  it('is null for the share link, an empty search or a broken escape, so the old links still load', async () => {
    const { lerBusca } = await import('./arquivo.ts');
    expect(lerBusca('#op=abc')).toBeNull();
    expect(lerBusca('#busca=%20')).toBeNull();
    expect(lerBusca('#busca=%E0%A4%A')).toBeNull();
    expect(lerBusca('')).toBeNull();
  });
});
