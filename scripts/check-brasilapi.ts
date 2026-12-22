/**
 * Weekly check of the CNPJ lookup contract (spec cnpj-prefill, Lookup contract monitored): asks
 * BrasilAPI for a public company (Banco do Brasil) and fails when the response no longer has the
 * fields the site reads. The workflow's failure is what notifies the owner. BrasilAPI refuses the
 * default "node" user agent with 429, so the check names itself.
 */
import { problemasDeFormato, URL_BRASILAPI } from '../src/pme/cnpj.ts';

const CNPJ_PUBLICO = '00000000000191';

const r = await fetch(URL_BRASILAPI + CNPJ_PUBLICO, { headers: { 'Accept': 'application/json', 'User-Agent': 'calculanf-contract-check (+https://calculanf.com.br)' } });
if (r.status !== 200) {
  console.error(`BrasilAPI respondeu ${String(r.status)} para o CNPJ público de teste.`);
  process.exit(1);
}
const problemas = problemasDeFormato(await r.json());
if (problemas.length > 0) {
  console.error('O formato da BrasilAPI mudou:');
  for (const p of problemas) console.error(`- ${p}`);
  process.exit(1);
}
console.log('BrasilAPI: formato conferido, os campos usados pelo site continuam iguais.');
