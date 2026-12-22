/**
 * SimulatorShell — top-level Preact component for the interactive simulator.
 *
 * Wraps the profile selector, input mode toggle, and result display.
 * Manages the answer store context and orchestrates mode switching.
 *
 * Task 8.1.
 */

import type { JSX } from 'preact';
import { useReducer, useCallback, useMemo, useState } from 'preact/hooks';
import type { Answers } from './AnswerStore.js';
import { AnswerContext, answerReducer } from './AnswerStore.js';
import ProfileSelector from './ProfileSelector.js';
import type { Profile } from './ProfileSelector.js';
import InputModeToggle from './InputModeToggle.js';
import FormField from './FormField.js';
import type { FieldConfig } from './FormField.js';
import GuidedAssistant from './GuidedAssistant.js';
import type { GuideStep } from './GuidedAssistant.js';
import ResultDisplay from './ResultDisplay.js';
import type { ResultadoCalculo, HeaderVersao } from './ResultDisplay.js';
import './SimulatorShell.css';

interface Props {
  /** Form field definitions for form mode. */
  fields?: FieldConfig[];
  /** Guide steps for guided mode. */
  steps?: GuideStep[];
  /** Callback when calculation is ready. */
  onCalculate?: (answers: Answers) => void;
  /** Current calculation result, if any. */
  resultado?: ResultadoCalculo;
  /** Version headers from the engine. */
  headers?: HeaderVersao;
}

/**
 * SimulatorShell — wraps the full interactive simulator experience.
 */
export default function SimulatorShell({
  fields = [],
  steps = [],
  onCalculate,
  resultado,
  headers = { appVersion: '', dbVersion: '' },
}: Props): JSX.Element {
  const [answers, dispatch] = useReducer(answerReducer, {});
  const [mode, setMode] = useState<'form' | 'guided'>('form');
  const [selectedProfile, setSelectedProfile] = useState('');

  /**
   * Handle profile selection — pre-fills known defaults.
   */
  const handleProfileSelect = useCallback(
    (profile: Profile) => {
      setSelectedProfile(profile.key);
      dispatch({ type: 'setAll', answers: profile.defaults });
      if (profile.hideQuestions) {
        // Hide questions not in this profile
      }
    },
    [],
  );

  /**
   * Handle field value change in form mode.
   */
  const handleFieldChange = useCallback(
    (key: string) => (value: string) => {
      dispatch({ type: 'set', key, value });
    },
    [],
  );

  /**
   * Handle "Não sei" button.
   */
  const handleDontKnow = useCallback(() => {
    // Could dispatch a default/unknown value
  }, []);

  /**
   * Handle guided assistant completion.
   */
  const handleGuidedReady = useCallback(() => {
    onCalculate?.(answers);
  }, [answers, onCalculate]);

  const contextValue = useMemo(() => answers, [answers]);

  return (
    <AnswerContext.Provider value={contextValue}>
      <div class="simulator-shell">
        <ProfileSelector onSelect={handleProfileSelect} selected={selectedProfile} />

        <InputModeToggle mode={mode} onChange={setMode} />

        {mode === 'form' && (
          <div class="simulator-form">
            {fields.map((field) => (
              <FormField
                key={field.key}
                config={field}
                value={answers[field.key] || ''}
                onChange={handleFieldChange(field.key)}
                onDontKnow={handleDontKnow}
              />
            ))}
            <button
              class="simulator-calculate-btn"
              onClick={() => onCalculate?.(answers)}
            >
              Calcular
            </button>
          </div>
        )}

        {mode === 'guided' && steps.length > 0 && (
          <GuidedAssistant steps={steps} onReady={handleGuidedReady} />
        )}

        {resultado && (
          <ResultDisplay resultado={resultado} headers={headers} />
        )}
      </div>
    </AnswerContext.Provider>
  );
}
