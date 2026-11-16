// src/scripts/book/press-physics.ts
// Static sheet state initialization (text animations and pointer misregistration removed).

export interface SpreadPressPhysicsOptions {
  viewport: HTMLElement;
  getSheets: () => HTMLElement[];
  getInitialSheet: () => HTMLElement | null;
  signal: AbortSignal;
}

/**
 * Marks book sheets as printed immediately without text animations or pointer-reactive plate movement.
 */
export function initSpreadPressAndPlatePhysics(
  options: SpreadPressPhysicsOptions
): () => void {
  const sheets = options.getSheets();
  document.documentElement.classList.remove('js-press');
  sheets.forEach((s) => s.classList.add('is-printed'));
  return () => {};
}

/**
 * Marks a standalone single newsprint sheet (/tags/[tag]/ & /404) as printed immediately.
 */
export function initSingleSheetPressPrint(): void {
  const sheet = document.querySelector<HTMLElement>('.single-sheet');
  if (!sheet) return;
  document.documentElement.classList.remove('js-press');
  sheet.classList.add('is-printed');
}
