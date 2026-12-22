/**
 * InputModeToggle — Preact component with two buttons: Form | Guided Assistant.
 *
 * Task 8.3.
 */

import type { JSX } from 'preact';
import './InputModeToggle.css';

type Mode = 'form' | 'guided';

interface Props {
  /** Current input mode. */
  mode: Mode;
  /** Callback when mode changes. */
  onChange: (mode: Mode) => void;
}

/**
 * InputModeToggle — renders a segmented control for switching between
 * form mode and guided assistant mode.
 */
export default function InputModeToggle({ mode, onChange }: Props): JSX.Element {
  const current = mode === 'form' ? 'form' : 'guided';

  const setForm = (): void => onChange('form');
  const setGuided = (): void => onChange('guided');

  return (
    <div class="input-mode-toggle" role="tablist" aria-label="Modo de entrada">
      <button
        class={`mode-btn ${current === 'form' ? 'mode-btn--active' : ''}`}
        role="tab"
        aria-selected={current === 'form'}
        onClick={setForm}
      >
        Formulário
      </button>
      <button
        class={`mode-btn ${current === 'guided' ? 'mode-btn--active' : ''}`}
        role="tab"
        aria-selected={current === 'guided'}
        onClick={setGuided}
      >
        Assistente
      </button>
    </div>
  );
}
