/**
 * The short privacy promises repeated across the site, in one place, so that turning ads on
 * changes all of them (change add-monetization, task group 4). The long texts are on the privacy,
 * cookies and terms pages. Pages read the ones of the build from `PROMESSAS` in `anuncios-estado.ts`.
 */

/** The promises, each written to follow the sentence it appears in. */
export interface Promessas {
  /** Introduction of the simulators. */
  calculadora: string;
  /** Home page, after the first sentence. */
  capa: string;
  /** Home page, "Conta no seu aparelho". */
  passo: string;
  /** Footer and phone menu, after "sem cadastro". */
  rodape: string;
  /** "Sobre", after "O motor roda 100% no navegador". */
  sobre: string;
  /** "Como calculamos", row "Seus valores". */
  valores: string;
  /** Under Continha's conversation. */
  conversa: string;
}

/**
 * The promises that are true with and without ads.
 * @param anuncios - Whether ads are on.
 * @returns The texts.
 */
export function promessas(anuncios: boolean): Promessas {
  return anuncios ? {
    calculadora: 'O cálculo roda no seu navegador: a CalculaNF não recebe os valores que você digita.',
    capa: 'A conta roda no seu navegador: não recebemos o que você digita.',
    passo: 'O cálculo roda no navegador. Sem cadastro, e não recebemos os valores que você digita.',
    rodape: 'gratuito e mantido com anúncios',
    sobre: ': não recebemos os valores que você digita.',
    valores: 'Ficam no seu navegador. A CalculaNF não os envia a servidor algum, nem ao Google, que mostra os anúncios',
    conversa: 'a CalculaNF não recebe o que você digita',
  } : {
    calculadora: 'O cálculo roda no seu navegador: os valores que você digita não saem do seu computador.',
    capa: 'A conta roda no seu navegador: nada do que você digita sai daqui.',
    passo: 'O cálculo roda no navegador. Sem cadastro e sem coleta dos valores que você digita.',
    rodape: 'sem coleta de dados',
    sobre: ' — nenhum valor sai do seu dispositivo.',
    valores: 'Ficam no seu navegador. Nenhum valor digitado é enviado a servidor algum',
    conversa: 'nada do que você digita sai do seu navegador',
  };
}

/** Phrases that stop being accurate with ads on, because Google's script runs in the page. */
export const FRASES_SEM_ANUNCIOS = /sem coleta de dados|nunca saem do seu navegador|não saem do seu computador|sai do seu computador|nada do que você digita sai|nenhum valor sai|(?:apenas|só) cookies essenciais|nenhum dado pessoal é coletado|se você aceitar|só para quem aceita|sem coleta de dados pessoais/i;
