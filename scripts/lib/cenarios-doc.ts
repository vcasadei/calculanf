/**
 * Writes `docs/assistente-cenarios.md` from the documented scenarios (`e2e/cenarios-continha.ts`),
 * the same list the end-to-end test runs and screenshots (change add-assistant-form-filling,
 * task 8.2).
 */
import type { Cenario } from '../../e2e/cenarios-continha.ts';

/** Where each scenario starts, in words. */
function pagina(caminho: string): string {
  if (caminho === '/') return 'Página inicial';
  const [rota = '', hash = ''] = caminho.split('#');
  const nome = rota.replace(/\//g, '');
  return hash === '' ? `\`/${nome}\`` : `\`/${nome}\`, com o formulário já preenchido`;
}

/** A table cell: no line breaks, and neither a pipe nor a backslash can end the cell. */
function celula(texto: string): string {
  return texto.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

/** The screenshot's file name. */
function imagem(c: Cenario): string {
  return `imagens/cenarios/${String(c.numero).padStart(2, '0')}.jpg`;
}

/** Where the scenario ends, in words. */
function destino(c: Cenario): string {
  if (c.fim === 'itens') return 'Calculadora de itens da nota';
  if (c.fim === 'nao-entendi') return '"Não entendi" e a triagem';
  return c.simulador ?? '';
}

/** One scenario's section. */
function secao(c: Cenario): string {
  const n = String(c.numero).padStart(2, '0');
  const linhas: string[] = [`## ${n}`, '', `> ${celula(c.frase)}`, '', '| | |', '| --- | --- |', `| Começa em | ${pagina(c.pagina)} |`];
  for (const [pergunta, botao] of c.escolhas) linhas.push(`| A Continha pergunta | ${celula(pergunta)} → **${celula(botao)}** |`);
  linhas.push(`| Vai para | ${celula(destino(c))} |`);
  if (c.motivo !== undefined) linhas.push(`| Por quê | ${celula(c.motivo)} |`);
  linhas.push(`| Depois | ${celula(c.mostra)} |`, '');
  if (c.linhas !== undefined && c.linhas.length > 0) {
    const mudou = c.linhas.some((l) => l[2] !== undefined);
    linhas.push(mudou ? '| Pergunta do simulador | Antes | Preenchido |' : '| Pergunta do simulador | Preenchido |', mudou ? '| --- | --- | --- |' : '| --- | --- |');
    for (const [rotulo, valor, antes] of c.linhas) linhas.push(mudou ? `| ${celula(rotulo)} | ${celula(antes ?? '')} | ${celula(valor)} |` : `| ${celula(rotulo)} | ${celula(valor)} |`);
    linhas.push('');
  }
  linhas.push(`![Cenário ${n}: o que a Continha mostra e o que ela preenche](${imagem(c)})`, '');
  return linhas.join('\n');
}

/**
 * The scenarios page, in Portuguese, with a summary table and one section per scenario.
 * @param cenarios - The documented scenarios, in order.
 * @returns The Markdown of `docs/assistente-cenarios.md`.
 */
export function paginaCenarios(cenarios: readonly Cenario[]): string {
  const resumo = cenarios.map((c) => `| [${String(c.numero).padStart(2, '0')}](#${String(c.numero).padStart(2, '0')}) | ${celula(c.frase)} | ${celula(destino(c))} |`);
  return [
    '# Cenários da Continha',
    '',
    '<!-- Gerado por `node scripts/cenarios-doc.ts` a partir de `e2e/cenarios-continha.ts`. Não edite à mão. -->',
    '',
    'Frases de exemplo e o que a Continha faz com cada uma: o recibo "Entendi", as perguntas que ela faz antes de preencher e o simulador que abre. Cada cenário é também um teste de ponta a ponta (`e2e/cenarios-continha.spec.ts`), que digita a frase, confere o recibo, confirma e confere o formulário. As imagens vêm do mesmo teste (`CAPTURAR=1`).',
    '',
    'Regras gerais em [assistente.md](assistente.md). Os valores de cada linha do recibo podem ser corrigidos ou tirados antes de preencher, e o resultado é sempre do simulador, com a fonte de cada conta.',
    '',
    '| Nº | Frase | Vai para |',
    '| --- | --- | --- |',
    ...resumo,
    '',
    ...cenarios.map(secao),
  ].join('\n');
}


/**
 * The screenshot files the page links to, one per scenario.
 * @param cenarios - The documented scenarios.
 * @returns Their paths under `docs/`.
 */
export function imagensCenarios(cenarios: readonly Cenario[]): string[] {
  return cenarios.map(imagem);
}
