/**
 * The security headers every page of the site must carry (security design, decision 3), and the
 * comparison the header check runs against a live response.
 */

/** Header name (lower case) and the exact value Cloudflare sets. */
export const CABECALHOS_ESPERADOS: Readonly<Record<string, string>> = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'content-security-policy': "frame-ancestors 'none'",
};

/** Pages the check fetches: the home and a calculator. */
export const PAGINAS_CONFERIDAS = ['/', '/simulador-pme'] as const;

/**
 * Lists what is missing or different in a response's headers.
 * @param recebidos - The response headers (any case in the names).
 * @returns One line per problem; empty when every header is present with its exact value.
 */
export function problemasDeCabecalhos(recebidos: Headers): string[] {
  const problemas: string[] = [];
  for (const [nome, esperado] of Object.entries(CABECALHOS_ESPERADOS)) {
    const valor = recebidos.get(nome);
    if (valor === null) problemas.push(`${nome} ausente`);
    else if (valor.trim() !== esperado) problemas.push(`${nome} é "${valor}", esperado "${esperado}"`);
  }
  return problemas;
}
