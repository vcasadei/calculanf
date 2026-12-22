/**
 * AnswerStore — shared state for the interactive simulator.
 *
 * Stores answers in both directions (form ↔ guided) so switching
 * modes preserves entered values.
 *
 * Task 8.1 (shared store).
 */

import { useContext } from 'preact/hooks';
import { createContext } from 'preact';

/**
 * A map of field key to answer value.
 */
export type Answers = Record<string, string>;

/**
 * A single dispatch action for the answer store.
 */
type Action =
  | { type: 'set'; key: string; value: string }
  | { type: 'setAll'; answers: Answers }
  | { type: 'clear' };

/**
 * The answer store context.
 */
export const AnswerContext = createContext<Answers>({});

/**
 * Reducer for the answer store.
 * @param current - Current answers.
 * @param action - Dispatch action.
 * @returns New answers.
 */
export function answerReducer(current: Answers, action: Action): Answers {
  switch (action.type) {
    case 'set':
      return { ...current, [action.key]: action.value };
    case 'setAll':
      return { ...current, ...action.answers };
    case 'clear':
      return {};
    default:
      return current;
  }
}

/**
 * Use the answer store context.
 * @returns The current answers map.
 */
export function useAnswers(): Answers {
  return useContext(AnswerContext);
}
