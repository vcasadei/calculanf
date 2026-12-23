/**
 * The assistant's triage (tax-assistant spec, "Guided conversation into a simulator"; design
 * decisions 2 to 4): a few questions that pick the tool and the answers handed to it.
 */
import { codificarRespostas, lerDinheiro, NAO_SEI, type Opcao, type Respostas } from '../lib/simulador.ts';
import { PERFIS } from '../pme/perfis.ts';

/** What the visitor wants to do. */
export type Caminho = 'comparar' | 'pme' | 'empresa' | 'duvida';

/** The first question's options. */
export const CAMINHOS: readonly (Opcao & { valor: Caminho })[] = [
  { valor: 'comparar', rotulo: 'Comparar o imposto de hoje com o da reforma' },
  { valor: 'pme', rotulo: 'Simular a minha pequena empresa ou o meu MEI' },
  { valor: 'empresa', rotulo: 'Simular uma empresa maior (Lucro Presumido ou Real)' },
  { valor: 'duvida', rotulo: 'Tirar uma dúvida' },
];

/** One step of the triage: the question to ask, or the end. */
export type Passo =
  | { tipo: 'escolha'; id: 'caminho' | 'perfil'; rotulo: string; opcoes: readonly Opcao[]; naoSei: boolean }
  | { tipo: 'dinheiro'; id: 'receita'; rotulo: string; ajuda: string }
  | { tipo: 'destino'; frase: string; url: string; botao: string }
  | { tipo: 'duvida' };

/** What the visitor answered so far, by step id. */
export type RespostasTriagem = Partial<Record<'caminho' | 'perfil' | 'receita', string>>;

/**
 * The next step given the answers so far.
 * @param r - The answers; `NAO_SEI` means "Não sei".
 * @returns The next question, the tool to open, or the free-question mode.
 */
export function proximoPasso(r: RespostasTriagem): Passo {
  const caminho = r.caminho as Caminho | undefined;
  if (caminho === undefined) return { tipo: 'escolha', id: 'caminho', rotulo: 'Olá! O que você quer fazer?', opcoes: CAMINHOS, naoSei: false };
  if (caminho === 'duvida') return { tipo: 'duvida' };
  if (caminho === 'comparar') {
    return {
      tipo: 'destino', botao: 'Abrir o comparativo', url: '/comparativo?modo=assistente',
      frase: 'O comparativo mostra, ano a ano até 2033, quanto a sua empresa paga hoje e quanto vai pagar com a CBS e o IBS, cobrando o mesmo preço do cliente. Ele vai fazer as perguntas uma por vez.',
    };
  }
  if (caminho === 'empresa') {
    return {
      tipo: 'destino', botao: 'Abrir o comparativo', url: '/comparativo?modo=assistente',
      frase: 'O simulador de empresas, que compara Lucro Presumido e Lucro Real, ainda está em preparação. Enquanto isso, o comparativo já mostra o imposto de hoje e o da reforma para a sua empresa.',
    };
  }
  if (r.perfil === undefined) {
    return { tipo: 'escolha', id: 'perfil', rotulo: 'O que melhor descreve você?', opcoes: PERFIS.map((p) => ({ valor: p.id, rotulo: p.rotulo })), naoSei: true };
  }
  if (r.receita === undefined) {
    return { tipo: 'dinheiro', id: 'receita', rotulo: 'Quanto a empresa fatura num mês típico?', ajuda: 'O total das notas fiscais de um mês típico. Se não souber, o simulador pergunta de novo depois.' };
  }
  const respostas: Respostas = {};
  if (r.perfil !== NAO_SEI) respostas.perfil = r.perfil;
  if (r.receita !== NAO_SEI && lerDinheiro(r.receita) !== null) respostas.receita = r.receita;
  const fragmento = codificarRespostas(respostas);
  return {
    tipo: 'destino', botao: 'Abrir o simulador PME', url: `/simulador-pme?modo=assistente${fragmento === '' ? '' : `#${fragmento}`}`,
    frase: 'O simulador PME compara MEI, Simples e Lucro Presumido para você e procura o pró-labore que deixa mais dinheiro no seu bolso. Ele já começa com o que você me contou e faz as outras perguntas uma por vez.',
  };
}

/**
 * Checks an amount typed in the triage.
 * @param texto - What the visitor typed.
 * @returns An error message, or null when it is a valid amount above zero.
 */
export function validarReceita(texto: string): string | null {
  const v = lerDinheiro(texto);
  if (v === null) return 'Digite um valor em reais, como 15.000,00.';
  return /^0+(\.0+)?$/.test(v) ? 'O faturamento precisa ser maior que zero.' : null;
}
