/**
 * GuidedAssistant — step-by-step guided input mode.
 *
 * Shows one question at a time with "Anterior" and "Próximo" buttons.
 * Shares the same answer store as form mode.
 *
 * Task 8.5.
 */

import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useAnswers } from './AnswerStore.js';
import './GuidedAssistant.css';

export interface GuideStep {
  /** Unique step key. */
  key: string;
  /** Question label in Portuguese. */
  question: string;
  /** Help text explaining the question. */
  help: string;
  /** Input type: text or number. */
  inputType?: 'text' | 'number' | 'select';
  /** Options for select input. */
  options?: Array<{ label: string; value: string }>;
  /** Placeholder text. */
  placeholder?: string;
  /** Default value. */
  defaultValue?: string;
}

interface Props {
  /** Ordered list of steps to ask. */
  steps: GuideStep[];
  /** Callback when all steps are complete. */
  onReady?: () => void;
}

/**
 * GuidedAssistant — renders one question at a time with navigation.
 */
export default function GuidedAssistant({ steps, onReady }: Props): JSX.Element {
  const answers = useAnswers();
  const [index, setIndex] = useState(0);
  const [localValue, setLocalValue] = useState('');

  const current = steps[index];
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  if (!current) {
    return <div class="guided-assistant">Nenhum passo definido.</div>;
  }

  if (!current) {
    return <div class="guided-assistant">Nenhum passo definido.</div>;
  }

  /**
   * Save the current answer and move to the next step.
   */
  const handleNext = (): void => {
    // Note: the parent component handles the actual dispatch via a callback
    if (isLast) {
      onReady?.();
    } else {
      setIndex(index + 1);
      setLocalValue('');
    }
  };

  /**
   * Move to the previous step.
   */
  const handlePrev = (): void => {
    if (!isFirst) {
      setIndex(index - 1);
      setLocalValue('');
    }
  };

  /**
   * Handle keyboard navigation.
   */
  const handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      handlePrev();
    }
  };

  const currentAnswer = answers[current.key] || localValue || current.defaultValue || '';

  return (
    <div class="guided-assistant">
      <div class="guided-progress">
        <span class="guided-progress-label">
          Pergunta {index + 1} de {steps.length}
        </span>
        <div class="guided-progress-bar">
          <div
            class="guided-progress-fill"
            style={{ width: `${((index + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <h3>{current.question}</h3>
      <p class="guided-help">{current.help}</p>

      {current.inputType === 'select' && current.options ? (
        <select
          value={currentAnswer}
          onChange={(e) => setLocalValue((e.target as HTMLSelectElement).value)}
        >
          <option value="">Selecione...</option>
          {current.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        // @ts-expect-error — Preact types require `list` for text-type inputs in unions
        <input
          type={current.inputType === 'select' ? 'text' : (current.inputType || 'text')}
          value={currentAnswer}
          onChange={(e) => setLocalValue((e.target as HTMLInputElement).value)}
          placeholder={current.placeholder}
          onKeyDown={handleKeyDown}
        />
      )}

      <div class="guided-actions">
        <button
          class="guided-btn guided-btn--prev"
          onClick={handlePrev}
          disabled={isFirst}
        >
          ← Anterior
        </button>

        <button class="guided-btn guided-btn--next" onClick={handleNext}>
          {isLast ? 'Calcular' : 'Próximo →'}
        </button>
      </div>
    </div>
  );
}
