import { describe, expect, it } from 'vitest';
import { chaveLimite, lerEnvio, montarMensagem, turnstileAceito } from './forms.ts';

const valido = { acao: 'contato', nome: 'Ana', email: 'ana@exemplo.com', mensagem: 'Olá', token: 'tok' };

describe('lerEnvio', () => {
  it('accepts a complete submission and trims the fields', () => {
    const r = lerEnvio({ ...valido, nome: '  Ana ', organizacao: ' ACME ' });
    expect(r).toEqual({ ok: true, envio: { ...valido, organizacao: 'ACME' } });
  });

  it.each([
    [null, 'Envio inválido.'],
    [{ ...valido, acao: 'outra' }, 'Formulário desconhecido.'],
    [{ ...valido, acao: 'toString' }, 'Formulário desconhecido.'],
    [{ ...valido, mensagem: '   ' }, 'Preencha nome, e-mail e mensagem.'],
    [{ ...valido, nome: 3 }, 'Preencha nome, e-mail e mensagem.'],
    [{ ...valido, email: 'ana@exemplo' }, 'Confira o e-mail: ele parece incompleto.'],
    [{ ...valido, token: '' }, 'A verificação anti-robô não terminou. Aguarde um instante e tente de novo.'],
    [{ ...valido, mensagem: 'x'.repeat(5001) }, 'O texto passou do tamanho máximo. Encurte a mensagem.'],
    [{ ...valido, organizacao: 'x'.repeat(161) }, 'O texto passou do tamanho máximo. Encurte a mensagem.'],
  ])('rejects %j', (corpo, erro) => {
    expect(lerEnvio(corpo)).toEqual({ ok: false, erro });
  });
});

describe('turnstileAceito', () => {
  const hosts = ['calculanf.com.br'];
  it('accepts a passed check on our host for the same form', () => {
    expect(turnstileAceito({ success: true, hostname: 'calculanf.com.br', action: 'contato' }, hosts, 'contato')).toBe(true);
  });
  it.each([
    [null],
    [{ success: false, hostname: 'calculanf.com.br', action: 'contato' }],
    [{ success: true, hostname: 'outro.com', action: 'contato' }],
    [{ success: true, action: 'contato' }],
    [{ success: true, hostname: 'calculanf.com.br', action: 'parceria' }],
  ])('rejects %j', (r) => {
    expect(turnstileAceito(r, hosts, 'contato')).toBe(false);
  });
});

describe('chaveLimite', () => {
  it('hashes the e-mail, ignores case and changes every hour', async () => {
    const a = await chaveLimite('Ana@Exemplo.com', 3_600_000 * 5 + 10);
    expect(a).toMatch(/^limite:[0-9a-f]{64}:5$/);
    expect(a).not.toContain('ana');
    expect(await chaveLimite('ana@exemplo.com', 3_600_000 * 5 + 99)).toBe(a);
    expect(await chaveLimite('ana@exemplo.com', 3_600_000 * 6)).not.toBe(a);
  });
});

describe('montarMensagem', () => {
  it('sends to the owner, replies to the visitor and lists the fields', () => {
    const r = lerEnvio({ ...valido, acao: 'parceria', organizacao: 'ACME', nome: 'Ana\nBcc: x' });
    if (!r.ok) throw new Error(r.erro);
    const m = montarMensagem(r.envio, 'dono@exemplo.com', 'formularios@calculanf.com.br');
    expect(m.to).toBe('dono@exemplo.com');
    expect(m.from).toEqual({ email: 'formularios@calculanf.com.br', name: 'CalculaNF' });
    expect(m.replyTo.email).toBe('ana@exemplo.com');
    expect(m.subject).toBe('[CalculaNF] Parceria: Ana Bcc: x');
    expect(m.text).toContain('Organização: ACME');
    expect(m.text).toContain('Olá');
  });
  it('omits the organization when there is none', () => {
    const r = lerEnvio(valido);
    if (!r.ok) throw new Error(r.erro);
    expect(montarMensagem(r.envio, 'd@e.com', 'f@calculanf.com.br').text).not.toContain('Organização');
  });
});
