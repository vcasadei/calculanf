/**
 * Cloudflare Worker behind `calculanf.com.br/api/forms`: checks Turnstile, limits each e-mail to
 * 10 submissions an hour and e-mails the message to the owner through the `send_email` binding.
 * Nothing is stored but the hourly counter, keyed by a hash of the e-mail, for one hour.
 *
 * The `erro` action (change add-error-report) turns a report into a public GitHub issue with the
 * secret GITHUB_ISSUES_TOKEN, limited to 5 an hour per IP address, kept only as a hash for one hour.
 */
import { chaveLimite, lerEnvio, MAXIMO_POR_HORA, montarMensagem, turnstileAceito, type RespostaTurnstile } from './lib/forms.ts';
import { chaveLimiteRelato, criarIssue, lerRelato, MAXIMO_RELATOS_POR_HORA, montarIssue } from '../src/lib/relato.ts';

interface Env {
  EMAIL: { send(mensagem: unknown): Promise<unknown> };
  LIMITES: { get(chave: string): Promise<string | null>; put(chave: string, valor: string, opcoes: { expirationTtl: number }): Promise<void> };
  TURNSTILE_SECRET_KEY: string;
  FORM_DESTINATION: string;
  FORM_SENDER: string;
  TURNSTILE_HOSTNAMES: string;
  GITHUB_ISSUES_TOKEN: string;
  GITHUB_REPO: string;
  GITHUB_ASSIGNEE: string;
}

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function resposta(status: number, corpo: Record<string, unknown>): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}

async function verificar(segredo: string, token: string, ip: string): Promise<RespostaTurnstile | null> {
  try {
    const r = await fetch(SITEVERIFY, { method: 'POST', body: new URLSearchParams({ secret: segredo, response: token, remoteip: ip }) });
    return r.ok ? ((await r.json()) as RespostaTurnstile) : null;
  } catch {
    return null;
  }
}

async function relatar(corpo: unknown, request: Request, env: Env): Promise<Response> {
  const leitura = lerRelato(corpo);
  if (!leitura.ok) return resposta(400, { erro: leitura.erro });
  const { relato } = leitura;
  const ip = request.headers.get('CF-Connecting-IP') ?? '';
  const hosts = env.TURNSTILE_HOSTNAMES.split(',').map((h) => h.trim());
  if (!turnstileAceito(await verificar(env.TURNSTILE_SECRET_KEY, relato.token, ip), hosts, 'erro')) {
    return resposta(403, { erro: 'A verificação anti-robô falhou. Recarregue a página e tente de novo.' });
  }
  const chave = await chaveLimiteRelato(ip, Date.now());
  const enviados = Number.parseInt((await env.LIMITES.get(chave)) ?? '0', 10);
  if (enviados >= MAXIMO_RELATOS_POR_HORA) return resposta(429, { erro: 'Muitos relatos em pouco tempo. Tente de novo daqui a uma hora.' });
  const issue = await criarIssue(montarIssue(relato, new Date(), env.GITHUB_ASSIGNEE), {
    token: env.GITHUB_ISSUES_TOKEN, repositorio: env.GITHUB_REPO, buscar: (url, init) => fetch(url, init),
  });
  if (!issue.ok) return resposta(502, { erro: 'Não conseguimos registrar agora. Tente de novo mais tarde.' });
  await env.LIMITES.put(chave, String(enviados + 1), { expirationTtl: 3600 });
  return resposta(200, { ok: true, numero: issue.numero, url: issue.url });
}

/** The Worker's request handler. */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') return resposta(405, { erro: 'Use POST.' });

    let corpo: unknown;
    try {
      corpo = await request.json();
    } catch {
      return resposta(400, { erro: 'Envio inválido.' });
    }
    if (typeof corpo === 'object' && corpo !== null && (corpo as { acao?: unknown }).acao === 'erro') return relatar(corpo, request, env);
    const leitura = lerEnvio(corpo);
    if (!leitura.ok) return resposta(400, { erro: leitura.erro });
    const { envio } = leitura;

    const ip = request.headers.get('CF-Connecting-IP') ?? '';
    const hosts = env.TURNSTILE_HOSTNAMES.split(',').map((h) => h.trim());
    if (!turnstileAceito(await verificar(env.TURNSTILE_SECRET_KEY, envio.token, ip), hosts, envio.acao)) {
      return resposta(403, { erro: 'A verificação anti-robô falhou. Recarregue a página e tente de novo.' });
    }

    const chave = await chaveLimite(envio.email, Date.now());
    const enviados = Number.parseInt((await env.LIMITES.get(chave)) ?? '0', 10);
    if (enviados >= MAXIMO_POR_HORA) {
      return resposta(429, { erro: 'Muitos envios deste e-mail na última hora. Tente de novo mais tarde.' });
    }

    try {
      await env.EMAIL.send(montarMensagem(envio, env.FORM_DESTINATION, env.FORM_SENDER));
    } catch (erro) {
      console.error('send_email falhou', erro);
      return resposta(502, { erro: 'Não conseguimos entregar a mensagem agora. Tente de novo mais tarde ou escreva para contato@calculanf.com.br.' });
    }
    await env.LIMITES.put(chave, String(enviados + 1), { expirationTtl: 3600 });
    return resposta(200, { ok: true });
  },
};
