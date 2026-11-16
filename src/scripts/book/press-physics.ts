// src/scripts/book/press-physics.ts
// Two-plate Risograph print-in animation (.js-press + .is-printed) and
// pointer-reactive spring-damped plate misregistration (--px, --py on .reg-in).

import { isFinePointer, isReducedMotion } from './media-queries';

export interface SpreadPressPhysicsOptions {
  viewport: HTMLElement;
  getSheets: () => HTMLElement[];
  getInitialSheet: () => HTMLElement | null;
  signal: AbortSignal;
}

/**
 * Initializes the two-plate print-in animation and pointer-reactive misregistration
 * for an open-book viewport. Returns a cleanup function to cancel any active spring RAF.
 */
export function initSpreadPressAndPlatePhysics(
  options: SpreadPressPhysicsOptions
): () => void {
  const { viewport, getSheets, getInitialSheet, signal } = options;
  const sheets = getSheets();
  let regRafId = 0;

  if (!sheets.length) {
    return () => {};
  }

  if (!isReducedMotion()) {
    document.documentElement.classList.add('js-press');
    // Let first paint happen unprinted so the two ink plates visibly roll and land on the sheet
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        getInitialSheet()?.classList.add('is-printed');
      })
    );
  } else {
    sheets.forEach((s) => s.classList.add('is-printed'));
  }

  if (!isReducedMotion() && isFinePointer()) {
    let activeSpread: HTMLElement | null = null;
    let plateTargets: HTMLElement[] = [];
    let spreadRect: DOMRect | null = null;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;

    const clearPlateProps = (targets: HTMLElement[]) => {
      for (let i = 0; i < targets.length; i++) {
        targets[i].style.removeProperty('--px');
        targets[i].style.removeProperty('--py');
      }
    };

    const tick = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      if (plateTargets.length > 0) {
        const pxVal = x.toFixed(3);
        const pyVal = y.toFixed(3);
        for (let i = 0; i < plateTargets.length; i++) {
          const el = plateTargets[i];
          el.style.setProperty('--px', pxVal);
          el.style.setProperty('--py', pyVal);
        }
      }
      regRafId =
        Math.abs(tx - x) + Math.abs(ty - y) > 0.002
          ? requestAnimationFrame(tick)
          : 0;
    };

    const kick = () => {
      if (!regRafId && plateTargets.length > 0) {
        regRafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener(
      'resize',
      () => {
        spreadRect = null;
      },
      { passive: true, signal }
    );

    viewport.addEventListener(
      'pointermove',
      (e: PointerEvent) => {
        const target = e.target as HTMLElement | null;
        const spread = target?.closest<HTMLElement>('.spread') || null;
        if (!spread) return;
        if (activeSpread !== spread) {
          if (plateTargets.length > 0) {
            clearPlateProps(plateTargets);
          }
          activeSpread = spread;
          plateTargets = Array.from(
            spread.querySelectorAll<HTMLElement>('.reg-in')
          );
          spreadRect =
            plateTargets.length > 0 ? spread.getBoundingClientRect() : null;
          x = 0;
          y = 0;
        }
        if (plateTargets.length === 0) return;
        if (!spreadRect) {
          spreadRect = spread.getBoundingClientRect();
        }
        if (spreadRect.width <= 0 || spreadRect.height <= 0) return;
        tx = ((e.clientX - spreadRect.left) / spreadRect.width - 0.5) * 2;
        ty = ((e.clientY - spreadRect.top) / spreadRect.height - 0.5) * 2;
        kick();
      },
      { signal }
    );

    viewport.addEventListener(
      'pointerleave',
      () => {
        if (plateTargets.length === 0) return;
        tx = 0;
        ty = 0;
        kick();
      },
      { signal }
    );
  }

  return () => {
    cancelAnimationFrame(regRafId);
    regRafId = 0;
  };
}

/**
 * Triggers the two-plate print-in animation on a standalone single newsprint sheet (/tags/[tag]/ & /404).
 */
export function initSingleSheetPressPrint(): void {
  const sheet = document.querySelector<HTMLElement>('.single-sheet');
  const main = document.querySelector<HTMLElement>('.single-page');
  if (!sheet || !main) return;
  if (sheet.dataset.singleInitialized === 'true') return;
  sheet.dataset.singleInitialized = 'true';

  if (!isReducedMotion()) {
    document.documentElement.classList.add('js-press');
    requestAnimationFrame(() =>
      requestAnimationFrame(() => sheet.classList.add('is-printed'))
    );
  } else {
    sheet.classList.add('is-printed');
  }
}
