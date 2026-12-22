/**
 * Pure logic of the error report (change add-error-report, spec `error-report`): reading the
 * report, removing personal data, and the GitHub issue built from it. The page uses
 * `removerDadosPessoais` to show the visitor what will change; the Worker repeats everything.
 */

/** Limits of the two text fields. */
export const LIMITES_RELATO = { problema: 2000, esperado: 1000 } as const;
/** Reports allowed per IP address per hour (owner decision Q1). */
export const MAXIMO_RELATOS_POR_HORA = 5;
/** Label of every issue created from a report. */
export const LABEL_RELATO = 'relato do site';
/** Placed where personal data was removed. */
export const REMOVIDO = '[removido]';

const PADROES: readonly RegExp[] = [
  // E-mail addresses.
  /[^\s@<>()[\]]+@[^\s@<>()[\]]+\.[^\s@<>()[\]]+/g,
  // CNPJ, numeric or alphanumeric, with or without punctuation.
  /\b[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\/?[0-9A-Z]{4}-?\d{2}\b/g,
  // CPF, with or without punctuation.
  /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,
  // Brazilian phones with area code: (11) 99999-9999, 11 3333-4444, +55 11 999999999.
  /(?:\+?55\s?)?\(?\b\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}\b/g,
];

/**
 * Replaces anything that looks like an e-mail, a CNPJ, a CPF or a phone number with "[removido]".
 * @param texto - What the visitor typed.
 * @returns The cleaned text and whether anything was removed.
 */
export function removerDadosPessoais(texto: string): { texto: string; removeu: boolean } {
  let limpo = texto;
  for (const p of PADROES) limpo = limpo.replace(p, REMOVIDO);
  return { texto: limpo, removeu: limpo !== texto };
}

/** A valid report. */
export interface Relato {
  problema: string;
  esperado: string;
  /** Page path, such as `/simulador-pme`. */
  caminho: string;
  /** URL fragment without `#`, only when the visitor ticked the box; otherwise empty. */
  respostas: string;
  tema: 'claro' | 'escuro';
  /** Viewport width rounded to 100 px. */
  largura: number;
  versao: string;
  token: string;
}

/** Result of reading a request body. */
export type LeituraRelato = { ok: true; relato: Relato } | { ok: false; erro: string };

const texto = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/**
 * Validates the report sent by the page. Anything outside the expected shapes is dropped rather
 * than trusted: an odd path becomes "/", an odd fragment is not sent.
 * @param corpo - The parsed JSON body.
 * @returns The report, or a PT-BR error message for the visitor.
 */
export function lerRelato(corpo: unknown): LeituraRelato {
  if (typeof corpo !== 'object' || corpo === null) return { ok: false, erro: 'Envio inválido.' };
  const c = corpo as Record<string, unknown>;
  const problema = texto(c.problema);
  const esperado = texto(c.esperado);
  const token = texto(c.token);
  if (problema === '') return { ok: false, erro: 'Conte o que deu errado.' };
  if (problema.length > LIMITES_RELATO.problema || esperado.length > LIMITES_RELATO.esperado) return { ok: false, erro: 'O texto passou do tamanho máximo. Encurte a mensagem.' };
  if (token === '') return { ok: false, erro: 'A verificação anti-robô não terminou. Aguarde um instante e tente de novo.' };
  const caminhoBruto = texto(c.caminho);
  const caminho = /^\/[a-z0-9\-/]{0,200}$/i.test(caminhoBruto) ? caminhoBruto : '/';
  const respostasBruto = texto(c.respostas).replace(/^#/, '');
  const respostas = /^[A-Za-z0-9%=&._~-]{1,2000}$/.test(respostasBruto) ? respostasBruto : '';
  const larguraBruta = typeof c.largura === 'number' && Number.isInteger(c.largura) ? c.largura : 0;
  const largura = Math.min(10000, Math.max(0, Math.round(larguraBruta / 100) * 100));
  const versaoBruta = texto(c.versao);
  return {
    ok: true,
    relato: {
      problema: removerDadosPessoais(problema).texto,
      esperado: removerDadosPessoais(esperado).texto,
      caminho, respostas, tema: c.tema === 'escuro' ? 'escuro' : 'claro', largura,
      versao: /^[a-z0-9.-]{1,40}$/i.test(versaoBruta) ? versaoBruta : 'desconhecida',
      token,
    },
  };
}

/**
 * Puts text in a fenced block longer than any backtick run inside it, so GitHub shows it
 * literally: no mentions, links, images or HTML.
 * @param t - The text.
 * @returns The fenced block.
 */
export function blocoLiteral(t: string): string {
  const maior = Math.max(2, ...[...t.matchAll(/`+/g)].map((m) => m[0].length));
  const cerca = '`'.repeat(maior + 1);
  return `${cerca}text\n${t}\n${cerca}`;
}

/** The issue sent to `POST /repos/{owner}/{repo}/issues`. */
export interface Issue {
  title: string;
  body: string;
  labels: string[];
  assignees: string[];
}

/**
 * Builds the issue of a report.
 * @param r - The validated report.
 * @param agora - The date of the report.
 * @param responsavel - GitHub login the issue is assigned to (owner decision Q2).
 * @returns The issue.
 */
export function montarIssue(r: Relato, agora: Date, responsavel: string): Issue {
  const resumo = r.problema.replace(/\s+/g, ' ').slice(0, 60);
  const data = agora.toISOString().slice(0, 10).split('-').reverse().join('/');
  const linhas = [
    `**Página:** \`${r.caminho}\``,
    `**Tema:** ${r.tema} · **Largura da tela:** ${String(r.largura)} px · **Versão:** \`${r.versao}\` · **Data:** ${data}`,
    '',
    '### O que deu errado',
    blocoLiteral(r.problema),
  ];
  if (r.esperado !== '') linhas.push('', '### O que o visitante esperava', blocoLiteral(r.esperado));
  if (r.respostas !== '') linhas.push('', `**Para reproduzir (respostas incluídas pelo visitante):** <https://calculanf.com.br${r.caminho}#${r.respostas}>`);
  linhas.push('', '---', 'Relato enviado pelo botão "Relatar um erro" do site. CPF, CNPJ, e-mail e telefone são removidos automaticamente.');
  return { title: `Relato: ${resumo}${r.problema.length > 60 ? '…' : ''}`, body: linhas.join('\n'), labels: [LABEL_RELATO], assignees: [responsavel] };
}

/**
 * Key of the hourly counter of one IP address. The address is stored only as a SHA-256 hash.
 * @param ip - The visitor's IP address.
 * @param agora - Current time in milliseconds.
 * @returns The KV key, such as `relato:<hash>:<hour>`.
 */
export async function chaveLimiteRelato(ip: string, agora: number): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`relato|${ip}`));
  const hash = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `relato:${hash}:${String(Math.floor(agora / 3_600_000))}`;
}

/** What creating the issue gave. */
export type ResultadoIssue = { ok: true; numero: number; url: string } | { ok: false };

/** The GitHub call, injected so tests can replace it. */
export type BuscarGithub = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<{ status: number; json: () => Promise<unknown> }>;

/**
 * Creates the issue through the GitHub REST API, giving up after `tempoMs`.
 * @param issue - The issue.
 * @param opcoes - The token, the repository (`owner/name`), the fetch to use and the time limit.
 * @returns The issue number and link, or a failure that the visitor sees as "try again later".
 */
export async function criarIssue(issue: Issue, opcoes: { token: string; repositorio: string; buscar: BuscarGithub; tempoMs?: number }): Promise<ResultadoIssue> {
  const controle = new AbortController();
  const relogio = setTimeout(() => { controle.abort(); }, opcoes.tempoMs ?? 10_000);
  try {
    const r = await opcoes.buscar(`https://api.github.com/repos/${opcoes.repositorio}/issues`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${opcoes.token}`,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'calculanf-forms',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(issue),
      signal: controle.signal,
    });
    if (r.status !== 201) return { ok: false };
    const corpo = (await r.json()) as { number?: unknown; html_url?: unknown };
    return typeof corpo.number === 'number' && typeof corpo.html_url === 'string' ? { ok: true, numero: corpo.number, url: corpo.html_url } : { ok: false };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(relogio);
  }
}
