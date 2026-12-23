/**
 * Checks the security headers of the live site (security design, decision 5). Runs after each
 * publication and weekly; a failure of the workflow is what notifies the owner.
 * Usage: node scripts/check-headers.ts [origin], default https://calculanf.com.br.
 */
import { PAGINAS_CONFERIDAS, problemasDeCabecalhos } from './lib/cabecalhos.ts';

const origem = process.argv[2] ?? 'https://calculanf.com.br';
let falhou = false;
for (const pagina of PAGINAS_CONFERIDAS) {
  const r = await fetch(origem + pagina, { headers: { 'User-Agent': 'calculanf-header-check' } });
  const problemas = r.status === 200 ? problemasDeCabecalhos(r.headers) : [`respondeu ${String(r.status)}`];
  if (problemas.length === 0) { console.log(`${pagina}: cabeçalhos de segurança conferidos.`); continue; }
  falhou = true;
  console.error(`${pagina}:`);
  for (const p of problemas) console.error(`- ${p}`);
}
if (falhou) process.exit(1);
