/**
 * FormField — Preact component for a single form field.
 *
 * Includes label, help icon (ⓘ), input element, and "Não sei" button.
 * Task 8.4.
 */

import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import './FormField.css';

export interface FieldConfig {
  /** Unique field key. */
  key: string;
  /** Display label in Portuguese. */
  label: string;
  /** Help text shown in tooltip (plain Portuguese). */
  help: string;
  /** Input type: text, number, select, etc. */
  inputType?: 'text' | 'number' | 'select';
  /** Options for select input. */
  options?: Array<{ label: string; value: string }>;
  /** Default value. */
  defaultValue?: string;
  /** Placeholder text. */
  placeholder?: string;
}

interface Props {
  /** Field configuration. */
  config: FieldConfig;
  /** Current value. */
  value: string;
  /** Callback when value changes. */
  onChange: (value: string) => void;
  /** Callback when "Não sei" is clicked. */
  onDontKnow: () => void;
}

/**
 * FormField — renders a single form field with label, help tooltip,
 * input, and "Não sei" button.
 */
export default function FormField({ config, value, onChange, onDontKnow }: Props): JSX.Element {
  const [showHelp, setShowHelp] = useState(false);

  const handleChange = (e: Event): void => {
    onChange((e.target as HTMLInputElement).value);
  };

  const handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      setShowHelp(false);
    }
  };

  return (
    <div class="form-field">
      <div class="form-field-header">
        <label for={`field-${config.key}`}>{config.label}</label>
        <button
          class="help-icon"
          onClick={() => setShowHelp(!showHelp)}
          onKeyDown={handleKeyDown}
          onBlur={() => setShowHelp(false)}
          aria-label={`Ajuda: ${config.help}`}
          aria-expanded={showHelp}
        >
          ⓘ
        </button>
      </div>

      {showHelp && (
        <div class="help-tooltip" role="tooltip">
          {config.help}
        </div>
      )}

      {config.inputType === 'select' && config.options ? (
        <select
          id={`field-${config.key}`}
          value={value}
          onChange={handleChange}
        >
          <option value="">Selecione...</option>
          {config.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        // @ts-expect-error — Preact types require `list` for text-type inputs in unions
        <input
          id={`field-${config.key}`}
          type={config.inputType === 'select' ? 'text' : (config.inputType || 'text')}
          value={value}
          onChange={handleChange}
          placeholder={config.placeholder}
        />
      )}

      <button class="dont-know-btn" onClick={onDontKnow}>
        Não sei
      </button>
    </div>
  );
}
