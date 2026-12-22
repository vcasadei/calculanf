/**
 * Pure logic of the forms Worker: reading the request, checking the Turnstile answer, the
 * hourly limit per e-mail and the message sent to the owner. Kept apart from the Worker so the
 * tests run in Node.
 */

/** The three forms of the Contato page. */
export const ACOES = {
  contato: 'Contato',
  sugestao: 'Sugestão de funcionalidade',
  parceria: 'Parceria',
} as const;

/** One of the form kinds. */
export type Acao = keyof typeof ACOES;

/** A valid form submission. */
export interface Envio {
  acao: Acao;
  nome: string;
  email: string;
  mensagem: string;
  organizacao?: string;
  token: string;
}

/** Result of reading a request body: the submission, or the error shown to the visitor. */
export type Leitura = { ok: true; envio: Envio } | { ok: false; erro: string };

const LIMITES = { nome: 120, email: 254, mensagem: 5000, organizacao: 160 } as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : '';
}

/**
 * Validates the JSON body sent by the site.
 * @param corpo - The parsed JSON body.
 * @returns The submission, or a PT-BR error message for the visitor.
 */
export function lerEnvio(corpo: unknown): Leitura {
  if (typeof corpo !== 'object' || corpo === null) return { ok: false, erro: 'Envio inválido.' };
  const c = corpo as Record<string, unknown>;
  const acao = texto(c.acao);
  if (!Object.hasOwn(ACOES, acao)) return { ok: false, erro: 'Formulário desconhecido.' };
  const envio: Envio = {
    acao: acao as Acao,
    nome: texto(c.nome),
    email: texto(c.email),
    mensagem: texto(c.mensagem),
    token: texto(c.token),
  };
  const organizacao = texto(c.organizacao);
  if (organizacao) envio.organizacao = organizacao;

  if (!envio.nome || !envio.email || !envio.mensagem) return { ok: false, erro: 'Preencha nome, e-mail e mensagem.' };
  if (!EMAIL.test(envio.email)) return { ok: false, erro: 'Confira o e-mail: ele parece incompleto.' };
  if (!envio.token) return { ok: false, erro: 'A verificação anti-robô não terminou. Aguarde um instante e tente de novo.' };
  if (
    envio.nome.length > LIMITES.nome ||
    envio.email.length > LIMITES.email ||
    envio.mensagem.length > LIMITES.mensagem ||
    (envio.organizacao?.length ?? 0) > LIMITES.organizacao
  ) {
    return { ok: false, erro: 'O texto passou do tamanho máximo. Encurte a mensagem.' };
  }
  return { ok: true, envio };
}

/** What Turnstile's siteverify answers (only the fields used). */
export interface RespostaTurnstile {
  success?: boolean;
  hostname?: string;
  action?: string;
}

/**
 * Accepts a Turnstile answer only when it passed, on one of our hostnames, for this form.
 * @param resposta - The siteverify JSON, or null when the call failed.
 * @param hosts - Accepted hostnames.
 * @param acao - The form the token must belong to.
 * @returns True when the visitor passed the check.
 */
export function turnstileAceito(resposta: RespostaTurnstile | null, hosts: readonly string[], acao: Acao | 'erro'): boolean {
  if (resposta?.success !== true) return false;
  if (!resposta.hostname || !hosts.includes(resposta.hostname)) return false;
  return resposta.action === acao;
}

/**
 * Key of the hourly counter of one e-mail. The address is stored only as a SHA-256 hash.
 * @param email - The visitor's e-mail.
 * @param agora - Current time in milliseconds.
 * @returns The KV key, such as `limite:<hash>:<hour>`.
 */
export async function chaveLimite(email: string, agora: number): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email.toLowerCase()));
  const hash = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `limite:${hash}:${String(Math.floor(agora / 3_600_000))}`;
}

/** Submissions allowed per e-mail per hour. */
export const MAXIMO_POR_HORA = 10;

/** The e-mail sent to the owner, in the shape of Cloudflare's `send_email` binding. */
export interface Mensagem {
  to: string;
  from: { email: string; name: string };
  replyTo: { email: string; name: string };
  subject: string;
  text: string;
}

/**
 * Builds the e-mail delivered to the owner. Replying answers the visitor.
 * @param envio - The validated submission.
 * @param destino - The owner's verified address.
 * @param remetente - The sender on the site's domain.
 * @returns The message for `env.EMAIL.send`.
 */
export function montarMensagem(envio: Envio, destino: string, remetente: string): Mensagem {
  const linhas = [`Formulário: ${ACOES[envio.acao]}`, `Nome: ${envio.nome}`, `E-mail: ${envio.email}`];
  if (envio.organizacao) linhas.push(`Organização: ${envio.organizacao}`);
  linhas.push('', envio.mensagem, '', '—', 'Enviado pelo formulário de calculanf.com.br. Responda este e-mail para falar com quem escreveu.');
  return {
    to: destino,
    from: { email: remetente, name: 'CalculaNF' },
    replyTo: { email: envio.email, name: envio.nome },
    subject: `[CalculaNF] ${ACOES[envio.acao]}: ${envio.nome}`.replace(/[\r\n]+/g, ' '),
    text: linhas.join('\n'),
  };
}
