/**
 * ProfileSelector — Preact component with buttons for each profile.
 *
 * Selecting a profile pre-fills known defaults in the answer store.
 *
 * Task 8.2.
 */

import type { JSX } from 'preact';
import './ProfileSelector.css';

export interface Profile {
  /** Display label in Portuguese. */
  label: string;
  /** Internal key for the answer store. */
  key: string;
  /** Default values to pre-fill. */
  defaults: Record<string, string>;
  /** Questions to hide for this profile. */
  hideQuestions?: string[];
}

export const PROFILES: Profile[] = [
  {
    label: 'MEI',
    key: 'mei',
    defaults: {
      revenue: '81000',
      cnpjType: 'mei',
      state: '',
      employees: '1',
    },
    hideQuestions: ['state', 'employees'],
  },
  {
    label: 'PJ de Tecnologia',
    key: 'tech-pj',
    defaults: {
      revenue: '300000',
      cnpjType: 'simples',
      state: 'sp',
      employees: '5',
      activityCode: '6201-8/00',
    },
    hideQuestions: [],
  },
  {
    label: 'Médicos e Saúde',
    key: 'doctors',
    defaults: {
      revenue: '500000',
      cnpjType: 'simples',
      state: 'sp',
      employees: '3',
      activityCode: '8630-5/01',
    },
    hideQuestions: [],
  },
  {
    label: 'Outros Profissionais Regulados',
    key: 'regulated',
    defaults: {
      revenue: '200000',
      cnpjType: 'simples',
      state: 'sp',
      employees: '2',
    },
    hideQuestions: [],
  },
  {
    label: 'Varejo',
    key: 'retail',
    defaults: {
      revenue: '480000',
      cnpjType: 'simples',
      state: 'sp',
      employees: '4',
      activityCode: '4711-3/01',
    },
    hideQuestions: [],
  },
  {
    label: 'Serviços Gerais',
    key: 'services',
    defaults: {
      revenue: '360000',
      cnpjType: 'simples',
      state: 'sp',
      employees: '2',
      activityCode: '8111-7/00',
    },
    hideQuestions: [],
  },
  {
    label: 'Geral',
    key: 'general',
    defaults: {},
    hideQuestions: [],
  },
];

interface Props {
  /** Callback when a profile is selected. */
  onSelect: (profile: Profile) => void;
  /** Currently selected profile key, or empty string. */
  selected?: string;
}

/**
 * ProfileSelector — renders a grid of profile buttons.
 */
export default function ProfileSelector({ onSelect, selected = '' }: Props): JSX.Element {
  return (
    <div class="profile-selector">
      <h3>Qual é o seu perfil?</h3>
      <div class="profile-grid">
        {PROFILES.map((profile) => (
          <button
            class={`profile-btn ${selected === profile.key ? 'profile-btn--active' : ''}`}
            onClick={() => {
              onSelect(profile);
            }}
            aria-pressed={selected === profile.key}
          >
            {profile.label}
          </button>
        ))}
      </div>
    </div>
  );
}
