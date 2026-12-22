import { describe, expect, it, vi } from 'vitest';
import { cnpjValido, consultarCnpj, lerResposta, MENSAGENS_CNPJ, normalizarCnpj, problemasDeFormato, respostasDoCnpj, URL_BRASILAPI, type Ambiente } from './cnpj.ts';

/** The shape BrasilAPI returns, with obviously fake personal fields that must be discarded. */
function respostaExemplo(m: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    cnpj: '11222333000181', razao_social: 'FULANA DE TAL DESENVOLVIMENTO', nome_fantasia: 'FULANA DEV',
    opcao_pelo_simples: true, data_opcao_pelo_simples: '2020-01-01', data_exclusao_do_simples: null,
    opcao_pelo_mei: false, data_opcao_pelo_mei: null, data_exclusao_do_mei: null,
    cnae_fiscal: 6201501, cnae_fiscal_descricao: 'Desenvolvimento de programas de computador sob encomenda',
    cnaes_secundarios: [{ codigo: 6204000, descricao: 'Consultoria em tecnologia da informação' }],
    natureza_juridica: 'Sociedade Empresária Limitada', codigo_natureza_juridica: 2062, porte: 'MICRO EMPRESA',
    municipio: 'SAO PAULO', uf: 'SP', codigo_municipio_ibge: 3550308, regime_tributario: [],
    qsa: [{ nome_socio: 'FULANA DE TAL', cnpj_cpf_do_socio: '***123456**', faixa_etaria: 'Entre 31 a 40 anos' }],
    logradouro: 'RUA EXEMPLO', numero: '1', bairro: 'CENTRO', cep: '01000000', ddd_telefone_1: '1199999999', email: 'fulana@exemplo.invalid',
    ...m,
  };
}

const amb = (status: number, corpo: unknown = respostaExemplo(), m: Partial<Ambiente> = {}): Ambiente & { chamadas: string[] } => {
  const chamadas: string[] = [];
  return { chamadas, online: () => true, fetch: (url) => { chamadas.push(url); return Promise.resolve({ status, json: () => Promise.resolve(corpo) }); }, ...m };
};

describe('CNPJ check digits', () => {
  it('accepts numeric and alphanumeric CNPJs, with or without punctuation', () => {
    expect(cnpjValido('00.000.000/0001-91')).toBe(true);
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12abc34501de35')).toBe(true);
    expect(normalizarCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35');
  });

  it('rejects a wrong digit, a wrong length and repeated digits', () => {
    expect(cnpjValido('11.222.333/0001-82')).toBe(false);
    expect(cnpjValido('1122233300018')).toBe(false);
    expect(cnpjValido('11111111111111')).toBe(false);
    expect(cnpjValido('12ABC34501DEAB')).toBe(false);
  });
});

describe('lookup (spec cnpj-prefill)', () => {
  it('Visitor uses the lookup: one query, the facts shown', async () => {
    const a = amb(200);
    const r = await consultarCnpj('11.222.333/0001-81', a);
    expect(a.chamadas).toEqual([`${URL_BRASILAPI}11222333000181`]);
    expect(r.tipo).toBe('ok');
    if (r.tipo === 'ok') expect(r.dados).toMatchObject({ simples: true, mei: false, uf: 'SP', cnae: { codigo: 6201501 } });
  });

  it('Wrong check digit: the message, and no request', async () => {
    const a = amb(200);
    const r = await consultarCnpj('11.222.333/0001-82', a);
    expect(r.tipo).toBe('invalido');
    expect(MENSAGENS_CNPJ.invalido).toBe('CNPJ inválido, confira os números');
    expect(a.chamadas).toEqual([]);
  });

  it('Partner names returned: nothing personal survives the parser', async () => {
    const r = await consultarCnpj('11222333000181', amb(200));
    const texto = JSON.stringify(r);
    for (const proibido of ['FULANA', 'RUA EXEMPLO', '1199999999', 'exemplo.invalid', '***123456**', 'qsa', 'razao_social']) expect(texto).not.toContain(proibido);
  });

  it('Service down, CNPJ not found, rate limited and a 400', async () => {
    expect((await consultarCnpj('11222333000181', amb(500))).tipo).toBe('indisponivel');
    expect((await consultarCnpj('11222333000181', amb(503))).tipo).toBe('indisponivel');
    expect((await consultarCnpj('11222333000181', amb(404))).tipo).toBe('nao-encontrado');
    expect((await consultarCnpj('11222333000181', amb(429))).tipo).toBe('limite');
    expect((await consultarCnpj('11222333000181', amb(400))).tipo).toBe('invalido');
    expect(MENSAGENS_CNPJ.indisponivel).toBe('Não conseguimos consultar o CNPJ agora. Preencha manualmente ou tente de novo mais tarde');
    expect(MENSAGENS_CNPJ.limite).toContain('alguns minutos');
  });

  it('Timeout: the request is cancelled and the "fill manually" message is shown', async () => {
    vi.useFakeTimers();
    let abortado = false;
    const lento: Ambiente = {
      online: () => true, tempoLimiteMs: 8000,
      fetch: (_u, { signal }) => new Promise((_ok, falha) => { signal.addEventListener('abort', () => { abortado = true; falha(new Error('abort')); }); }),
    };
    const p = consultarCnpj('11222333000181', lento);
    await vi.advanceTimersByTimeAsync(8000);
    expect((await p).tipo).toBe('indisponivel');
    expect(abortado).toBe(true);
    vi.useRealTimers();
  });

  it('Unexpected response: fills nothing', async () => {
    expect((await consultarCnpj('11222333000181', amb(200, { ola: 1 }))).tipo).toBe('formato');
    expect((await consultarCnpj('11222333000181', amb(200, [1]))).tipo).toBe('formato');
  });

  it('Offline: says so, before or during the request', async () => {
    expect((await consultarCnpj('11222333000181', amb(200, {}, { online: () => false }))).tipo).toBe('offline');
    let online = true;
    const cai: Ambiente = { online: () => online, fetch: () => { online = false; return Promise.reject(new TypeError('Failed to fetch')); } };
    expect((await consultarCnpj('11222333000181', cai)).tipo).toBe('offline');
    expect(MENSAGENS_CNPJ.offline).toContain('sem internet');
  });
});

describe('contract and filling', () => {
  it('Format changed: a renamed field is reported (the weekly check fails on it)', () => {
    expect(problemasDeFormato(respostaExemplo())).toEqual([]);
    const renomeado = respostaExemplo({ optante_simples: true });
    delete renomeado.opcao_pelo_simples;
    expect(problemasDeFormato(renomeado)).toEqual(['opcao_pelo_simples: esperado boolean ou null']);
    expect(problemasDeFormato(respostaExemplo({ cnaes_secundarios: [{ code: 1 }] }))[0]).toContain('cnaes_secundarios');
    expect(problemasDeFormato(respostaExemplo({ regime_tributario: [{ ano: '2024' }] }))[0]).toContain('regime_tributario');
    expect(problemasDeFormato(null)).toEqual(['a resposta não é um objeto']);
  });

  it('Confirmation: fills state, municipality and the current regime; never the annex', () => {
    const d = lerResposta(respostaExemplo());
    expect(d && respostasDoCnpj(d)).toEqual({ uf: 'SP', municipio: '3550308', regimeAtual: 'simples' });
    const mei = lerResposta(respostaExemplo({ opcao_pelo_simples: true, opcao_pelo_mei: true, codigo_municipio_ibge: null }));
    expect(mei && respostasDoCnpj(mei)).toEqual({ uf: 'SP', regimeAtual: 'mei' });
    const pres = lerResposta(respostaExemplo({ opcao_pelo_simples: false, regime_tributario: [{ ano: 2023, forma_de_tributacao: 'LUCRO REAL' }, { ano: 2024, forma_de_tributacao: 'LUCRO PRESUMIDO' }] }));
    expect(pres && respostasDoCnpj(pres).regimeAtual).toBe('presumido');
    const real = lerResposta(respostaExemplo({ opcao_pelo_simples: false, regime_tributario: [{ ano: 2024, forma_de_tributacao: 'LUCRO REAL' }] }));
    expect(real && respostasDoCnpj(real).regimeAtual).toBeUndefined();
  });

  it('drops empty secondary activities (code 0)', () => {
    expect(lerResposta(respostaExemplo({ cnaes_secundarios: [{ codigo: 0, descricao: '' }] }))?.cnaesSecundarios).toEqual([]);
  });
});
