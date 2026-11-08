/**
 * src/scripts/book-flip-three.ts
 * Phase 4:
 * - Pure 2D Live-DOM Center-Edge Flipbook Engine (450ms scroll/button flip)
 * - Two-Plate Risograph Print-In Text Animation (`.js-press` + `.is-printed`, ported from `_fragments/assets/scripts/press.ts`)
 * - Pointer-Reactive Plate Misregistration (`--px`, `--py` spring physics on `.spread` and `.single-page`)
 */

type FlipDirection = 'next' | 'prev';

interface Point2D {
  x: number;
  y: number;
}

interface ClipResult {
  polygonCss: string;
  intersections: Point2D[];
}

interface ActiveFlip {
  fromIndex: number;
  toIndex: number;
  direction: FlipDirection;
  progress: number; // 0 -> 1
  startTime: number;
  durationMs: number;
}

/**
 * Clips the rectangle [0, W] x [0, H] against the linear half-plane:
 *   a * x + b * y + c <= 0
 * using the Sutherland-Hodgman polygon clipping algorithm.
 */
function clipRectToHalfPlane(
  W: number,
  H: number,
  a: number,
  b: number,
  c: number
): ClipResult {
  const rect: Point2D[] = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];

  const out: Point2D[] = [];
  const intersections: Point2D[] = [];
  const evalLine = (p: Point2D): number => a * p.x + b * p.y + c;

  for (let i = 0; i < rect.length; i++) {
    const cur = rect[i];
    const prev = rect[(i + rect.length - 1) % rect.length];
    const dCur = evalLine(cur);
    const dPrev = evalLine(prev);

    const curInside = dCur <= 1e-5;
    const prevInside = dPrev <= 1e-5;

    if (curInside !== prevInside) {
      const denom = dPrev - dCur;
      const t = Math.abs(denom) > 1e-9 ? dPrev / denom : 0.5;
      const pt: Point2D = {
        x: prev.x + t * (cur.x - prev.x),
        y: prev.y + t * (cur.y - prev.y),
      };
      out.push(pt);
      intersections.push(pt);
    }

    if (curInside) {
      out.push(cur);
    }
  }

  if (out.length < 3) {
    return {
      polygonCss: 'polygon(0px 0px, 0px 0px, 0px 0px)',
      intersections,
    };
  }

  const pts = out
    .map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`)
    .join(', ');
  return {
    polygonCss: `polygon(${pts})`,
    intersections,
  };
}

/** Smooth cubic ease-in-out for scroll/button-driven 2D page turns */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const isReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isFinePointer = (): boolean =>
  window.matchMedia('(pointer: fine)').matches;
const isStackedView = (): boolean =>
  window.matchMedia('(max-width: 960px), (max-aspect-ratio: 11/10)').matches;

class Book2DFlipEngine {
  private viewport: HTMLElement;
  private seamOverlay: HTMLElement;
  private seamLine: HTMLElement;

  private activeSpreadIndex = 0;
  private activeFlip: ActiveFlip | null = null;
  private rafId = 0;
  private wheelAccumulator = 0;
  private lastWheelTime = 0;
  private wheelCooldownUntil = 0;
  private abortController = new AbortController();

  constructor(viewport: HTMLElement) {
    this.viewport = viewport;

    const existingSeam = viewport.querySelector<HTMLElement>('.page-fold-seam');
    if (existingSeam) {
      this.seamOverlay = existingSeam;
      this.seamLine =
        existingSeam.querySelector<HTMLElement>('.page-fold-line') ||
        document.createElement('div');
    } else {
      this.seamOverlay = document.createElement('div');
      this.seamOverlay.className = 'page-fold-seam';
      this.seamOverlay.setAttribute('aria-hidden', 'true');

      this.seamLine = document.createElement('div');
      this.seamLine.className = 'page-fold-line';
      this.seamOverlay.appendChild(this.seamLine);
      this.viewport.appendChild(this.seamOverlay);
    }
  }

  public init(): void {
    this.bindUIEvents();
    this.initPressPrintAndPlateRegistration();
    this.syncHUDAndRail();
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.abortController.abort();
  }

  /**
   * Ported from `_fragments/assets/scripts/press.ts`:
   * 1. Enables `.js-press` and prints in the active spread's two ink plates (`.is-printed`).
   * 2. Lets the pointer push the ink plates (`.reg-in::before`, `.reg-in::after`, `.ink-lt`, `.ink-dk`)
   *    out of register via spring-damped `--px` and `--py` variables.
   */
  private initPressPrintAndPlateRegistration(): void {
    const sheets = this.getSheets();
    if (!sheets.length) return;

    if (!isReducedMotion()) {
      document.documentElement.classList.add('js-press');
      // Let the first paint happen unprinted so the two ink plates visibly roll and land on the sheet
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const initialSheet = sheets[this.activeSpreadIndex];
          initialSheet?.classList.add('is-printed');
        })
      );
    } else {
      sheets.forEach((s) => s.classList.add('is-printed'));
    }

    if (!isReducedMotion() && isFinePointer()) {
      let activeSpread: HTMLElement | null = null;
      let tx = 0;
      let ty = 0;
      let x = 0;
      let y = 0;
      let regRaf = 0;

      const tick = () => {
        x += (tx - x) * 0.12;
        y += (ty - y) * 0.12;
        if (activeSpread) {
          activeSpread.style.setProperty('--px', x.toFixed(3));
          activeSpread.style.setProperty('--py', y.toFixed(3));
        }
        regRaf =
          Math.abs(tx - x) + Math.abs(ty - y) > 0.002
            ? requestAnimationFrame(tick)
            : 0;
      };

      const kick = () => {
        if (!regRaf) regRaf = requestAnimationFrame(tick);
      };

      const { signal } = this.abortController;
      for (const spread of this.viewport.querySelectorAll<HTMLElement>('.spread')) {
        spread.addEventListener(
          'pointermove',
          (e: PointerEvent) => {
            if (activeSpread !== spread) {
              if (activeSpread) {
                activeSpread.style.removeProperty('--px');
                activeSpread.style.removeProperty('--py');
              }
              activeSpread = spread;
              x = 0;
              y = 0;
            }
            const r = spread.getBoundingClientRect();
            tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
            ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
            kick();
          },
          { signal }
        );
        spread.addEventListener(
          'pointerleave',
          () => {
            tx = 0;
            ty = 0;
            kick();
          },
          { signal }
        );
      }
    }
  }

  private getSheets(): HTMLElement[] {
    const deck = document.getElementById('deck-real');
    if (!deck) return [];
    return Array.from(deck.querySelectorAll<HTMLElement>('.sheet'));
  }

  private getPageHalves(sheet: HTMLElement): {
    pgL: HTMLElement | null;
    pgR: HTMLElement | null;
  } {
    return {
      pgL: sheet.querySelector<HTMLElement>('.pg-l'),
      pgR: sheet.querySelector<HTMLElement>('.pg-r'),
    };
  }

  private resetPageHalfStyles(pg: HTMLElement | null): void {
    if (!pg) return;
    pg.style.clipPath = '';
    pg.style.transformOrigin = '';
    pg.style.transform = '';
    pg.style.zIndex = '';
    pg.classList.remove('is-peeled-flap');
  }

  private clearAllFlipStyles(): void {
    const sheets = this.getSheets();
    sheets.forEach((sheet, idx) => {
      sheet.classList.remove('is-flipping');
      const isCurrent = idx === this.activeSpreadIndex;
      sheet.classList.toggle('is-active', isCurrent);
      sheet.setAttribute('aria-hidden', isCurrent ? 'false' : 'true');
      const { pgL, pgR } = this.getPageHalves(sheet);
      this.resetPageHalfStyles(pgL);
      this.resetPageHalfStyles(pgR);
    });
    this.seamOverlay.classList.remove('is-active');
    this.seamLine.style.height = '0px';
  }

  /**
   * Applies a single 2D center-edge fold frame at normalized progress `p` in [0, 1]
   * directly on the live DOM `.pg-l` and `.pg-r` elements of the outgoing and incoming spreads.
   */
  private apply2DFlipFrame(flip: ActiveFlip): void {
    const sheets = this.getSheets();
    const fromSheet = sheets[flip.fromIndex];
    const toSheet = sheets[flip.toIndex];
    if (!fromSheet || !toSheet) return;

    const rect = this.viewport.getBoundingClientRect();
    const W = rect.width * 0.5;
    const H = rect.height;
    if (W <= 0 || H <= 0) return;

    // Ensure only the two participating sheets are visible and share the deck stacking context
    sheets.forEach((sheet, idx) => {
      const participating = idx === flip.fromIndex || idx === flip.toIndex;
      sheet.classList.toggle('is-flipping', participating);
      sheet.classList.remove('is-active');
      sheet.setAttribute('aria-hidden', participating ? 'false' : 'true');
    });

    const fromHalves = this.getPageHalves(fromSheet);
    const toHalves = this.getPageHalves(toSheet);

    // Clamp progress slightly away from exact 0/1 during mid-animation frames
    const p = Math.max(0.001, Math.min(0.999, flip.progress));
    const u = 1 - p;

    // Center-of-edge horizontal flip:
    // The fold line stays vertical (alpha === 0) and sweeps straight
    // from the outer edge of the page to the center spine.
    const cx = W * u;
    const alpha = 0;

    const cosA = Math.cos(alpha);
    const sinA = Math.sin(alpha);

    if (flip.direction === 'next') {
      const aL = fromHalves.pgL;
      const aR = fromHalves.pgR;
      const bL = toHalves.pgL;
      const bR = toHalves.pgR;

      if (aL) {
        this.resetPageHalfStyles(aL);
        aL.style.zIndex = '10';
      }

      if (bR) {
        this.resetPageHalfStyles(bR);
        bR.style.zIndex = '10';
      }

      let seamIntersections: Point2D[] = [];
      if (aR) {
        const cFront = -cx * cosA - 0.5 * H * sinA;
        const clipFront = clipRectToHalfPlane(W, H, cosA, sinA, cFront);
        seamIntersections = clipFront.intersections;
        aR.style.zIndex = '20';
        aR.style.clipPath = clipFront.polygonCss;
        aR.style.transform = 'none';
        aR.style.transformOrigin = '';
        aR.classList.remove('is-peeled-flap');
      }

      if (bL) {
        const cBack = -((W - cx) * cosA - 0.5 * H * sinA);
        const clipBack = clipRectToHalfPlane(W, H, cosA, -sinA, cBack);
        bL.style.zIndex = '30';
        bL.style.clipPath = clipBack.polygonCss;
        bL.style.transformOrigin = `${(W - cx).toFixed(2)}px ${(0.5 * H).toFixed(2)}px`;
        bL.style.transform = `translate3d(${(2 * cx).toFixed(2)}px, 0px, 0px) rotate(${(2 * alpha).toFixed(5)}rad)`;
        bL.classList.add('is-peeled-flap');
      }

      this.updateSeamLine(seamIntersections, W, alpha);
    } else {
      const bL = fromHalves.pgL;
      const bR = fromHalves.pgR;
      const aL = toHalves.pgL;
      const aR = toHalves.pgR;

      if (bR) {
        this.resetPageHalfStyles(bR);
        bR.style.zIndex = '10';
      }

      if (aL) {
        this.resetPageHalfStyles(aL);
        aL.style.zIndex = '10';
      }

      let seamIntersections: Point2D[] = [];
      if (bL) {
        const cFront = (W - cx) * cosA - 0.5 * H * sinA;
        const clipFront = clipRectToHalfPlane(W, H, -cosA, sinA, cFront);
        seamIntersections = clipFront.intersections;
        bL.style.zIndex = '20';
        bL.style.clipPath = clipFront.polygonCss;
        bL.style.transform = 'none';
        bL.style.transformOrigin = '';
        bL.classList.remove('is-peeled-flap');
      }

      if (aR) {
        const cBack = cx * cosA + 0.5 * H * sinA;
        const clipBack = clipRectToHalfPlane(W, H, -cosA, -sinA, cBack);
        aR.style.zIndex = '30';
        aR.style.clipPath = clipBack.polygonCss;
        aR.style.transformOrigin = `${cx.toFixed(2)}px ${(0.5 * H).toFixed(2)}px`;
        aR.style.transform = `translate3d(${(-2 * cx).toFixed(2)}px, 0px, 0px) rotate(${(-2 * alpha).toFixed(5)}rad)`;
        aR.classList.add('is-peeled-flap');
      }

      this.updateSeamLine(seamIntersections, 0, -alpha);
    }
  }

  private updateSeamLine(
    intersections: Point2D[],
    offsetX: number,
    angleRad: number
  ): void {
    if (intersections.length < 2) {
      this.seamOverlay.classList.remove('is-active');
      this.seamLine.style.height = '0px';
      return;
    }

    const p1 = intersections[0];
    const p2 = intersections[1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);

    if (len < 2) {
      this.seamOverlay.classList.remove('is-active');
      this.seamLine.style.height = '0px';
      return;
    }

    const midX = offsetX + 0.5 * (p1.x + p2.x);
    const midY = 0.5 * (p1.y + p2.y);

    this.seamOverlay.classList.add('is-active');
    this.seamLine.style.height = `${len.toFixed(2)}px`;
    this.seamLine.style.transform = `translate3d(${(midX - 1).toFixed(2)}px, ${(midY - 0.5 * len).toFixed(2)}px, 0px) rotate(${angleRad.toFixed(5)}rad)`;
  }

  /**
   * Starts a 2D page flip from the current spread to `targetIndex`.
   */
  public flipToSpread(targetIndex: number, durationMs = 450): void {
    const sheets = this.getSheets();
    if (targetIndex < 0 || targetIndex >= sheets.length) return;
    if (targetIndex === this.activeSpreadIndex && !this.activeFlip) return;

    const stacked = isStackedView();

    if (isReducedMotion() || stacked) {
      this.activeSpreadIndex = targetIndex;
      sheets[targetIndex]?.classList.add('is-printed');
      this.clearAllFlipStyles();
      this.syncHUDAndRail();
      if (stacked && window.scrollY > 12) {
        window.scrollTo({
          top: 0,
          behavior: isReducedMotion() ? 'auto' : 'smooth',
        });
      }
      return;
    }

    if (this.activeFlip) {
      cancelAnimationFrame(this.rafId);
      this.activeSpreadIndex = this.activeFlip.toIndex;
      this.activeFlip = null;
      this.clearAllFlipStyles();
      if (targetIndex === this.activeSpreadIndex) {
        this.syncHUDAndRail();
        return;
      }
    }

    const direction: FlipDirection =
      targetIndex > this.activeSpreadIndex ? 'next' : 'prev';

    // Trigger the two-plate print-in animation on the incoming spread
    requestAnimationFrame(() => {
      sheets[targetIndex]?.classList.add('is-printed');
    });

    this.activeFlip = {
      fromIndex: this.activeSpreadIndex,
      toIndex: targetIndex,
      direction,
      progress: 0,
      startTime: performance.now(),
      durationMs,
    };

    this.syncHUDAndRail(targetIndex);
    this.apply2DFlipFrame(this.activeFlip);
    this.rafId = requestAnimationFrame(this.tickAnimation);
  }

  private tickAnimation = (now: number): void => {
    const flip = this.activeFlip;
    if (!flip) return;

    const elapsed = now - flip.startTime;
    const rawT = Math.min(1, Math.max(0, elapsed / flip.durationMs));
    flip.progress = easeInOutCubic(rawT);

    if (rawT < 1) {
      this.apply2DFlipFrame(flip);
      this.rafId = requestAnimationFrame(this.tickAnimation);
    } else {
      this.activeSpreadIndex = flip.toIndex;
      this.activeFlip = null;
      this.clearAllFlipStyles();
      this.syncHUDAndRail();
    }
  };

  private syncHUDAndRail(displayIndex = this.activeSpreadIndex): void {
    const sheets = this.getSheets();
    const totalSpreads = sheets.length;
    const leftPage = displayIndex * 2 + 1;
    const rightPage = displayIndex * 2 + 2;

    const indicator = document.getElementById('hud-page-indicator');
    if (indicator) {
      indicator.textContent = `Pages ${leftPage}–${rightPage} of ${totalSpreads * 2}`;
    }

    const prevBtn = document.getElementById(
      'btn-prev-spread'
    ) as HTMLButtonElement | null;
    const nextBtn = document.getElementById(
      'btn-next-spread'
    ) as HTMLButtonElement | null;
    if (prevBtn) prevBtn.disabled = displayIndex <= 0;
    if (nextBtn) nextBtn.disabled = displayIndex >= totalSpreads - 1;

    const rail = document.getElementById('book-pagerail');
    if (rail) {
      if (rail.children.length !== totalSpreads) {
        rail.innerHTML = '';
        sheets.forEach((sheet, idx) => {
          const pL = idx * 2 + 1;
          const pR = idx * 2 + 2;
          const title =
            sheet.getAttribute('data-spread-title') || `Pages ${pL}–${pR}`;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pagerail-btn';
          btn.setAttribute(
            'aria-current',
            idx === displayIndex ? 'true' : 'false'
          );
          btn.setAttribute(
            'aria-label',
            `Flip to ${title} (Pages ${pL}–${pR})`
          );
          btn.innerHTML = `
            <span class="pagerail-label">${pL}–${pR} · ${title}</span>
            <span class="pagerail-tick"></span>
          `;
          btn.addEventListener('click', () => this.flipToSpread(idx), {
            signal: this.abortController.signal,
          });
          rail.appendChild(btn);
        });
      } else {
        Array.from(rail.querySelectorAll<HTMLElement>('.pagerail-btn')).forEach(
          (btn, idx) => {
            btn.setAttribute(
              'aria-current',
              idx === displayIndex ? 'true' : 'false'
            );
          }
        );
      }
    }
  }

  private bindUIEvents(): void {
    const { signal } = this.abortController;

    const prevBtn = document.getElementById('btn-prev-spread');
    const nextBtn = document.getElementById('btn-next-spread');
    prevBtn?.addEventListener(
      'click',
      () => {
        const current = this.activeFlip
          ? this.activeFlip.toIndex
          : this.activeSpreadIndex;
        this.flipToSpread(current - 1);
      },
      { signal }
    );
    nextBtn?.addEventListener(
      'click',
      () => {
        const current = this.activeFlip
          ? this.activeFlip.toIndex
          : this.activeSpreadIndex;
        this.flipToSpread(current + 1);
      },
      { signal }
    );

    document.addEventListener(
      'click',
      (e) => {
        const target = e.target as HTMLElement | null;
        if (!target) return;

        const flipTrigger = target.closest<HTMLElement>('[data-flip-to]');
        if (flipTrigger) {
          e.preventDefault();
          const raw = flipTrigger.getAttribute('data-flip-to');
          const idx = raw ? parseInt(raw, 10) : NaN;
          if (!Number.isNaN(idx)) {
            this.flipToSpread(idx);
          }
        }
      },
      { signal }
    );

    window.addEventListener(
      'keydown',
      (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        ) {
          return;
        }
        if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'j') {
          e.preventDefault();
          this.flipToSpread(this.activeSpreadIndex + 1);
        } else if (
          e.key === 'ArrowLeft' ||
          e.key === 'PageUp' ||
          e.key === 'k'
        ) {
          e.preventDefault();
          this.flipToSpread(this.activeSpreadIndex - 1);
        }
      },
      { signal }
    );

    window.addEventListener(
      'wheel',
      (e: WheelEvent) => {
        if (isStackedView()) return;
        e.preventDefault();

        const now = performance.now();
        if (this.activeFlip || now < this.wheelCooldownUntil) {
          return;
        }

        if (now - this.lastWheelTime > 240) {
          this.wheelAccumulator = 0;
        }
        this.lastWheelTime = now;

        const dominantDelta =
          Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        this.wheelAccumulator += dominantDelta;

        const threshold = 28;
        if (this.wheelAccumulator >= threshold) {
          this.wheelAccumulator = 0;
          this.wheelCooldownUntil = now + 470;
          this.flipToSpread(this.activeSpreadIndex + 1);
        } else if (this.wheelAccumulator <= -threshold) {
          this.wheelAccumulator = 0;
          this.wheelCooldownUntil = now + 470;
          this.flipToSpread(this.activeSpreadIndex - 1);
        }
      },
      { passive: false, signal }
    );

    // Touch horizontal swipe navigation for phones and tablets
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;

    this.viewport.addEventListener(
      'touchstart',
      (e: TouchEvent) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchStartTime = performance.now();
      },
      { passive: true, signal }
    );

    this.viewport.addEventListener(
      'touchend',
      (e: TouchEvent) => {
        if (e.changedTouches.length !== 1) return;
        const dt = performance.now() - touchStartTime;
        if (dt > 650) return;

        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;

        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.8) {
          const current = this.activeFlip
            ? this.activeFlip.toIndex
            : this.activeSpreadIndex;
          if (dx < 0) {
            this.flipToSpread(current + 1);
          } else {
            this.flipToSpread(current - 1);
          }
        }
      },
      { passive: true, signal }
    );

    // Clean up any mid-flip inline styles if viewport crosses stacked/spread breakpoint
    window.addEventListener(
      'resize',
      () => {
        if (this.activeFlip && isStackedView()) {
          cancelAnimationFrame(this.rafId);
          this.activeSpreadIndex = this.activeFlip.toIndex;
          this.activeFlip = null;
          this.clearAllFlipStyles();
          this.syncHUDAndRail();
        }
      },
      { passive: true, signal }
    );
  }
}

let activeEngine: Book2DFlipEngine | null = null;

export function initBookFlipEngine(): void {
  const viewport = document.getElementById('book-viewport');
  if (!viewport) {
    if (activeEngine) {
      activeEngine.destroy();
      activeEngine = null;
    }
    return;
  }

  if (viewport.dataset.flipInitialized === 'true') {
    return;
  }
  viewport.dataset.flipInitialized = 'true';

  if (activeEngine) {
    activeEngine.destroy();
  }
  activeEngine = new Book2DFlipEngine(viewport);
  activeEngine.init();
}

/**
 * Initializes the two-plate print-in text animation and pointer-reactive plate
 * misregistration on a single Book Article page (`/book/[category]/[slug]/`),
 * ported from `_fragments/assets/scripts/single.ts`.
 */
export function initBookSingleArticle(): void {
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

  if (!isReducedMotion() && isFinePointer()) {
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const tick = () => {
      x += (tx - x) * 0.1;
      y += (ty - y) * 0.1;
      main.style.setProperty('--px', x.toFixed(3));
      main.style.setProperty('--py', y.toFixed(3));
      raf =
        Math.abs(tx - x) + Math.abs(ty - y) > 0.002
          ? requestAnimationFrame(tick)
          : 0;
    };
    window.addEventListener('pointermove', (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 1.4;
      ty = (e.clientY / window.innerHeight - 0.5) * 1.4;
      if (!raf) raf = requestAnimationFrame(tick);
    });
  }
}
