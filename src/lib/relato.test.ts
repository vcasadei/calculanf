import { describe, expect, it, vi } from 'vitest';
import { blocoLiteral, chaveLimiteRelato, criarIssue, lerRelato, montarIssue, removerDadosPessoais, type BuscarGithub, type Relato } from './relato.ts';

const valido = { acao: 'erro', problema: 'O total não bate', esperado: 'R$ 100,00', caminho: '/simulador-pme', respostas: '', tema: 'escuro', largura: 1287, versao: 'abc1234', token: 'tok' };
const ler = (m: Record<string, unknown> = {}): Relato => {
  const r = lerRelato({ ...valido, ...m });
  if (!r.ok) throw new Error(r.erro);
  return r.relato;
};

describe('personal data removal', () => {
  it.each([
    ['escreva para fulana@exemplo.com depois', 'escreva para [removido] depois'],
    ['CPF 123.456.789-09 aqui', 'CPF [removido] aqui'],
    ['CPF 12345678909', 'CPF [removido]'],
    ['CNPJ 11.222.333/0001-81', 'CNPJ [removido]'],
    ['CNPJ 11222333000181', 'CNPJ [removido]'],
    ['CNPJ 12.ABC.345/01DE-35', 'CNPJ [removido]'],
    ['ligue (11) 99999-9999', 'ligue [removido]'],
    ['ligue 11 3333-4444', 'ligue [removido]'],
    ['ligue +55 11 999999999', 'ligue [removido]'],
  ])('%s', (entrada, saida) => {
    expect(removerDadosPessoais(entrada)).toEqual({ texto: saida, removeu: true });
  });

  it('keeps amounts, percentages, years and plain text', () => {
    const t = 'Faturo R$ 20.000,00, ISS de 2%, em 2027 o total foi R$ 2.304,86 e o anexo III';
    expect(removerDadosPessoais(t)).toEqual({ texto: t, removeu: false });
  });
});

describe('reading a report (spec error-report)', () => {
  it('accepts a report and keeps only safe shapes', () => {
    expect(ler()).toEqual({ problema: 'O total não bate', esperado: 'R$ 100,00', caminho: '/simulador-pme', respostas: '', tema: 'escuro', largura: 1300, versao: 'abc1234', token: 'tok' });
  });

  it('Visitor types an e-mail in the description: removed on the server too', () => {
    expect(ler({ problema: 'me chame em fulana@exemplo.com', esperado: 'tel 11 98888-7777' })).toMatchObject({ problema: 'me chame em [removido]', esperado: 'tel [removido]' });
  });

  it.each([
    [null, 'Envio inválido.'],
    [{ ...valido, problema: '  ' }, 'Conte o que deu errado.'],
    [{ ...valido, problema: 'x'.repeat(2001) }, 'O texto passou do tamanho máximo. Encurte a mensagem.'],
    [{ ...valido, esperado: 'x'.repeat(1001) }, 'O texto passou do tamanho máximo. Encurte a mensagem.'],
    [{ ...valido, token: '' }, 'A verificação anti-robô não terminou. Aguarde um instante e tente de novo.'],
  ])('rejects %j', (corpo, erro) => {
    expect(lerRelato(corpo)).toEqual({ ok: false, erro });
  });

  it('drops odd paths, fragments, widths, themes and versions instead of trusting them', () => {
    expect(ler({ caminho: 'https://mal.example/x', respostas: '#a=1)(![x]', largura: 'grande', tema: 'roxo', versao: '<script>' }))
      .toMatchObject({ caminho: '/', respostas: '', largura: 0, tema: 'claro', versao: 'desconhecida' });
    expect(ler({ respostas: '#perfil=tech&receita=20.000%2C00', largura: 99999 })).toMatchObject({ respostas: 'perfil=tech&receita=20.000%2C00', largura: 10000 });
  });
});

describe('the issue', () => {
  const agora = new Date('2026-12-22T15:00:00Z');

  it('Report from a simulation: the page without the answers, the label and the owner', () => {
    const i = montarIssue(ler(), agora, 'vcasadei');
    expect(i.title).toBe('Relato: O total não bate');
    expect(i.labels).toEqual(['relato do site']);
    expect(i.assignees).toEqual(['vcasadei']);
    expect(i.body).toContain('**Página:** `/simulador-pme`');
    expect(i.body).toContain('**Data:** 22/12/2026');
    expect(i.body).toContain('### O que o visitante esperava');
    expect(i.body).not.toContain('Para reproduzir');
  });

  it('Visitor shares the answers: a link to reproduce', () => {
    const i = montarIssue(ler({ respostas: 'perfil=tech&receita=20.000%2C00', esperado: '' }), agora, 'vcasadei');
    expect(i.body).toContain('<https://calculanf.com.br/simulador-pme#perfil=tech&receita=20.000%2C00>');
    expect(i.body).not.toContain('### O que o visitante esperava');
  });

  it('Mention in the text: shown literally inside a fence longer than any backtick run', () => {
    const t = '@alguem ![x](https://exemplo.com/a.png) ``` fim';
    expect(blocoLiteral(t)).toBe(`\`\`\`\`text\n${t}\n\`\`\`\``);
    expect(blocoLiteral('sem crases')).toBe('```text\nsem crases\n```');
    expect(montarIssue(ler({ problema: t }), agora, 'v').body).toContain(blocoLiteral(t));
  });

  it('long descriptions get a short one-line title', () => {
    const i = montarIssue(ler({ problema: `linha um\nlinha dois ${'x'.repeat(80)}` }), agora, 'v');
    expect(i.title).toMatch(/^Relato: linha um linha dois x+…$/);
    expect(i.title.length).toBe('Relato: '.length + 61);
  });

  it('hourly key: a hash of the IP, never the IP itself, one per hour', async () => {
    const a = await chaveLimiteRelato('203.0.113.7', 3_600_000 * 10);
    expect(a).toMatch(/^relato:[0-9a-f]{64}:10$/);
    expect(a).not.toContain('203.0.113.7');
    expect(await chaveLimiteRelato('203.0.113.7', 3_600_000 * 10 + 5)).toBe(a);
    expect(await chaveLimiteRelato('203.0.113.8', 3_600_000 * 10)).not.toBe(a);
  });
});

describe('creating the issue on GitHub', () => {
  const issue = { title: 't', body: 'b', labels: ['relato do site'], assignees: ['vcasadei'] };
  const resposta = (status: number, corpo: unknown): BuscarGithub => () => Promise.resolve({ status, json: () => Promise.resolve(corpo) });

  it('posts to the repository with the token and returns the number and link', async () => {
    const chamadas: { url: string; init: Parameters<BuscarGithub>[1] }[] = [];
    const buscar: BuscarGithub = (url, init) => { chamadas.push({ url, init }); return Promise.resolve({ status: 201, json: () => Promise.resolve({ number: 82, html_url: 'https://github.com/vcasadei/calculanf/issues/82' }) }); };
    expect(await criarIssue(issue, { token: 'segredo', repositorio: 'vcasadei/calculanf', buscar })).toEqual({ ok: true, numero: 82, url: 'https://github.com/vcasadei/calculanf/issues/82' });
    expect(chamadas[0]?.url).toBe('https://api.github.com/repos/vcasadei/calculanf/issues');
    expect(chamadas[0]?.init.headers.Authorization).toBe('Bearer segredo');
    expect(chamadas[0]?.init.headers['User-Agent']).toBe('calculanf-forms');
    expect(JSON.parse(chamadas[0]?.init.body ?? '{}')).toEqual(issue);
  });

  it('GitHub is unavailable: an error, a bad answer or a thrown fetch are failures', async () => {
    const op = { token: 't', repositorio: 'r/r' };
    expect(await criarIssue(issue, { ...op, buscar: resposta(500, {}) })).toEqual({ ok: false });
    expect(await criarIssue(issue, { ...op, buscar: resposta(201, { number: '1' }) })).toEqual({ ok: false });
    expect(await criarIssue(issue, { ...op, buscar: () => Promise.reject(new TypeError('rede')) })).toEqual({ ok: false });
  });

  it('GitHub does not answer: gives up after the time limit', async () => {
    vi.useFakeTimers();
    let abortado = false;
    const buscar: BuscarGithub = (_u, { signal }) => new Promise((_ok, falha) => { signal.addEventListener('abort', () => { abortado = true; falha(new Error('abort')); }); });
    const p = criarIssue(issue, { token: 't', repositorio: 'r/r', buscar, tempoMs: 10_000 });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await p).toEqual({ ok: false });
    expect(abortado).toBe(true);
    vi.useRealTimers();
  });
});
