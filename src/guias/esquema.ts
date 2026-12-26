/**
 * The fields every guide must have (change add-monetization, spec guides-content). The build fails
 * when one is missing, so no guide goes out without dates, sources and a simulator link.
 */
import { z } from 'astro/zod';

const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'use AAAA-MM-DD, entre aspas');

/** The groups of the guides page, in the order shown. */
export const GRUPOS = { pergunta: 'Dúvidas comuns', perfil: 'Para o seu perfil', atividade: 'Por atividade' } as const;

/** Front matter of a guide. */
export const esquemaGuia = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  grupo: z.enum(['pergunta', 'perfil', 'atividade']),
  publicado: dia,
  revisado: dia,
  /** The legal sources of the statements. */
  fontes: z.array(z.object({ norma: z.string().min(1), artigo: z.string().min(1), url: z.url({ protocol: /^https$/ }) }).strict()).min(1),
  /** Where "Simular para o meu caso" goes, with the answers already known. */
  simulador: z.object({ pagina: z.enum(['/comparativo', '/simulador-pme', '/simulador-empresa', '/calculadora-itens']), respostas: z.string().optional() }).strict(),
  /** Id in `ATIVIDADES_GUIAS`; required in the activity group. */
  atividade: z.string().optional(),
  /** Waiting for the owner's approval: not published. */
  rascunho: z.boolean().default(false),
}).strict()
  .refine((g) => g.revisado >= g.publicado, { error: 'a revisão não pode ser antes da publicação', path: ['revisado'] })
  .refine((g) => g.grupo !== 'atividade' || g.atividade !== undefined, { error: 'guia de atividade precisa do campo atividade', path: ['atividade'] });

/** A guide's front matter. */
export type Guia = z.infer<typeof esquemaGuia>;
