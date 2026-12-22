/**
 * Profiles of the small business simulator (spec: Profiles drive the questions; design decision 7):
 * each presets the activity, the Simples annex, the fator R and the help.
 */
import type { Anexo } from './opcoes.ts';

/** Profile ids. */
export type PerfilId = 'tech' | 'mei' | 'saude' | 'profissoes' | 'comercio' | 'servicos';

/** A profile. */
export interface Perfil {
  id: PerfilId;
  rotulo: string;
  /** Activity of `src/comparativo/atividades.json`; null when the visitor chooses it (MEI). */
  atividade: string | null;
  anexo: Anexo;
  fatorR: boolean;
  profissaoRegulamentada: boolean;
  /** The MEI may apply (asked to the visitor). */
  meiPossivel: boolean;
  /** Professional societies may pay the fixed ISS. */
  issFixo: boolean;
  /** What the profile presets, explained in the result and the help. */
  explicacao: string;
}

/** The profiles, in the order shown. */
export const PERFIS: readonly Perfil[] = [
  {
    id: 'tech', rotulo: 'PJ de tecnologia (desenvolvimento, consultoria de TI, design)', atividade: 'servicos-geral', anexo: 'V', fatorR: true,
    profissaoRegulamentada: false, meiPossivel: false, issFixo: false,
    explicacao: 'Serviços de tecnologia ficam no Anexo V do Simples, ou no Anexo III quando a folha (com o pró-labore) chega a 28% do faturamento: é o fator R.',
  },
  {
    id: 'mei', rotulo: 'MEI, ou quem quer abrir um', atividade: null, anexo: 'III', fatorR: false,
    profissaoRegulamentada: false, meiPossivel: true, issFixo: false,
    explicacao: 'O MEI paga um valor fixo por mês. Comparamos com o Simples Nacional, para o caso de o faturamento passar do limite.',
  },
  {
    id: 'saude', rotulo: 'Médico, dentista ou outro profissional de saúde', atividade: 'saude', anexo: 'V', fatorR: true,
    profissaoRegulamentada: true, meiPossivel: false, issFixo: true,
    explicacao: 'Serviços de saúde têm redução de 60% na CBS e no IBS. No Simples ficam no Anexo V, ou no III com o fator R. A sociedade de profissionais pode pagar ISS fixo.',
  },
  {
    id: 'profissoes', rotulo: 'Advogado, contador, engenheiro ou outra profissão regulamentada', atividade: 'profissoes-intelectuais', anexo: 'V', fatorR: true,
    profissaoRegulamentada: true, meiPossivel: false, issFixo: true,
    explicacao: 'Profissões intelectuais regulamentadas têm redução de 30% na CBS e no IBS. A advocacia fica no Anexo IV, a contabilidade no III, e as demais no V ou no III com o fator R. A sociedade de profissionais pode pagar ISS fixo.',
  },
  {
    id: 'comercio', rotulo: 'Comércio (loja, revenda, e-commerce)', atividade: 'mercadorias-geral', anexo: 'I', fatorR: false,
    profissaoRegulamentada: false, meiPossivel: true, issFixo: false,
    explicacao: 'O comércio fica no Anexo I do Simples.',
  },
  {
    id: 'servicos', rotulo: 'Outros serviços', atividade: 'servicos-geral', anexo: 'III', fatorR: false,
    profissaoRegulamentada: false, meiPossivel: true, issFixo: false,
    explicacao: 'A maioria dos serviços fica no Anexo III do Simples. Se o seu está em outro anexo, você pode mudar.',
  },
];

/** Regulated professions with their annex (LC 123/2006, art. 18, §§ 5º-B, 5º-C and 5º-I). */
export const PROFISSOES: readonly { id: string; rotulo: string; anexo: Anexo; fatorR: boolean }[] = [
  { id: 'advocacia', rotulo: 'Advocacia', anexo: 'IV', fatorR: false },
  { id: 'contabilidade', rotulo: 'Contabilidade', anexo: 'III', fatorR: false },
  { id: 'outra', rotulo: 'Engenharia, arquitetura ou outra', anexo: 'V', fatorR: true },
];

/**
 * A profile by its id.
 * @param id - The id.
 * @returns The profile, or undefined when the id is unknown.
 */
export function perfilPorId(id: string): Perfil | undefined {
  return PERFIS.find((p) => p.id === id);
}
