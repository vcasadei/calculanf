/**
 * Parallax — client-side parallax background renderer.
 *
 * Imports deterministic symbols from the engine and renders them
 * into the parallax container. Respects `prefers-reduced-motion`
 * by disabling movement.
 *
 * Task 3.1.
 */

import { generateParallaxSymbols, renderParallaxHTML } from '../engine/parallax.js';

/**
 * Seed for deterministic symbol generation.
 */
const SEED = 42;

/**
 * Initialize the parallax background on the current page.
 * Called once on DOMContentLoaded.
 */
export function initParallax(): void {
  const container = document.querySelector('.parallax');
  if (!container) {
    return;
  }

  const symbols = generateParallaxSymbols(SEED);
  container.innerHTML = renderParallaxHTML(symbols);
}
