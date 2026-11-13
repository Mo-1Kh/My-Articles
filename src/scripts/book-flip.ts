/**
 * src/scripts/book-flip.ts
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
  fromSheet: HTMLElement;
  toSheet: HTMLElement;
  aL: HTMLElement | null;
  aR: HTMLElement | null;
  bL: HTMLElement | null;
  bR: HTMLElement | null;
  halfW: number;
  fullH: number;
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

// 5.3 Cache matchMedia queries instead of parsing media query strings on every event
let mqlReducedMotion: MediaQueryList | null = null;
let mqlFinePointer: MediaQueryList | null = null;
let mqlStackedView: MediaQueryList | null = null;
let cachedReducedMotion = false;
let cachedFinePointer = true;
let cachedStackedView = false;

function ensureMediaQueryCache(): void {
  if (typeof window === 'undefined' || mqlReducedMotion) return;
  mqlReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  mqlFinePointer = window.matchMedia('(pointer: fine)');
  mqlStackedView = window.matchMedia(
    '(max-width: 960px), (max-aspect-ratio: 11/10)'
  );
  cachedReducedMotion = mqlReducedMotion.matches;
  cachedFinePointer = mqlFinePointer.matches;
  cachedStackedView = mqlStackedView.matches;
  mqlReducedMotion.addEventListener('change', (e) => {
    cachedReducedMotion = e.matches;
  });
  mqlFinePointer.addEventListener('change', (e) => {
    cachedFinePointer = e.matches;
  });
  mqlStackedView.addEventListener('change', (e) => {
    cachedStackedView = e.matches;
  });
}

const isReducedMotion = (): boolean => {
  ensureMediaQueryCache();
  return cachedReducedMotion;
};
const isFinePointer = (): boolean => {
  ensureMediaQueryCache();
  return cachedFinePointer;
};
const isStackedView = (): boolean => {
  ensureMediaQueryCache();
  return cachedStackedView;
};

interface VirtualDeckController {
  totalSpreads: number;
  idToSpreadIndex: Map<string, number>;
  getSpread: (spreadIdx: number) => HTMLElement | null;
  syncWindow: (centerIdx: number, extraIdx?: number) => boolean;
}

class Book2DFlipEngine {
  private viewport: HTMLElement;
  private seamOverlay: HTMLElement;
  private seamLine: HTMLElement;

  private activeSpreadIndex = 0;
  private activeFlip: ActiveFlip | null = null;
  private virtualDeck: VirtualDeckController | null = null;
  private pageHalvesCache = new WeakMap<
    HTMLElement,
    { pgL: HTMLElement | null; pgR: HTMLElement | null }
  >();
  private viewportWidth = 0;
  private viewportHeight = 0;
  private resizeObserver: ResizeObserver | null = null;
  private prevRailIndex = -1;
  private rafId = 0;
  private regRafId = 0;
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

    const rect = viewport.getBoundingClientRect();
    this.viewportWidth = rect.width;
    this.viewportHeight = rect.height;

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cr = entry.contentRect;
          if (cr.width > 0 && cr.height > 0) {
            this.viewportWidth = cr.width;
            this.viewportHeight = cr.height;
          }
        }
      });
      this.resizeObserver.observe(viewport);
    }
  }

  public init(): void {
    this.bindUIEvents();
    this.initPressPrintAndPlateRegistration();
    this.syncHUDAndRail();
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    cancelAnimationFrame(this.regRafId);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.abortController.abort();
    this.virtualDeck = null;
    this.activeFlip = null;
  }

  /**
   * Ported from `_fragments/assets/scripts/press.ts`:
   * 1. Enables `.js-press` and prints in the active spread's two ink plates (`.is-printed`).
   * 2. Lets the pointer push the ink plates (`.reg-in::before`, `.reg-in::after`, `.ink-lt`, `.ink-dk`)
   *    out of register via spring-damped `--px` and `--py` variables scoped directly to plate targets.
   */
  private initPressPrintAndPlateRegistration(): void {
    const sheets = this.getSheets();
    if (!sheets.length) return;

    if (!isReducedMotion()) {
      document.documentElement.classList.add('js-press');
      // Let the first paint happen unprinted so the two ink plates visibly roll and land on the sheet
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const initialSheet = this.getSheetForSpread(this.activeSpreadIndex);
          initialSheet?.classList.add('is-printed');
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
        this.regRafId =
          Math.abs(tx - x) + Math.abs(ty - y) > 0.002
            ? requestAnimationFrame(tick)
            : 0;
      };

      const kick = () => {
        if (!this.regRafId && plateTargets.length > 0) {
          this.regRafId = requestAnimationFrame(tick);
        }
      };

      const { signal } = this.abortController;
      window.addEventListener(
        'resize',
        () => {
          spreadRect = null;
        },
        { passive: true, signal }
      );

      this.viewport.addEventListener(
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
              spread.querySelectorAll<HTMLElement>('.reg-in, .ink-lt, .ink-dk')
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
      this.viewport.addEventListener(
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
  }

  public getActiveSpreadIndex(): number {
    return this.activeFlip ? this.activeFlip.toIndex : this.activeSpreadIndex;
  }

  public setVirtualDeck(
    controller: VirtualDeckController | null,
    initialSpreadIdx = 0
  ): void {
    this.virtualDeck = controller;
    this.setActiveSpreadIndex(initialSpreadIdx, controller?.totalSpreads);
  }

  public setActiveSpreadIndex(idx: number, expectedTotalSpreads?: number): void {
    const total = expectedTotalSpreads ?? this.getTotalSpreads();
    if (total <= 0) return;
    if (this.activeFlip) {
      cancelAnimationFrame(this.rafId);
      this.activeFlip = null;
    }
    this.activeSpreadIndex = Math.max(0, Math.min(idx, total - 1));
    this.virtualDeck?.syncWindow(this.activeSpreadIndex);
    this.clearAllFlipStyles();
    if (isReducedMotion()) {
      this.getSheets().forEach((s) => s.classList.add('is-printed'));
    } else {
      this.getSheetForSpread(this.activeSpreadIndex)?.classList.add('is-printed');
    }
    this.syncHUDAndRail(this.activeSpreadIndex, total);
  }

  public refreshSpreads(expectedTotalSpreads?: number): void {
    this.setActiveSpreadIndex(this.activeSpreadIndex, expectedTotalSpreads);
  }

  private getTotalSpreads(): number {
    if (this.virtualDeck) return this.virtualDeck.totalSpreads;
    return this.getSheets().length;
  }

  private getSheetForSpread(spreadIdx: number): HTMLElement | null {
    if (this.virtualDeck) return this.virtualDeck.getSpread(spreadIdx);
    const sheets = this.getSheets();
    return sheets[spreadIdx] || null;
  }

  private getSpreadIndexOfSheet(sheet: HTMLElement, fallbackIdx: number): number {
    const raw = sheet.dataset.spreadIndex;
    if (raw !== undefined) {
      const parsed = parseInt(raw, 10);
      if (!Number.isNaN(parsed)) return parsed;
    }
    return fallbackIdx;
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
    let cached = this.pageHalvesCache.get(sheet);
    if (!cached) {
      cached = {
        pgL: sheet.querySelector<HTMLElement>('.pg-l'),
        pgR: sheet.querySelector<HTMLElement>('.pg-r'),
      };
      this.pageHalvesCache.set(sheet, cached);
    }
    return cached;
  }

  private resetPageHalfStyles(pg: HTMLElement | null): void {
    if (!pg) return;
    pg.style.clipPath = '';
    pg.style.transformOrigin = '';
    pg.style.transform = '';
    pg.style.zIndex = '';
    pg.style.willChange = '';
    pg.classList.remove('is-peeled-flap');
  }

  private clearAllFlipStyles(): void {
    const sheets = this.getSheets();
    sheets.forEach((sheet, i) => {
      const idx = this.getSpreadIndexOfSheet(sheet, i);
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
   * using pre-cached element references and viewport dimensions (zero DOM queries or layout reads).
   */
  private apply2DFlipFrame(flip: ActiveFlip): void {
    const W = flip.halfW;
    const H = flip.fullH;
    if (W <= 0 || H <= 0) return;

    // Clamp progress slightly away from exact 0/1 during mid-animation frames
    const p = Math.max(0.001, Math.min(0.999, flip.progress));
    const u = 1 - p;

    // Center-of-edge horizontal flip:
    // The fold line stays vertical (alpha === 0) and sweeps straight
    // from the outer edge of the page to the center spine.
    const cx = W * u;
    const alpha = 0;

    const cosA = 1;
    const sinA = 0;

    if (flip.direction === 'next') {
      const { aR, bL } = flip;

      let seamIntersections: Point2D[] = [];
      if (aR) {
        const cFront = -cx;
        const clipFront = clipRectToHalfPlane(W, H, cosA, sinA, cFront);
        seamIntersections = clipFront.intersections;
        aR.style.clipPath = clipFront.polygonCss;
      }

      if (bL) {
        const cBack = -(W - cx);
        const clipBack = clipRectToHalfPlane(W, H, cosA, -sinA, cBack);
        bL.style.clipPath = clipBack.polygonCss;
        bL.style.transformOrigin = `${(W - cx).toFixed(2)}px ${(0.5 * H).toFixed(2)}px`;
        bL.style.transform = `translate3d(${(2 * cx).toFixed(2)}px, 0px, 0px) rotate(0rad)`;
      }

      this.updateSeamLine(seamIntersections, W, alpha);
    } else {
      const { bL, aR } = flip;

      let seamIntersections: Point2D[] = [];
      if (bL) {
        const cFront = W - cx;
        const clipFront = clipRectToHalfPlane(W, H, -cosA, sinA, cFront);
        seamIntersections = clipFront.intersections;
        bL.style.clipPath = clipFront.polygonCss;
      }

      if (aR) {
        const cBack = cx;
        const clipBack = clipRectToHalfPlane(W, H, -cosA, -sinA, cBack);
        aR.style.clipPath = clipBack.polygonCss;
        aR.style.transformOrigin = `${cx.toFixed(2)}px ${(0.5 * H).toFixed(2)}px`;
        aR.style.transform = `translate3d(${(-2 * cx).toFixed(2)}px, 0px, 0px) rotate(0rad)`;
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
      this.seamLine.style.height = '0px';
      return;
    }

    const p1 = intersections[0];
    const p2 = intersections[1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);

    if (len < 2) {
      this.seamLine.style.height = '0px';
      return;
    }

    const midX = offsetX + 0.5 * (p1.x + p2.x);
    const midY = 0.5 * (p1.y + p2.y);

    this.seamLine.style.height = `${len.toFixed(2)}px`;
    this.seamLine.style.transform = `translate3d(${(midX - 1).toFixed(2)}px, ${(midY - 0.5 * len).toFixed(2)}px, 0px) rotate(${angleRad.toFixed(5)}rad)`;
  }

  /**
   * Starts a 2D page flip from the current spread to `targetIndex`.
   */
  public flipToSpread(targetIndex: number, durationMs = 450): void {
    const total = this.getTotalSpreads();
    if (targetIndex < 0 || targetIndex >= total) return;
    if (targetIndex === this.activeSpreadIndex && !this.activeFlip) return;

    const stacked = isStackedView();

    if (isReducedMotion() || stacked) {
      this.activeSpreadIndex = targetIndex;
      const mountedNew = this.virtualDeck?.syncWindow(targetIndex) ?? false;
      this.getSheetForSpread(targetIndex)?.classList.add('is-printed');
      this.clearAllFlipStyles();
      this.syncHUDAndRail();
      if (mountedNew) {
        window.dispatchEvent(new CustomEvent('book:paginated'));
      }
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
      this.virtualDeck?.syncWindow(this.activeSpreadIndex);
      this.clearAllFlipStyles();
      if (targetIndex === this.activeSpreadIndex) {
        this.syncHUDAndRail();
        return;
      }
    }

    let fromSheet = this.getSheetForSpread(this.activeSpreadIndex);
    let toSheet = this.getSheetForSpread(targetIndex);
    if (
      !fromSheet ||
      !toSheet ||
      !fromSheet.isConnected ||
      !toSheet.isConnected
    ) {
      // Target spread is outside the pre-mounted [active-1, active, active+1] window (e.g. pagerail jump)
      this.virtualDeck?.syncWindow(targetIndex, this.activeSpreadIndex);
      fromSheet = this.getSheetForSpread(this.activeSpreadIndex);
      toSheet = this.getSheetForSpread(targetIndex);
      if (
        !fromSheet ||
        !toSheet ||
        !fromSheet.isConnected ||
        !toSheet.isConnected
      ) {
        return;
      }
    }

    const direction: FlipDirection =
      targetIndex > this.activeSpreadIndex ? 'next' : 'prev';

    // Set sheet participation classes and ARIA states ONCE at flip start
    const sheets = this.getSheets();
    for (let i = 0; i < sheets.length; i++) {
      const sheet = sheets[i];
      const participating = sheet === fromSheet || sheet === toSheet;
      sheet.classList.toggle('is-flipping', participating);
      sheet.classList.remove('is-active');
      sheet.setAttribute('aria-hidden', participating ? 'false' : 'true');
    }

    const fromHalves = this.getPageHalves(fromSheet);
    const toHalves = this.getPageHalves(toSheet);

    const aL = direction === 'next' ? fromHalves.pgL : toHalves.pgL;
    const aR = direction === 'next' ? fromHalves.pgR : toHalves.pgR;
    const bL = direction === 'next' ? toHalves.pgL : fromHalves.pgL;
    const bR = direction === 'next' ? toHalves.pgR : fromHalves.pgR;

    // Set static z-index, classes, and compositor hints ONCE at flip start
    if (direction === 'next') {
      if (aL) {
        this.resetPageHalfStyles(aL);
        aL.style.zIndex = '10';
      }
      if (bR) {
        this.resetPageHalfStyles(bR);
        bR.style.zIndex = '10';
      }
      if (aR) {
        aR.style.zIndex = '20';
        aR.style.transform = 'none';
        aR.style.transformOrigin = '';
        aR.style.willChange = 'clip-path';
        aR.classList.remove('is-peeled-flap');
      }
      if (bL) {
        bL.style.zIndex = '30';
        bL.style.willChange = 'transform, clip-path';
        bL.classList.add('is-peeled-flap');
      }
    } else {
      if (bR) {
        this.resetPageHalfStyles(bR);
        bR.style.zIndex = '10';
      }
      if (aL) {
        this.resetPageHalfStyles(aL);
        aL.style.zIndex = '10';
      }
      if (bL) {
        bL.style.zIndex = '20';
        bL.style.transform = 'none';
        bL.style.transformOrigin = '';
        bL.style.willChange = 'clip-path';
        bL.classList.remove('is-peeled-flap');
      }
      if (aR) {
        aR.style.zIndex = '30';
        aR.style.willChange = 'transform, clip-path';
        aR.classList.add('is-peeled-flap');
      }
    }

    this.seamOverlay.classList.add('is-active');

    let vw = this.viewportWidth;
    let vh = this.viewportHeight;
    if (vw <= 0 || vh <= 0) {
      const rect = this.viewport.getBoundingClientRect();
      vw = rect.width;
      vh = rect.height;
      this.viewportWidth = vw;
      this.viewportHeight = vh;
    }

    // Trigger the two-plate print-in animation on the incoming spread
    toSheet.classList.add('is-printed');

    this.activeFlip = {
      fromIndex: this.activeSpreadIndex,
      toIndex: targetIndex,
      direction,
      progress: 0,
      startTime: performance.now(),
      durationMs,
      fromSheet,
      toSheet,
      aL,
      aR,
      bL,
      bR,
      halfW: vw * 0.5,
      fullH: vh,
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
      this.virtualDeck?.syncWindow(this.activeSpreadIndex);
      this.clearAllFlipStyles();
      this.syncHUDAndRail();
      window.dispatchEvent(new CustomEvent('book:paginated'));
    }
  };

  private syncHUDAndRail(
    displayIndex = this.activeSpreadIndex,
    expectedTotalSpreads?: number
  ): void {
    const totalSpreads = expectedTotalSpreads ?? this.getTotalSpreads();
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

    const progressBar = document.getElementById('reading-progress');
    if (
      progressBar &&
      this.viewport.dataset.articleBook === 'true' &&
      !isStackedView()
    ) {
      const pct =
        totalSpreads <= 1
          ? 100
          : Math.round(((displayIndex + 1) / totalSpreads) * 100);
      progressBar.style.transform = 'none';
      progressBar.style.animation = 'none';
      progressBar.style.width = `${pct}%`;
      progressBar.setAttribute('aria-valuenow', String(pct));
    }

    const rail = document.getElementById('book-pagerail');
    if (rail) {
      if (rail.children.length !== totalSpreads) {
        rail.textContent = '';
        const railFrag = document.createDocumentFragment();
        for (let idx = 0; idx < totalSpreads; idx++) {
          const pL = idx * 2 + 1;
          const pR = idx * 2 + 2;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pagerail-btn';
          btn.setAttribute(
            'aria-current',
            idx === displayIndex ? 'true' : 'false'
          );
          btn.setAttribute('aria-label', `Flip to Pages ${pL}–${pR}`);
          btn.innerHTML = `<span class="pagerail-label">${pL}–${pR}</span><span class="pagerail-tick"></span>`;
          btn.addEventListener('click', () => this.flipToSpread(idx), {
            signal: this.abortController.signal,
          });
          railFrag.appendChild(btn);
        }
        rail.appendChild(railFrag);
        this.prevRailIndex = displayIndex;
        this.syncRailOffset(rail, displayIndex, true);
      } else if (this.prevRailIndex !== displayIndex) {
        const btns = rail.children;
        if (this.prevRailIndex >= 0 && this.prevRailIndex < btns.length) {
          btns[this.prevRailIndex].setAttribute('aria-current', 'false');
        }
        if (displayIndex >= 0 && displayIndex < btns.length) {
          btns[displayIndex].setAttribute('aria-current', 'true');
        }
        this.prevRailIndex = displayIndex;
        this.syncRailOffset(rail, displayIndex, false);
      }
    }
  }

  private syncRailOffset(
    rail: HTMLElement,
    displayIndex: number,
    immediate: boolean
  ): void {
    const activeBtn = rail.children[displayIndex] as HTMLElement | undefined;
    if (!activeBtn) return;
    const btnH = activeBtn.offsetHeight;
    if (btnH <= 0) return;
    const activeCenter = activeBtn.offsetTop + btnH * 0.5;
    if (immediate) {
      rail.style.transition = 'none';
      rail.style.setProperty('--rail-y', `${-activeCenter}px`);
      requestAnimationFrame(() => {
        rail.style.transition = '';
      });
    } else {
      rail.style.setProperty('--rail-y', `${-activeCenter}px`);
    }
  }

  private flipToHashTarget(hash: string, durationMs = 450): boolean {
    if (!hash || !hash.startsWith('#') || hash.length < 2) return false;
    const rawId = decodeURIComponent(hash.slice(1));
    const mappedIdx = this.virtualDeck?.idToSpreadIndex.get(rawId);
    if (mappedIdx !== undefined) {
      this.flipToSpread(mappedIdx, durationMs);
      return true;
    }
    const targetEl = document.getElementById(rawId);
    if (!targetEl) return false;
    const sheet = targetEl.closest<HTMLElement>('.sheet');
    if (!sheet) return false;
    const sheets = this.getSheets();
    const targetSpreadIdx = this.getSpreadIndexOfSheet(
      sheet,
      sheets.indexOf(sheet)
    );
    if (targetSpreadIdx === -1) return false;
    this.flipToSpread(targetSpreadIdx, durationMs);
    return true;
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
        if (document.querySelector('dialog[open]')) return;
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
          return;
        }

        const hashLink = target.closest<HTMLAnchorElement>('a[href^="#"]');
        if (hashLink && this.viewport.contains(hashLink)) {
          const href = hashLink.getAttribute('href') || '';
          if (this.flipToHashTarget(href)) {
            history.replaceState(null, '', href);
          }
        }
      },
      { signal }
    );

    if (window.location.hash) {
      this.flipToHashTarget(window.location.hash, 0);
    }

    window.addEventListener(
      'keydown',
      (e) => {
        if (document.querySelector('dialog[open]')) return;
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

    this.viewport.addEventListener(
      'wheel',
      (e: WheelEvent) => {
        if (isStackedView() || document.querySelector('dialog[open]')) return;

        // Allow native horizontal scrolling inside overflowing code blocks or tables
        const target = e.target as HTMLElement | null;
        const scrollable = target?.closest<HTMLElement>('pre, .table-wrapper');
        if (scrollable && scrollable.scrollWidth > scrollable.clientWidth) {
          const dx =
            Math.abs(e.deltaX) >= Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          if (
            (dx < 0 && scrollable.scrollLeft > 0) ||
            (dx > 0 &&
              scrollable.scrollLeft + scrollable.clientWidth <
                scrollable.scrollWidth - 1)
          ) {
            return;
          }
        }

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
        if (document.querySelector('dialog[open]')) return;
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
        if (document.querySelector('dialog[open]')) return;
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
        const rail = document.getElementById('book-pagerail');
        if (rail) {
          this.syncRailOffset(rail, this.getActiveSpreadIndex(), true);
        }
      },
      { passive: true, signal }
    );
  }
}

let activeEngine: Book2DFlipEngine | null = null;
let paginationAbort: AbortController | null = null;
let beforeSwapBound = false;

export function destroyBookLifecycle(): void {
  if (paginationAbort) {
    paginationAbort.abort();
    paginationAbort = null;
  }
  if (activeEngine) {
    activeEngine.destroy();
    activeEngine = null;
  }
}

if (typeof document !== 'undefined' && !beforeSwapBound) {
  beforeSwapBound = true;
  document.addEventListener('astro:before-swap', destroyBookLifecycle);
}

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

const ARTICLE_INK_PAIRS: [string, string][] = [
  ['yellow', 'blue'],
  ['yellow', 'red'],
  ['blue', 'black'],
  ['red', 'black'],
];

const ARTICLE_OFFSETS = [
  { mx: '1.55px', my: '-1.15px' },
  { mx: '-1.45px', my: '1.20px' },
  { mx: '1.30px', my: '1.35px' },
  { mx: '-1.50px', my: '-1.10px' },
];

function isHeadingElement(el: Element | null | undefined): boolean {
  if (!el) return false;
  return /^H[1-6]$/.test(el.tagName);
}

function isCodeBlockElement(el: Element | null | undefined): boolean {
  if (!el) return false;
  return (
    el.classList.contains('code-block-container') ||
    (el.tagName === 'PRE' && !el.classList.contains('mermaid'))
  );
}

function getBlockTopMarginEm(el: HTMLElement): number {
  const tag = el.tagName;
  if (tag === 'P' || tag === 'UL' || tag === 'OL') return 0;
  if (tag === 'H2') return 0.82 * 1.24;
  if (tag === 'H3') return 0.82 * 1.04;
  if (tag === 'H4' || tag === 'H5' || tag === 'H6') return 0.82;
  if (tag === 'HR') return 0.9;
  if (tag === 'FIGURE') return 0.62;
  if (el.classList.contains('katex-display')) return 0.48;
  return 0.65;
}

function getBlockBottomMarginEm(el: HTMLElement): number {
  const tag = el.tagName;
  if (tag === 'H2') return 0.32 * 1.24;
  if (tag === 'H3') return 0.32 * 1.04;
  if (tag === 'H4' || tag === 'H5' || tag === 'H6') return 0.32;
  if (tag === 'HR') return 0.9;
  if (tag === 'FIGURE') return 0.62;
  if (el.classList.contains('katex-display')) return 0.48;
  return 0.65;
}

/**
 * Unwraps `<section class="footnotes">` into a standalone `<h2>` heading
 * and `<ol class="footnotes-list">` so orphan-heading rescue and list item
 * splitting work identically on footnotes as on regular sections.
 * Moves live elements directly instead of deep-cloning every block.
 */
function normalizeRawArticleBlocks(rawChildren: Element[]): HTMLElement[] {
  const normalized: HTMLElement[] = [];
  let skippedLeadingH1 = false;

  for (const child of rawChildren) {
    if (!(child instanceof HTMLElement)) continue;
    if (child.tagName === 'H1') {
      if (!skippedLeadingH1 && normalized.length === 0) {
        skippedLeadingH1 = true;
        child.remove();
        continue;
      }
      const h2 = document.createElement('h2');
      if (child.id) h2.id = child.id;
      h2.innerHTML = child.innerHTML;
      h2.querySelectorAll<HTMLElement>('.heading-anchor').forEach((a) => a.remove());
      child.remove();
      normalized.push(h2);
      continue;
    }

    if (
      child.tagName === 'SECTION' &&
      child.classList.contains('footnotes')
    ) {
      const existingHeading = child.querySelector<HTMLElement>(
        'h2, h3, #footnote-label'
      );
      const heading = document.createElement('h2');
      heading.id = existingHeading?.id || 'footnote-label';
      const rawText = (existingHeading?.textContent || 'Footnotes')
        .replace(/#+$/, '')
        .trim();
      heading.textContent = rawText || 'Footnotes';
      normalized.push(heading);

      const ol = child.querySelector<HTMLOListElement>('ol');
      if (ol) {
        ol.remove();
        ol.classList.add('footnotes-list');
        normalized.push(ol);
      }
      child.remove();
      continue;
    }

    normalized.push(child);
  }

  for (let i = 0; i < normalized.length; i++) {
    normalized[i].dataset.masterIdx = String(i);
  }

  return normalized;
}

type SubSliceSpec =
  | { k: 'seg'; i: number }
  | { k: 'p'; i: number; s: number; e: number; h: boolean; t: boolean }
  | { k: 'c'; i: number; s: number; e: number; c: boolean }
  | { k: 't'; i: number; s: number; e: number; c: boolean }
  | { k: 'box'; i: number; c: boolean; items: SubSliceSpec[] };

type SplitNodeDescriptor =
  | number
  | { k: 'c' | 't'; b: number; s: number; e: number; c: boolean }
  | { k: 'p'; b: number; s: number; e: number; h: boolean; t: boolean }
  | { k: 'box'; b: number; c: boolean; items: SubSliceSpec[] };

interface CodeMeasureCache {
  lineSpans: HTMLElement[];
  lineTops: number[];
  lineBottoms: number[];
  shellOverhead: number;
}

interface TableMeasureCache {
  rows: HTMLTableRowElement[];
  rowTops: number[];
  rowBottoms: number[];
  headOverhead: number;
  botOverhead: number;
}

interface ParagraphToken {
  kind: 'text' | 'node';
  text?: string;
  textNode?: Text;
  startOffset?: number;
  endOffset?: number;
  node?: Node;
  hasInk: boolean;
}

interface TokenSequenceMeasureCache {
  tokens: ParagraphToken[];
  top: number;
  bottom: number;
  range: Range;
}

type FlowSegment =
  | { kind: 'el'; el: HTMLElement }
  | { kind: 'inline'; nodes: ChildNode[] };

interface FlowContainerMeta {
  segments: FlowSegment[];
  segRects: (DOMRect | null)[];
  isCallout: boolean;
  calloutTitleEl: HTMLElement | null;
  calloutContentEl: HTMLElement | null;
  boxRect: DOMRect;
  padTopBorder: number;
  padBotBorder: number;
}

interface PaginationMeasureCtx {
  codeMap: WeakMap<HTMLElement, CodeMeasureCache>;
  tableMap: WeakMap<HTMLElement, TableMeasureCache>;
  tokenKeyMap: WeakMap<object, TokenSequenceMeasureCache>;
  flowMap: WeakMap<HTMLElement, FlowContainerMeta>;
  inlineKeyMap: WeakMap<FlowSegment, object>;
}

function createMeasureCtx(): PaginationMeasureCtx {
  return {
    codeMap: new WeakMap(),
    tableMap: new WeakMap(),
    tokenKeyMap: new WeakMap(),
    flowMap: new WeakMap(),
    inlineKeyMap: new WeakMap(),
  };
}

interface MeasuredSplitStep {
  fittingEl: HTMLElement;
  fitHeight: number;
  nextCursor: number[];
  isComplete: boolean;
  descriptor: SplitNodeDescriptor;
}

interface SubSplitResult {
  spec: SubSliceSpec;
  fittingFrag: HTMLElement | DocumentFragment;
  fitHeight: number;
  nextCursor: number[];
  isComplete: boolean;
}

const FLOW_BLOCK_TAGS = new Set([
  'P',
  'UL',
  'OL',
  'LI',
  'DIV',
  'PRE',
  'BLOCKQUOTE',
  'TABLE',
  'HR',
  'FIGURE',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'SECTION',
]);

function isFlowBlockChild(node: ChildNode): node is HTMLElement {
  if (!(node instanceof HTMLElement)) return false;
  return FLOW_BLOCK_TAGS.has(node.tagName) || node.classList.contains('katex-display');
}

function isBoxSplittable(el: HTMLElement): boolean {
  const tag = el.tagName;
  return (
    tag === 'UL' ||
    tag === 'OL' ||
    tag === 'LI' ||
    tag === 'BLOCKQUOTE' ||
    el.classList.contains('callout')
  );
}

function extractFlowSegments(el: HTMLElement): {
  segments: FlowSegment[];
  isCallout: boolean;
  calloutTitleEl: HTMLElement | null;
  calloutContentEl: HTMLElement | null;
} {
  const tag = el.tagName;
  if (tag === 'UL' || tag === 'OL') {
    const segments: FlowSegment[] = [];
    for (const child of Array.from(el.children)) {
      if (child instanceof HTMLElement) segments.push({ kind: 'el', el: child });
    }
    return { segments, isCallout: false, calloutTitleEl: null, calloutContentEl: null };
  }

  const isCallout = el.classList.contains('callout');
  const calloutTitleEl = isCallout
    ? el.querySelector<HTMLElement>(':scope > .callout-title')
    : null;
  const calloutContentEl = isCallout
    ? el.querySelector<HTMLElement>(':scope > .callout-content')
    : null;
  const sourceEl = calloutContentEl || el;

  const segments: FlowSegment[] = [];
  let inlineBuf: ChildNode[] = [];
  const flushInline = () => {
    if (inlineBuf.length === 0) return;
    const hasMeaningful = inlineBuf.some(
      (n) => n.nodeType !== Node.TEXT_NODE || (n.textContent && /\S/.test(n.textContent))
    );
    if (hasMeaningful) {
      segments.push({ kind: 'inline', nodes: inlineBuf });
    }
    inlineBuf = [];
  };

  for (const child of Array.from(sourceEl.childNodes)) {
    if (isCallout && !calloutContentEl && child === calloutTitleEl) continue;
    if (isFlowBlockChild(child)) {
      flushInline();
      segments.push({ kind: 'el', el: child });
    } else {
      inlineBuf.push(child);
    }
  }
  flushInline();

  return { segments, isCallout, calloutTitleEl, calloutContentEl };
}

function getFlowContainerMeta(
  el: HTMLElement,
  ctx: PaginationMeasureCtx
): FlowContainerMeta {
  let meta = ctx.flowMap.get(el);
  if (meta) return meta;
  const { segments, isCallout, calloutTitleEl, calloutContentEl } =
    extractFlowSegments(el);
  const cs = window.getComputedStyle(el);
  let padTopBorder =
    (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.borderTopWidth) || 0);
  let padBotBorder =
    (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  if (calloutContentEl) {
    const csContent = window.getComputedStyle(calloutContentEl);
    padTopBorder += parseFloat(csContent.paddingTop) || 0;
    padBotBorder += parseFloat(csContent.paddingBottom) || 0;
  }
  meta = {
    segments,
    segRects: new Array<DOMRect | null>(segments.length).fill(null),
    isCallout,
    calloutTitleEl,
    calloutContentEl,
    boxRect: el.getBoundingClientRect(),
    padTopBorder,
    padBotBorder,
  };
  ctx.flowMap.set(el, meta);
  return meta;
}

function getSegRect(meta: FlowContainerMeta, idx: number): DOMRect {
  const existing = meta.segRects[idx];
  if (existing) return existing;
  const seg = meta.segments[idx];
  let rect: DOMRect;
  if (seg.kind === 'el') {
    rect = seg.el.getBoundingClientRect();
  } else {
    const range = document.createRange();
    range.setStartBefore(seg.nodes[0]);
    range.setEndAfter(seg.nodes[seg.nodes.length - 1]);
    rect = range.getBoundingClientRect();
  }
  meta.segRects[idx] = rect;
  return rect;
}

function getCodeMeasureCache(
  containerEl: HTMLElement,
  ctx: PaginationMeasureCtx
): CodeMeasureCache | null {
  let cached = ctx.codeMap.get(containerEl);
  if (cached) return cached;
  const codeEl = containerEl.querySelector<HTMLElement>('pre.astro-code code, code');
  if (!codeEl) return null;
  const lineSpans = Array.from(
    codeEl.querySelectorAll<HTMLElement>(':scope > .line')
  );
  if (lineSpans.length < 2) return null;

  const lineTops = new Array<number>(lineSpans.length);
  const lineBottoms = new Array<number>(lineSpans.length);
  for (let i = 0; i < lineSpans.length; i++) {
    const r = lineSpans[i].getBoundingClientRect();
    lineTops[i] = r.top;
    lineBottoms[i] = r.bottom;
  }
  const boxRect = containerEl.getBoundingClientRect();
  const totalLinesH = lineBottoms[lineSpans.length - 1] - lineTops[0];
  const shellOverhead = Math.max(20, boxRect.height - totalLinesH);

  cached = {
    lineSpans,
    lineTops,
    lineBottoms,
    shellOverhead,
  };
  ctx.codeMap.set(containerEl, cached);
  return cached;
}

function buildCodeSlice(
  containerEl: HTMLElement,
  lineSpans: HTMLElement[],
  startLine: number,
  endLine: number,
  isContinuation: boolean
): HTMLElement {
  const clone = containerEl.cloneNode(false) as HTMLElement;
  if (isContinuation) clone.removeAttribute('id');

  const origHeader = containerEl.querySelector<HTMLElement>('.code-block-header');
  if (origHeader) {
    const headerClone = origHeader.cloneNode(true) as HTMLElement;
    if (isContinuation) {
      const langLabel = headerClone.querySelector<HTMLElement>('.code-lang-label');
      if (langLabel && !langLabel.textContent?.includes('(cont.)')) {
        langLabel.textContent = `${langLabel.textContent.trim()} (cont.)`;
      }
    }
    clone.appendChild(headerClone);
  }

  const origPre = containerEl.matches('pre')
    ? containerEl
    : containerEl.querySelector<HTMLElement>('pre.astro-code, pre');
  const origCode = origPre?.querySelector<HTMLElement>('code');
  if (origPre && origCode) {
    const preClone =
      origPre === containerEl ? null : (origPre.cloneNode(false) as HTMLElement);
    const codeClone = origCode.cloneNode(false) as HTMLElement;
    const frag = document.createDocumentFragment();
    for (let i = startLine; i <= endLine; i++) {
      if (!lineSpans[i]) continue;
      if (i > startLine) frag.appendChild(document.createTextNode('\n'));
      frag.appendChild(lineSpans[i].cloneNode(true));
    }
    codeClone.appendChild(frag);
    if (preClone) {
      preClone.appendChild(codeClone);
      clone.appendChild(preClone);
    } else {
      clone.appendChild(codeClone);
    }
  }

  return clone;
}

function splitCodeCoreMeasured(
  containerEl: HTMLElement,
  startLine: number,
  availableHeight: number,
  botMarginPx: number,
  ctx: PaginationMeasureCtx
): {
  fittingEl: HTMLElement;
  fitHeight: number;
  nextLine: number;
  endLine: number;
  isCont: boolean;
  isComplete: boolean;
} | null {
  if (!isCodeBlockElement(containerEl)) return null;
  const cache = getCodeMeasureCache(containerEl, ctx);
  if (!cache) return null;

  const { lineSpans, lineTops, lineBottoms, shellOverhead } = cache;
  const total = lineSpans.length;
  if (startLine >= total) return null;

  const baseTop = lineTops[startLine];
  const isCont = startLine > 0;
  const fullRemainingH = shellOverhead + (lineBottoms[total - 1] - baseTop);

  if (!Number.isFinite(availableHeight) || (isCont && fullRemainingH + botMarginPx <= availableHeight)) {
    const restContainer = buildCodeSlice(
      containerEl,
      lineSpans,
      startLine,
      total - 1,
      isCont
    );
    return {
      fittingEl: restContainer,
      fitHeight: fullRemainingH,
      nextLine: total,
      endLine: total - 1,
      isCont,
      isComplete: true,
    };
  }

  const maxLinesH = availableHeight - shellOverhead - botMarginPx;
  if (maxLinesH <= 0) return null;

  let lo = startLine;
  let hi = total - 1;
  let bestEnd = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineBottoms[mid] - baseTop <= maxLinesH) {
      bestEnd = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (bestEnd < startLine) return null;
  let fitLines = bestEnd - startLine + 1;
  if (fitLines < 2) return null;

  const remainingLines = total - (bestEnd + 1);
  if (remainingLines === 1 && fitLines >= 3) {
    bestEnd--;
    fitLines--;
  }

  const sliceContainer = buildCodeSlice(
    containerEl,
    lineSpans,
    startLine,
    bestEnd,
    isCont
  );
  const nextLine = bestEnd + 1;
  return {
    fittingEl: sliceContainer,
    fitHeight: shellOverhead + (lineBottoms[bestEnd] - baseTop),
    nextLine,
    endLine: bestEnd,
    isCont,
    isComplete: nextLine >= total,
  };
}

function getTableMeasureCache(
  tableEl: HTMLElement,
  ctx: PaginationMeasureCtx
): TableMeasureCache | null {
  let cached = ctx.tableMap.get(tableEl);
  if (cached) return cached;
  const tbody = tableEl.querySelector<HTMLTableSectionElement>('tbody');
  if (!tbody) return null;
  const rows = Array.from(
    tbody.querySelectorAll<HTMLTableRowElement>(':scope > tr')
  );
  if (rows.length < 2) return null;

  const rowTops = new Array<number>(rows.length);
  const rowBottoms = new Array<number>(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i].getBoundingClientRect();
    rowTops[i] = r.top;
    rowBottoms[i] = r.bottom;
  }
  const tRect = tableEl.getBoundingClientRect();
  const headOverhead = Math.max(0, rowTops[0] - tRect.top);
  const botOverhead = Math.max(0, tRect.bottom - rowBottoms[rows.length - 1]);

  cached = {
    rows,
    rowTops,
    rowBottoms,
    headOverhead,
    botOverhead,
  };
  ctx.tableMap.set(tableEl, cached);
  return cached;
}

function buildTableSlice(
  tableEl: HTMLElement,
  rows: HTMLTableRowElement[],
  startRow: number,
  endRow: number,
  isContinuation: boolean
): HTMLElement {
  const clone = tableEl.cloneNode(false) as HTMLElement;
  if (isContinuation) clone.removeAttribute('id');

  const thead = tableEl.querySelector('thead');
  if (thead) clone.appendChild(thead.cloneNode(true));

  const origTbody = tableEl.querySelector('tbody');
  const tbodyClone = origTbody
    ? (origTbody.cloneNode(false) as HTMLTableSectionElement)
    : document.createElement('tbody');
  const frag = document.createDocumentFragment();
  for (let i = startRow; i <= endRow; i++) {
    if (rows[i]) frag.appendChild(rows[i].cloneNode(true));
  }
  tbodyClone.appendChild(frag);
  clone.appendChild(tbodyClone);
  return clone;
}

function splitTableCoreMeasured(
  tableEl: HTMLElement,
  startRow: number,
  availableHeight: number,
  ctx: PaginationMeasureCtx
): {
  fittingEl: HTMLElement;
  fitHeight: number;
  nextRow: number;
  endRow: number;
  isCont: boolean;
  isComplete: boolean;
} | null {
  if (tableEl.tagName !== 'TABLE') return null;
  const cache = getTableMeasureCache(tableEl, ctx);
  if (!cache) return null;

  const { rows, rowTops, rowBottoms, headOverhead, botOverhead } = cache;
  const total = rows.length;
  if (startRow >= total) return null;

  const isCont = startRow > 0;
  const shellOverhead = headOverhead + botOverhead;
  const baseTop = rowTops[startRow];
  const fullRemainingH = shellOverhead + (rowBottoms[total - 1] - baseTop);

  if (!Number.isFinite(availableHeight) || (isCont && fullRemainingH <= availableHeight)) {
    const restTable = buildTableSlice(
      tableEl,
      rows,
      startRow,
      total - 1,
      isCont
    );
    return {
      fittingEl: restTable,
      fitHeight: fullRemainingH,
      nextRow: total,
      endRow: total - 1,
      isCont,
      isComplete: true,
    };
  }

  const maxRowsH = availableHeight - shellOverhead;
  if (maxRowsH <= 0) return null;

  let lo = startRow;
  let hi = total - 1;
  let bestEnd = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (rowBottoms[mid] - baseTop <= maxRowsH) {
      bestEnd = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (bestEnd < startRow) return null;

  const sliceTable = buildTableSlice(
    tableEl,
    rows,
    startRow,
    bestEnd,
    isCont
  );
  const nextRow = bestEnd + 1;
  return {
    fittingEl: sliceTable,
    fitHeight: shellOverhead + (rowBottoms[bestEnd] - baseTop),
    nextRow,
    endRow: bestEnd,
    isCont,
    isComplete: nextRow >= total,
  };
}

function tokenizeNodes(nodes: ChildNode[]): ParagraphToken[] {
  const tokens: ParagraphToken[] = [];
  for (const child of nodes) {
    if (child.nodeType === Node.TEXT_NODE) {
      const textNode = child as Text;
      const raw = textNode.data || '';
      const regex = /\S+\s*|\s+/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(raw)) !== null) {
        tokens.push({
          kind: 'text',
          text: match[0],
          textNode,
          startOffset: match.index,
          endOffset: match.index + match[0].length,
          hasInk: /\S/.test(match[0]),
        });
      }
    } else {
      tokens.push({
        kind: 'node',
        node: child,
        hasInk: true,
      });
    }
  }
  return tokens;
}

function containsUnbreakableInlineMedia(nodeList: ChildNode[]): boolean {
  for (const n of nodeList) {
    if (n instanceof Element) {
      if (
        n.matches('img, svg, video, iframe, .katex-display') ||
        n.querySelector('img, svg, video, iframe, .katex-display')
      ) {
        return true;
      }
    }
  }
  return false;
}

function getTokenSequenceMeasureCache(
  keyObj: object,
  nodes: ChildNode[],
  ctx: PaginationMeasureCtx
): TokenSequenceMeasureCache | null {
  let cached = ctx.tokenKeyMap.get(keyObj);
  if (cached) return cached;
  if (nodes.length === 0 || containsUnbreakableInlineMedia(nodes)) return null;

  const tokens = tokenizeNodes(nodes);
  const inkCount = tokens.reduce((acc, t) => acc + (t.hasInk ? 1 : 0), 0);
  if (inkCount < 4) return null;

  const range = document.createRange();
  range.setStartBefore(nodes[0]);
  range.setEndAfter(nodes[nodes.length - 1]);
  const rect = range.getBoundingClientRect();

  cached = {
    tokens,
    top: rect.top,
    bottom: rect.bottom,
    range,
  };
  ctx.tokenKeyMap.set(keyObj, cached);
  return cached;
}

function setRangeEndAtToken(range: Range, tok: ParagraphToken): void {
  if (tok.kind === 'text' && tok.textNode && tok.endOffset !== undefined) {
    range.setEnd(tok.textNode, tok.endOffset);
  } else if (tok.node) {
    range.setEndAfter(tok.node);
  }
}

function setRangeStartAtToken(range: Range, tok: ParagraphToken): void {
  if (tok.kind === 'text' && tok.textNode && tok.startOffset !== undefined) {
    range.setStart(tok.textNode, tok.startOffset);
  } else if (tok.node) {
    range.setStartBefore(tok.node);
  }
}

function buildFragmentFromTokens(
  tokens: ParagraphToken[],
  startIdx: number,
  endIdx: number,
  isHead: boolean,
  isTail: boolean
): DocumentFragment {
  const frag = document.createDocumentFragment();
  let textBuf = '';
  const flushText = () => {
    if (textBuf) {
      frag.appendChild(document.createTextNode(textBuf));
      textBuf = '';
    }
  };

  for (let i = startIdx; i < endIdx; i++) {
    const tok = tokens[i];
    if (!tok) continue;
    if (tok.kind === 'text') {
      textBuf += tok.text!;
    } else if (tok.node) {
      flushText();
      frag.appendChild(tok.node.cloneNode(true));
    }
  }
  flushText();

  if (
    isHead &&
    frag.firstChild &&
    frag.firstChild.nodeType === Node.TEXT_NODE &&
    frag.firstChild.textContent
  ) {
    frag.firstChild.textContent = frag.firstChild.textContent.replace(/^\s+/, '');
  }
  if (
    isTail &&
    frag.lastChild &&
    frag.lastChild.nodeType === Node.TEXT_NODE &&
    frag.lastChild.textContent
  ) {
    frag.lastChild.textContent = frag.lastChild.textContent.replace(/\s+$/, '');
  }

  return frag;
}

function buildParagraphElementSlice(
  pEl: HTMLElement,
  tokens: ParagraphToken[],
  startIdx: number,
  endIdx: number,
  isHead: boolean,
  isTail: boolean
): HTMLElement {
  const clone = pEl.cloneNode(false) as HTMLElement;
  if (isHead) {
    clone.removeAttribute('id');
    clone.classList.add('is-split-head');
  }
  if (isTail) {
    clone.classList.add('is-split-tail');
  }
  clone.appendChild(
    buildFragmentFromTokens(tokens, startIdx, endIdx, isHead, isTail)
  );
  return clone;
}

function splitTokenSequenceMeasured(
  keyObj: object,
  nodes: ChildNode[],
  startToken: number,
  availableHeight: number,
  lineH: number,
  allowSingleLineOrphan: boolean,
  ctx: PaginationMeasureCtx
): {
  tokens: ParagraphToken[];
  startIdx: number;
  endIdx: number;
  isHead: boolean;
  isTail: boolean;
  fitHeight: number;
  isComplete: boolean;
} | null {
  if (
    Number.isFinite(availableHeight) &&
    availableHeight < lineH * 0.9 &&
    !allowSingleLineOrphan
  ) {
    return null;
  }

  const cache = getTokenSequenceMeasureCache(keyObj, nodes, ctx);
  if (!cache) return null;

  const { tokens, top: wholeTop, bottom: wholeBottom, range } = cache;
  const total = tokens.length;

  let effStart = startToken;
  while (effStart < total && !tokens[effStart].hasInk) {
    effStart++;
  }
  if (effStart >= total) return null;

  let baseTop = wholeTop;
  if (effStart > 0) {
    setRangeStartAtToken(range, tokens[effStart]);
    setRangeEndAtToken(range, tokens[effStart]);
    const r = range.getBoundingClientRect();
    if (r.height > 0 || r.top > 0) baseTop = r.top;
  } else {
    range.setStartBefore(nodes[0]);
  }

  const isHead = startToken > 0;
  const fullRemainingH = wholeBottom - baseTop;
  if (
    !Number.isFinite(availableHeight) ||
    (isHead && fullRemainingH <= availableHeight)
  ) {
    return {
      tokens,
      startIdx: effStart,
      endIdx: total,
      isHead,
      isTail: false,
      fitHeight: Math.max(lineH, fullRemainingH),
      isComplete: true,
    };
  }

  // Ensure at least 2 ink tokens fit and at least 2 ink tokens remain
  const inkIndices: number[] = [];
  for (let i = effStart; i < total; i++) {
    if (tokens[i].hasInk) inkIndices.push(i);
  }
  if (inkIndices.length < 4) return null;

  let lo = 1; // at least 2 ink tokens (inkIndices[0..1])
  let hi = inkIndices.length - 3; // leave at least 2 ink tokens at tail
  if (hi < lo) return null;

  let bestInkPos = -1;
  let bestHeight = 0;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const endTokenIdx = inkIndices[mid] + 1;
    setRangeEndAtToken(range, tokens[endTokenIdx - 1]);
    const h = range.getBoundingClientRect().bottom - baseTop;
    if (h <= availableHeight) {
      bestInkPos = mid;
      bestHeight = h;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (bestInkPos < 1) return null;
  if (bestHeight < lineH * 0.85 && !allowSingleLineOrphan) return null;

  const endIdx = inkIndices[bestInkPos] + 1;
  return {
    tokens,
    startIdx: effStart,
    endIdx,
    isHead,
    isTail: true,
    fitHeight: bestHeight,
    isComplete: false,
  };
}

function materializeBoxSpec(
  boxEl: HTMLElement,
  spec: { c: boolean; items: SubSliceSpec[] }
): HTMLElement {
  const { segments, isCallout, calloutTitleEl, calloutContentEl } =
    extractFlowSegments(boxEl);

  const clone = boxEl.cloneNode(false) as HTMLElement;
  if (spec.c) {
    clone.removeAttribute('id');
    if (boxEl.tagName === 'LI') {
      clone.classList.add('is-split-li-cont');
    } else if (isCallout) {
      clone.classList.add('is-split-callout-cont');
    }
  }

  let appendTarget: HTMLElement = clone;
  if (isCallout) {
    if (!spec.c && calloutTitleEl) {
      clone.appendChild(calloutTitleEl.cloneNode(true));
    }
    if (calloutContentEl) {
      const contentClone = calloutContentEl.cloneNode(false) as HTMLElement;
      clone.appendChild(contentClone);
      appendTarget = contentClone;
    }
  }

  const isOrderedList = boxEl instanceof HTMLOListElement;
  const baseStart = isOrderedList ? boxEl.start || 1 : 1;
  if (isOrderedList && spec.c && spec.items.length > 0) {
    clone.setAttribute('start', String(baseStart + spec.items[0].i));
  }

  const frag = document.createDocumentFragment();
  for (const item of spec.items) {
    const seg = segments[item.i];
    if (!seg) continue;

    if (item.k === 'seg') {
      if (seg.kind === 'el') {
        const childClone = seg.el.cloneNode(true) as HTMLElement;
        if (spec.c) childClone.removeAttribute('id');
        if (isOrderedList && childClone.tagName === 'LI') {
          childClone.setAttribute('value', String(baseStart + item.i));
        }
        frag.appendChild(childClone);
      } else {
        for (const n of seg.nodes) {
          frag.appendChild(n.cloneNode(true));
        }
      }
      continue;
    }

    if (item.k === 'p') {
      if (seg.kind === 'el') {
        const tokens = tokenizeNodes(Array.from(seg.el.childNodes));
        frag.appendChild(
          buildParagraphElementSlice(
            seg.el,
            tokens,
            item.s,
            item.e,
            item.h,
            item.t
          )
        );
      } else {
        const tokens = tokenizeNodes(seg.nodes);
        frag.appendChild(
          buildFragmentFromTokens(tokens, item.s, item.e, item.h, item.t)
        );
      }
      continue;
    }

    if (seg.kind !== 'el') continue;

    if (item.k === 'c') {
      const lines = Array.from(
        seg.el.querySelectorAll<HTMLElement>('pre.astro-code code > .line, code > .line')
      );
      frag.appendChild(
        buildCodeSlice(seg.el, lines, item.s, item.e, item.c)
      );
      continue;
    }

    if (item.k === 't') {
      const rows = Array.from(
        seg.el.querySelectorAll<HTMLTableRowElement>('tbody > tr')
      );
      frag.appendChild(
        buildTableSlice(seg.el, rows, item.s, item.e, item.c)
      );
      continue;
    }

    if (item.k === 'box') {
      const childBox = materializeBoxSpec(seg.el, item);
      if (isOrderedList && childBox.tagName === 'LI') {
        childBox.setAttribute('value', String(baseStart + item.i));
      }
      frag.appendChild(childBox);
    }
  }

  appendTarget.appendChild(frag);
  return clone;
}

function splitSegmentMeasured(
  seg: FlowSegment,
  segIdx: number,
  cursor: number[],
  availableHeight: number,
  lineH: number,
  baseEm: number,
  allowOrphan: boolean,
  ctx: PaginationMeasureCtx
): SubSplitResult | null {
  if (seg.kind === 'inline') {
    let keyObj = ctx.inlineKeyMap.get(seg);
    if (!keyObj) {
      keyObj = {};
      ctx.inlineKeyMap.set(seg, keyObj);
    }
    const tokStep = splitTokenSequenceMeasured(
      keyObj,
      seg.nodes,
      cursor[0] ?? 0,
      availableHeight,
      lineH,
      allowOrphan,
      ctx
    );
    if (!tokStep) return null;
    return {
      spec: {
        k: 'p',
        i: segIdx,
        s: tokStep.startIdx,
        e: tokStep.endIdx,
        h: tokStep.isHead,
        t: tokStep.isTail,
      },
      fittingFrag: buildFragmentFromTokens(
        tokStep.tokens,
        tokStep.startIdx,
        tokStep.endIdx,
        tokStep.isHead,
        tokStep.isTail
      ),
      fitHeight: tokStep.fitHeight,
      nextCursor: [tokStep.endIdx],
      isComplete: tokStep.isComplete,
    };
  }

  const el = seg.el;
  if (el.tagName === 'P') {
    const tokStep = splitTokenSequenceMeasured(
      el,
      Array.from(el.childNodes),
      cursor[0] ?? 0,
      availableHeight,
      lineH,
      allowOrphan,
      ctx
    );
    if (!tokStep) return null;
    return {
      spec: {
        k: 'p',
        i: segIdx,
        s: tokStep.startIdx,
        e: tokStep.endIdx,
        h: tokStep.isHead,
        t: tokStep.isTail,
      },
      fittingFrag: buildParagraphElementSlice(
        el,
        tokStep.tokens,
        tokStep.startIdx,
        tokStep.endIdx,
        tokStep.isHead,
        tokStep.isTail
      ),
      fitHeight: tokStep.fitHeight,
      nextCursor: [tokStep.endIdx],
      isComplete: tokStep.isComplete,
    };
  }

  if (isCodeBlockElement(el)) {
    const cs = window.getComputedStyle(el);
    const botM = parseFloat(cs.marginBottom) || 0.65 * baseEm;
    const cStep = splitCodeCoreMeasured(
      el,
      cursor[0] ?? 0,
      availableHeight,
      botM,
      ctx
    );
    if (!cStep) return null;
    return {
      spec: {
        k: 'c',
        i: segIdx,
        s: cursor[0] ?? 0,
        e: cStep.endLine,
        c: cStep.isCont,
      },
      fittingFrag: cStep.fittingEl,
      fitHeight: cStep.fitHeight,
      nextCursor: [cStep.nextLine],
      isComplete: cStep.isComplete,
    };
  }

  if (el.tagName === 'TABLE') {
    const tStep = splitTableCoreMeasured(el, cursor[0] ?? 0, availableHeight, ctx);
    if (!tStep) return null;
    return {
      spec: {
        k: 't',
        i: segIdx,
        s: cursor[0] ?? 0,
        e: tStep.endRow,
        c: tStep.isCont,
      },
      fittingFrag: tStep.fittingEl,
      fitHeight: tStep.fitHeight,
      nextCursor: [tStep.nextRow],
      isComplete: tStep.isComplete,
    };
  }

  if (isBoxSplittable(el)) {
    const boxStep = splitBoxMeasured(
      el,
      segIdx,
      cursor,
      availableHeight,
      lineH,
      baseEm,
      allowOrphan,
      ctx
    );
    return boxStep;
  }

  return null;
}

function splitBoxMeasured(
  boxEl: HTMLElement,
  selfIdx: number,
  cursor: number[],
  availableHeight: number,
  lineH: number,
  baseEm: number,
  allowOrphan: boolean,
  ctx: PaginationMeasureCtx
): SubSplitResult | null {
  const meta = getFlowContainerMeta(boxEl, ctx);
  const { segments, isCallout, calloutTitleEl, calloutContentEl } = meta;
  const total = segments.length;
  if (total === 0) return null;

  const startIdx = cursor[0] ?? 0;
  const subCursor = cursor.slice(1);
  if (startIdx >= total) return null;

  const isContinuation = startIdx > 0 || subCursor.length > 0;
  const firstSeg = segments[startIdx];
  const firstRect = getSegRect(meta, startIdx);

  let headOverhead = meta.padTopBorder;
  if (!isContinuation) {
    headOverhead = Math.max(meta.padTopBorder, firstRect.top - meta.boxRect.top);
  } else if (
    subCursor.length === 0 &&
    firstSeg.kind === 'el' &&
    meta.padTopBorder > 0
  ) {
    headOverhead += Math.max(
      0,
      parseFloat(window.getComputedStyle(firstSeg.el).marginTop) || 0
    );
  }
  const botOverhead = meta.padBotBorder;

  const innerAvail = Number.isFinite(availableHeight)
    ? availableHeight - headOverhead - botOverhead
    : Infinity;
  if (Number.isFinite(innerAvail) && innerAvail <= 0) return null;

  const clone = boxEl.cloneNode(false) as HTMLElement;
  if (isContinuation) {
    clone.removeAttribute('id');
    if (boxEl.tagName === 'LI') {
      clone.classList.add('is-split-li-cont');
    } else if (isCallout) {
      clone.classList.add('is-split-callout-cont');
    }
  }

  let appendTarget: HTMLElement = clone;
  if (isCallout) {
    if (!isContinuation && calloutTitleEl) {
      clone.appendChild(calloutTitleEl.cloneNode(true));
    }
    if (calloutContentEl) {
      const contentClone = calloutContentEl.cloneNode(false) as HTMLElement;
      clone.appendChild(contentClone);
      appendTarget = contentClone;
    }
  }

  const isOrderedList = boxEl instanceof HTMLOListElement;
  const baseStart = isOrderedList ? boxEl.start || 1 : 1;
  if (isOrderedList && isContinuation) {
    clone.setAttribute('start', String(baseStart + startIdx));
  }

  const items: SubSliceSpec[] = [];
  const frag = document.createDocumentFragment();
  let usedInside = 0;
  let prevBottom = firstRect.top;

  for (let i = startIdx; i < total; i++) {
    const seg = segments[i];
    const segRect = getSegRect(meta, i);

    if (i === startIdx && subCursor.length > 0) {
      const step = splitSegmentMeasured(
        seg,
        i,
        subCursor,
        innerAvail,
        lineH,
        baseEm,
        allowOrphan,
        ctx
      );
      if (!step) return null;
      items.push(step.spec);
      if (isOrderedList && step.fittingFrag instanceof HTMLElement && step.fittingFrag.tagName === 'LI') {
        step.fittingFrag.setAttribute('value', String(baseStart + i));
      }
      frag.appendChild(step.fittingFrag);
      usedInside += step.fitHeight;
      prevBottom = segRect.bottom;

      if (!step.isComplete) {
        appendTarget.appendChild(frag);
        return {
          spec: { k: 'box', i: selfIdx, c: isContinuation, items },
          fittingFrag: clone,
          fitHeight: headOverhead + usedInside + botOverhead,
          nextCursor: [i, ...step.nextCursor],
          isComplete: false,
        };
      }
      continue;
    }

    const gap = items.length === 0 ? 0 : Math.max(0, segRect.top - prevBottom);
    const segH = Math.max(0, segRect.bottom - segRect.top);
    const rem = Number.isFinite(innerAvail)
      ? innerAvail - usedInside - gap
      : Infinity;

    if (segH <= rem) {
      items.push({ k: 'seg', i });
      if (seg.kind === 'el') {
        const childClone = seg.el.cloneNode(true) as HTMLElement;
        if (isContinuation) childClone.removeAttribute('id');
        if (isOrderedList && childClone.tagName === 'LI') {
          childClone.setAttribute('value', String(baseStart + i));
        }
        frag.appendChild(childClone);
      } else {
        for (const n of seg.nodes) {
          frag.appendChild(n.cloneNode(true));
        }
      }
      usedInside += gap + segH;
      prevBottom = segRect.bottom;
      continue;
    }

    if (rem > 0) {
      const subStep = splitSegmentMeasured(
        seg,
        i,
        [],
        rem,
        lineH,
        baseEm,
        allowOrphan && items.length === 0,
        ctx
      );
      if (subStep) {
        items.push(subStep.spec);
        if (isOrderedList && subStep.fittingFrag instanceof HTMLElement && subStep.fittingFrag.tagName === 'LI') {
          subStep.fittingFrag.setAttribute('value', String(baseStart + i));
        }
        frag.appendChild(subStep.fittingFrag);
        usedInside += gap + subStep.fitHeight;
        prevBottom = segRect.bottom;

        if (!subStep.isComplete) {
          appendTarget.appendChild(frag);
          return {
            spec: { k: 'box', i: selfIdx, c: isContinuation, items },
            fittingFrag: clone,
            fitHeight: headOverhead + usedInside + botOverhead,
            nextCursor: [i, ...subStep.nextCursor],
            isComplete: false,
          };
        }
        continue;
      }
    }

    if (items.length === 0) return null;
    appendTarget.appendChild(frag);
    return {
      spec: { k: 'box', i: selfIdx, c: isContinuation, items },
      fittingFrag: clone,
      fitHeight: headOverhead + usedInside + botOverhead,
      nextCursor: [i],
      isComplete: false,
    };
  }

  if (items.length === 0) return null;
  appendTarget.appendChild(frag);
  return {
    spec: { k: 'box', i: selfIdx, c: isContinuation, items },
    fittingFrag: clone,
    fitHeight: headOverhead + usedInside + botOverhead,
    nextCursor: [total],
    isComplete: true,
  };
}

function splitBlockMeasured(
  blk: HTMLElement,
  blkIdx: number,
  cursor: number[],
  availableHeight: number,
  lineH: number,
  baseEm: number,
  allowSingleLineOrphan: boolean,
  ctx: PaginationMeasureCtx
): MeasuredSplitStep | null {
  if (blk.tagName === 'P') {
    const tokStep = splitTokenSequenceMeasured(
      blk,
      Array.from(blk.childNodes),
      cursor[0] ?? 0,
      availableHeight,
      lineH,
      allowSingleLineOrphan,
      ctx
    );
    if (!tokStep) return null;
    return {
      fittingEl: buildParagraphElementSlice(
        blk,
        tokStep.tokens,
        tokStep.startIdx,
        tokStep.endIdx,
        tokStep.isHead,
        tokStep.isTail
      ),
      fitHeight: tokStep.fitHeight,
      nextCursor: [tokStep.endIdx],
      isComplete: tokStep.isComplete,
      descriptor: {
        k: 'p',
        b: blkIdx,
        s: tokStep.startIdx,
        e: tokStep.endIdx,
        h: tokStep.isHead,
        t: tokStep.isTail,
      },
    };
  }

  if (isCodeBlockElement(blk)) {
    const cStep = splitCodeCoreMeasured(
      blk,
      cursor[0] ?? 0,
      availableHeight,
      0,
      ctx
    );
    if (!cStep) return null;
    return {
      fittingEl: cStep.fittingEl,
      fitHeight: cStep.fitHeight,
      nextCursor: [cStep.nextLine],
      isComplete: cStep.isComplete,
      descriptor: {
        k: 'c',
        b: blkIdx,
        s: cursor[0] ?? 0,
        e: cStep.endLine,
        c: cStep.isCont,
      },
    };
  }

  if (blk.tagName === 'TABLE') {
    const tStep = splitTableCoreMeasured(
      blk,
      cursor[0] ?? 0,
      availableHeight,
      ctx
    );
    if (!tStep) return null;
    return {
      fittingEl: tStep.fittingEl,
      fitHeight: tStep.fitHeight,
      nextCursor: [tStep.nextRow],
      isComplete: tStep.isComplete,
      descriptor: {
        k: 't',
        b: blkIdx,
        s: cursor[0] ?? 0,
        e: tStep.endRow,
        c: tStep.isCont,
      },
    };
  }

  if (isBoxSplittable(blk)) {
    const boxStep = splitBoxMeasured(
      blk,
      blkIdx,
      cursor,
      availableHeight,
      lineH,
      baseEm,
      allowSingleLineOrphan,
      ctx
    );
    if (!boxStep || boxStep.spec.k !== 'box') return null;
    return {
      fittingEl: boxStep.fittingFrag as HTMLElement,
      fitHeight: boxStep.fitHeight,
      nextCursor: boxStep.nextCursor,
      isComplete: boxStep.isComplete,
      descriptor: {
        k: 'box',
        b: blkIdx,
        c: boxStep.spec.c,
        items: boxStep.spec.items,
      },
    };
  }

  return null;
}

function materializeDescriptor(
  desc: SplitNodeDescriptor,
  masterBlocks: HTMLElement[]
): HTMLElement {
  if (typeof desc === 'number') {
    return masterBlocks[desc];
  }
  const blk = masterBlocks[desc.b];
  if (desc.k === 'p') {
    const tokens = tokenizeNodes(Array.from(blk.childNodes));
    return buildParagraphElementSlice(
      blk,
      tokens,
      desc.s,
      desc.e,
      desc.h,
      desc.t
    );
  }
  if (desc.k === 'box') {
    return materializeBoxSpec(blk, desc);
  }
  if (desc.k === 'c') {
    const lines = Array.from(
      blk.querySelectorAll<HTMLElement>('pre.astro-code code > .line, code > .line')
    );
    return buildCodeSlice(blk, lines, desc.s, desc.e, desc.c);
  }
  const rows = Array.from(
    blk.querySelectorAll<HTMLTableRowElement>('tbody > tr')
  );
  return buildTableSlice(blk, rows, desc.s, desc.e, desc.c);
}

let cachedSpreadTemplate: HTMLTemplateElement | null = null;

function getSpreadTemplate(): HTMLTemplateElement {
  if (cachedSpreadTemplate) return cachedSpreadTemplate;
  const tpl = document.createElement('template');
  tpl.innerHTML = `
    <section class="sheet paper-newsprint" data-kind="piece">
      <div class="spread spread-article">
        <div class="pg pg-l article-page">
          <div class="article-page-top">
            <span class="running running-l">
              <a class="running-link"></a>
            </span>
          </div>
          <div class="article-page-flow">
            <div class="prose-article article-body"></div>
          </div>
          <div class="article-page-bottom">
            <span class="folio folio-l" aria-hidden="true"></span>
            <div class="article-turn-slot" data-turn-slot="left">
              <button type="button" class="turn-prompt"></button>
            </div>
          </div>
        </div>
        <div class="pg pg-r article-page">
          <div class="article-page-top is-right">
            <span class="running" aria-hidden="true"></span>
          </div>
          <div class="article-page-flow">
            <div class="prose-article article-body"></div>
          </div>
          <div class="article-page-bottom">
            <div class="article-turn-slot is-right" data-turn-slot="right" hidden>
              <button type="button" class="turn-prompt"></button>
            </div>
            <span class="folio folio-r" aria-hidden="true"></span>
          </div>
        </div>
        <div class="gutter" aria-hidden="true"></div>
      </div>
    </section>
  `;
  cachedSpreadTemplate = tpl;
  return tpl;
}

interface CachedPaginationPlan {
  footerPageIdx: number;
  pages: SplitNodeDescriptor[][];
}

/**
 * Paginates an open-book Article (`#book-viewport[data-article-book="true"]`)
 * across two-page `.sheet > .spread.spread-article > .pg-l + .pg-r` spreads
 * using:
 * - Single coalesced initial pass gated on preloaded web fonts
 * - `sessionStorage` page-break descriptor cache for 0-reflow repeat visits
 * - Single-layout Measure-Once Packer + pure-read binary-search splitters
 * - Progressive time-sliced spread mounting (Spread 0–1 immediate, rest in 6-spread slices)
 * - Reading position preservation across viewport resizes
 */
export function initBookArticlePagination(): void {
  const viewport = document.getElementById('book-viewport');
  const deck = document.getElementById('deck-real');
  if (!viewport || !deck || viewport.dataset.articleBook !== 'true') return;
  if (viewport.dataset.articlePaginated === 'true') return;
  viewport.dataset.articlePaginated = 'true';

  const spread0 = deck.querySelector<HTMLElement>('#spread-0');
  const proseRoot = spread0?.querySelector<HTMLElement>('#article-prose-root');
  const initialFooterEl =
    spread0?.querySelector<HTMLElement>('#article-book-foot');
  const pg1 = spread0?.querySelector<HTMLElement>('.pg-l');
  const pg2 = spread0?.querySelector<HTMLElement>('.pg-r');
  if (!spread0 || !proseRoot || !initialFooterEl || !pg1 || !pg2) return;

  const siteName = viewport.dataset.siteName || "Mo's Articles";
  const category = viewport.dataset.category || 'Article';
  const articleTitle = viewport.dataset.articleTitle || 'Article';
  const articleSlug = viewport.dataset.articleSlug || window.location.pathname;
  const homeUrl = viewport.dataset.homeUrl || '/';
  const articleIndex = parseInt(viewport.dataset.articleIndex || '0', 10) || 0;

  // Detach footer and normalize article blocks without full-tree cloning
  const masterFooter = initialFooterEl;
  masterFooter.remove();

  const masterBlocks = normalizeRawArticleBlocks(
    Array.from(proseRoot.children)
  );
  proseRoot.textContent = '';

  interface BookPerfPass {
    pass: number;
    reason: string;
    firstSpreadMs: number;
    durationMs: number;
    wallDurationMs: number;
    fromCache: boolean;
    spreads: number;
    pages: number;
    domNodes: number;
  }

  interface BookPerfReport {
    passes: BookPerfPass[];
    passCount: number;
    totalDurationMs: number;
    lastSpreadCount: number;
  }

  const perfReport: BookPerfReport = {
    passes: [],
    passCount: 0,
    totalDurationMs: 0,
    lastSpreadCount: 0,
  };
  (window as unknown as { __bookPerf?: BookPerfReport }).__bookPerf = perfReport;

  const pg1Flow = pg1.querySelector<HTMLElement>('[data-page-flow="1"]')!;
  const pg2Prose = pg2.querySelector<HTMLElement>('[data-prose-page="2"]')!;
  const pg1Bottom = pg1.querySelector<HTMLElement>('.article-page-bottom');
  const pg2Bottom = pg2.querySelector<HTMLElement>('.article-page-bottom');
  const pg1Turn = pg1.querySelector<HTMLElement>('[data-turn-slot="left"]');
  const pg2Turn = pg2.querySelector<HTMLElement>('[data-turn-slot="right"]');
  const topBarEl = pg1.querySelector<HTMLElement>('.article-page-top');

  if (paginationAbort) {
    paginationAbort.abort();
    paginationAbort = null;
  }
  paginationAbort = new AbortController();
  const pgSignal = paginationAbort.signal;

  let paginationRunId = 0;
  let isPaginating = false;
  let queuedReason: string | null = null;
  let scheduleTimer = 0;
  let fontFallbackTimer = 0;
  let pendingReason = '';
  let latestSpreadCache: (HTMLElement | null)[] | null = null;

  pgSignal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(scheduleTimer);
      scheduleTimer = 0;
      window.clearTimeout(fontFallbackTimer);
      fontFallbackTimer = 0;
      pendingReason = '';
      queuedReason = null;
      if (latestSpreadCache) {
        latestSpreadCache.length = 0;
        latestSpreadCache = null;
      }
      masterBlocks.length = 0;
    },
    { once: true }
  );

  const runPaginationPass = (reason = 'initial'): void => {
    if (pgSignal.aborted || !document.body.contains(viewport)) return;

    const myRunId = ++paginationRunId;
    const passNum = perfReport.passCount + 1;
    const markStart = `paginate:start:${passNum}`;
    const measureName = `paginate`;
    const t0 = performance.now();
    performance.mark(markStart);

    // 2.5 Preserve reading position across repagination before removing spreads
    let savedMasterIdx = -1;
    let savedSpreadIdx = 0;
    if (reason !== 'initial' && activeEngine) {
      savedSpreadIdx = activeEngine.getActiveSpreadIndex();
      if (savedSpreadIdx > 0 && reason === 'resize') {
        const activeSheet = deck.querySelector<HTMLElement>(
          `#spread-${savedSpreadIdx}`
        );
        const blocksInSpread =
          activeSheet?.querySelectorAll<HTMLElement>('[data-master-idx]');
        if (blocksInSpread && blocksInSpread.length > 0) {
          const pick =
            blocksInSpread.length > 1 ? blocksInSpread[1] : blocksInSpread[0];
          if (pick.dataset.masterIdx) {
            savedMasterIdx = parseInt(pick.dataset.masterIdx, 10);
          }
        }
      }
    }

    // 1. Remove dynamically created spreads (#spread-1, #spread-2, ...) and clean spread-0
    const existingSheets = deck.querySelectorAll<HTMLElement>('.sheet');
    for (let i = 1; i < existingSheets.length; i++) {
      existingSheets[i].remove();
    }
    spread0
      .querySelectorAll<HTMLElement>('#article-book-foot')
      .forEach((f) => f.remove());
    proseRoot.textContent = '';
    pg2Prose.textContent = '';

    if (pg1Turn) pg1Turn.textContent = '';
    if (pg2Turn) {
      pg2Turn.hidden = true;
      pg2Turn.textContent = '';
    }

    const stacked = isStackedView();
    const prevSpread0Display = spread0.style.display;
    if (stacked) {
      spread0.style.display = 'block';
    }

    // Read static page-box dimensions from pg1 (which only holds the article title header)
    const cs1 = window.getComputedStyle(pg1);
    const padTop = parseFloat(cs1.paddingTop) || 24;
    const padBottom = parseFloat(cs1.paddingBottom) || 24;
    const topBarCs = topBarEl ? window.getComputedStyle(topBarEl) : null;
    const topBarH =
      (topBarEl?.offsetHeight || 22) +
      (topBarCs ? parseFloat(topBarCs.marginBottom) || 0 : 8);
    const bottomBarH = Math.max(
      pg1Bottom?.offsetHeight || 0,
      pg2Bottom?.offsetHeight || 0,
      28
    );
    const safetyBuffer = 4;

    const pg1Width = pg1.clientWidth;
    const pageBoxHeight = stacked
      ? Math.max(540, Math.round(pg1Width * 1.3158))
      : pg1.clientHeight;
    const maxFlowHeight = Math.max(
      220,
      pageBoxHeight - padTop - padBottom - topBarH - bottomBarH - safetyBuffer
    );

    const pg1HeaderH = pg1Flow.offsetHeight;
    const page1Budget = Math.max(80, maxFlowHeight - pg1HeaderH);

    const numBlocks = masterBlocks.length;
    const fontKey = Math.round((parseFloat(cs1.fontSize) || 18) * 10);
    const cacheKey = `book-pag-v4:${articleSlug}:${numBlocks}:${Math.round(maxFlowHeight)}:${Math.round(pg1Width)}:${fontKey}:${stacked ? 1 : 0}`;

    let cachedPlan: CachedPaginationPlan | null = null;
    try {
      const rawCache = sessionStorage.getItem(cacheKey);
      if (rawCache) {
        cachedPlan = JSON.parse(rawCache) as CachedPaginationPlan;
      }
    } catch {
      cachedPlan = null;
    }

    interface PagePlan {
      nodes: HTMLElement[];
      descriptors: SplitNodeDescriptor[];
      usedHeight: number;
      hasNonHeading: boolean;
      lastBlockIdx: number;
      lastBottomMargin: number;
    }

    let pages: PagePlan[] = [];
    let footerPageIdx = 1;
    let fromCache = false;

    if (cachedPlan && Array.isArray(cachedPlan.pages) && cachedPlan.pages.length > 0) {
      // 2.4 Reconstruct page plans directly from sessionStorage descriptors with 0 DOM measurements
      fromCache = true;
      footerPageIdx = cachedPlan.footerPageIdx;
      pages = cachedPlan.pages.map((descList) => ({
        nodes: descList.map((d) => materializeDescriptor(d, masterBlocks)),
        descriptors: descList,
        usedHeight: 0,
        hasNonHeading: true,
        lastBlockIdx: -2,
        lastBottomMargin: 0,
      }));
    } else {
      // 2. Stage all master blocks directly inside pg2Prose in a single batch write before any read
      const measureCtx = createMeasureCtx();
      const stageFrag = document.createDocumentFragment();
      for (let i = 0; i < numBlocks; i++) {
        stageFrag.appendChild(masterBlocks[i]);
      }
      pg2Prose.classList.add('dropcap-article');
      pg2Prose.appendChild(stageFrag);
      pg2.insertBefore(masterFooter, pg2Bottom);

      // 3. Single layout read pass for all master blocks + footer (1 layout total!)
      const baseEm =
        parseFloat(window.getComputedStyle(pg2Prose).fontSize) || 16.5;
      const lineH = baseEm * 1.48;
      const footerH = masterFooter.offsetHeight;

      const blockTops = new Float64Array(numBlocks);
      const blockHeights = new Float64Array(numBlocks);
      const blockBottoms = new Float64Array(numBlocks);

      for (let i = 0; i < numBlocks; i++) {
        const b = masterBlocks[i];
        const top = b.offsetTop;
        const h = b.offsetHeight;
        blockTops[i] = top;
        blockHeights[i] = h;
        blockBottoms[i] = top + h;
      }

      // 4. Pure-arithmetic & zero-reflow packing loop while pg2Prose stays untouched
      pages = [
        {
          nodes: [],
          descriptors: [],
          usedHeight: 0,
          hasNonHeading: false,
          lastBlockIdx: -2,
          lastBottomMargin: 0,
        },
      ];

      let curPageIdx = 0;
      const getPagePlan = (idx: number): PagePlan => {
        while (pages.length <= idx) {
          pages.push({
            nodes: [],
            descriptors: [],
            usedHeight: 0,
            hasNonHeading: false,
            lastBlockIdx: -2,
            lastBottomMargin: 0,
          });
        }
        return pages[idx];
      };

      const getBudgetForPage = (idx: number): number =>
        idx === 0 ? page1Budget : maxFlowHeight;

      let blkIdx = 0;
      let subCursor: number[] | null = null;

      while (blkIdx < numBlocks) {
        const blk = masterBlocks[blkIdx];
        const isHeading = isHeadingElement(blk);

        const curPage = getPagePlan(curPageIdx);
        const budget = getBudgetForPage(curPageIdx);
        const isFirstOnPage = curPage.nodes.length === 0;

        const topMarginPx = getBlockTopMarginEm(blk) * baseEm;
        const botMarginPx = getBlockBottomMarginEm(blk) * baseEm;

        let gapBefore = 0;
        if (isFirstOnPage) {
          gapBefore = 0;
        } else if (!subCursor && curPage.lastBlockIdx === blkIdx - 1) {
          gapBefore = Math.max(0, blockTops[blkIdx] - blockBottoms[blkIdx - 1]);
        } else {
          gapBefore = Math.max(curPage.lastBottomMargin, topMarginPx);
        }

        if (!subCursor) {
          const bHeight = blockHeights[blkIdx];
          if (curPage.usedHeight + gapBefore + bHeight <= budget) {
            curPage.nodes.push(blk);
            curPage.descriptors.push(blkIdx);
            curPage.usedHeight += gapBefore + bHeight;
            if (!isHeading) curPage.hasNonHeading = true;
            curPage.lastBlockIdx = blkIdx;
            curPage.lastBottomMargin = botMarginPx;
            blkIdx++;
            continue;
          }
        }

        // Block (or continuation) overflows current page — try pure-read splitting on untouched pg2Prose
        const availForSplit = budget - (curPage.usedHeight + gapBefore);
        const allowOrphan =
          curPageIdx > 0 && !curPage.hasNonHeading && isFirstOnPage;

        const splitStep = splitBlockMeasured(
          blk,
          blkIdx,
          subCursor ?? [],
          availForSplit,
          lineH,
          baseEm,
          allowOrphan,
          measureCtx
        );

        if (splitStep) {
          curPage.nodes.push(splitStep.fittingEl);
          curPage.descriptors.push(splitStep.descriptor);
          curPage.usedHeight += gapBefore + splitStep.fitHeight;
          curPage.hasNonHeading = true;
          curPage.lastBlockIdx = -2;
          curPage.lastBottomMargin = botMarginPx;

          if (splitStep.isComplete) {
            subCursor = null;
            blkIdx++;
          } else {
            subCursor = splitStep.nextCursor;
            curPageIdx++;
          }
          continue;
        }

        // Could not split block on curPage
        const pageHasPriorBody = curPageIdx === 0 || curPage.hasNonHeading;

        if (!pageHasPriorBody) {
          if (!subCursor) {
            curPage.nodes.push(blk);
            curPage.descriptors.push(blkIdx);
            curPage.usedHeight += gapBefore + blockHeights[blkIdx];
          } else {
            const tailStep = splitBlockMeasured(
              blk,
              blkIdx,
              subCursor,
              Infinity,
              lineH,
              baseEm,
              true,
              measureCtx
            );
            if (tailStep) {
              curPage.nodes.push(tailStep.fittingEl);
              curPage.descriptors.push(tailStep.descriptor);
              curPage.usedHeight += gapBefore + tailStep.fitHeight;
            }
          }
          curPage.hasNonHeading = true;
          curPageIdx++;
          subCursor = null;
          blkIdx++;
          continue;
        }

        // Only keep section headings attached to the following element when it is a code block
        const rescuedHeadings: HTMLElement[] = [];
        const rescuedDescs: SplitNodeDescriptor[] = [];
        if (!subCursor && isCodeBlockElement(blk)) {
          while (
            curPage.nodes.length > 0 &&
            isHeadingElement(curPage.nodes[curPage.nodes.length - 1])
          ) {
            const remainingHasBody =
              curPageIdx === 0 ||
              curPage.nodes
                .slice(0, -1)
                .some((n) => !isHeadingElement(n));
            if (!remainingHasBody) break;
            rescuedHeadings.unshift(curPage.nodes.pop()!);
            rescuedDescs.unshift(curPage.descriptors.pop()!);
          }
        }

        curPageIdx++;
        const nextPage = getPagePlan(curPageIdx);
        for (let r = 0; r < rescuedHeadings.length; r++) {
          const h = rescuedHeadings[r];
          const hDesc = rescuedDescs[r];
          const hIdx = typeof hDesc === 'number' ? hDesc : masterBlocks.indexOf(h);
          const hHeight = hIdx >= 0 ? blockHeights[hIdx] : h.offsetHeight;
          const hGap =
            nextPage.nodes.length === 0
              ? 0
              : Math.max(
                  nextPage.lastBottomMargin,
                  getBlockTopMarginEm(h) * baseEm
                );
          nextPage.nodes.push(h);
          nextPage.descriptors.push(hDesc);
          nextPage.usedHeight += hGap + hHeight;
          nextPage.lastBlockIdx = hIdx;
          nextPage.lastBottomMargin = getBlockBottomMarginEm(h) * baseEm;
        }
      }

      // 5. Clear pg2Prose staging container so masterBlocks can be moved into target spreads
      pg2Prose.classList.remove('dropcap-article');
      pg2Prose.textContent = '';
      masterFooter.remove();

      let lastProsePageIdx = pages.length - 1;
      while (
        lastProsePageIdx > 0 &&
        pages[lastProsePageIdx].nodes.length === 0
      ) {
        lastProsePageIdx--;
      }

      if (lastProsePageIdx % 2 === 0) {
        footerPageIdx = lastProsePageIdx + 1;
      } else {
        const rightPlan = getPagePlan(lastProsePageIdx);
        const rightUsed =
          (lastProsePageIdx === 0 ? pg1HeaderH : 0) +
          rightPlan.usedHeight +
          footerH +
          12;
        footerPageIdx =
          rightUsed <= maxFlowHeight ? lastProsePageIdx : lastProsePageIdx + 2;
      }

      // 2.4 Persist compact break descriptors to sessionStorage
      try {
        const toCache: CachedPaginationPlan = {
          footerPageIdx,
          pages: pages
            .slice(0, lastProsePageIdx + 1)
            .map((p) => p.descriptors),
        };
        sessionStorage.setItem(cacheKey, JSON.stringify(toCache));
      } catch {
        // Ignore sessionStorage quota errors
      }
    }

    let lastProsePageIdx = pages.length - 1;
    while (lastProsePageIdx > 0 && pages[lastProsePageIdx].nodes.length === 0) {
      lastProsePageIdx--;
    }

    const totalPagesNeeded = Math.max(
      2,
      Math.ceil((Math.max(lastProsePageIdx, footerPageIdx) + 1) / 2) * 2
    );
    const totalSpreads = totalPagesNeeded / 2;

    // Build masterIdx -> spreadIndex map and id -> spreadIndex map for virtualized spreads
    const masterIdxToSpread = new Int16Array(numBlocks).fill(-1);
    const idToSpreadIndex = new Map<string, number>();
    const rawHashId =
      window.location.hash.length > 1
        ? decodeURIComponent(window.location.hash.slice(1))
        : '';

    for (let p = 0; p < pages.length; p++) {
      const sIdx = p >> 1;
      const plan = pages[p];
      for (let n = 0; n < plan.nodes.length; n++) {
        const node = plan.nodes[n];
        const mRaw = node.dataset.masterIdx;
        if (mRaw !== undefined) {
          const mIdx = parseInt(mRaw, 10);
          if (mIdx >= 0 && mIdx < numBlocks && masterIdxToSpread[mIdx] === -1) {
            masterIdxToSpread[mIdx] = sIdx;
          }
        }
        if (node.id && !idToSpreadIndex.has(node.id)) {
          idToSpreadIndex.set(node.id, sIdx);
        }
        const innerIds = node.querySelectorAll<HTMLElement>('[id]');
        for (let k = 0; k < innerIds.length; k++) {
          const innerId = innerIds[k].id;
          if (innerId && !idToSpreadIndex.has(innerId)) {
            idToSpreadIndex.set(innerId, sIdx);
          }
        }
      }
    }

    const hashTargetSpread = rawHashId
      ? (idToSpreadIndex.get(rawHashId) ?? -1)
      : -1;

    let initialTargetSpread = 0;
    if (
      reason === 'resize' &&
      savedMasterIdx >= 0 &&
      savedMasterIdx < numBlocks &&
      masterIdxToSpread[savedMasterIdx] >= 0
    ) {
      initialTargetSpread = masterIdxToSpread[savedMasterIdx];
    } else if (reason !== 'initial' && savedSpreadIdx > 0) {
      initialTargetSpread = Math.min(savedSpreadIdx, totalSpreads - 1);
    } else if (hashTargetSpread > 0) {
      initialTargetSpread = hashTargetSpread;
    }

    const tpl = getSpreadTemplate();

    const appendPageNodes = (targetProse: HTMLElement, pageIdx: number): void => {
      const plan = pages[pageIdx];
      if (!plan || plan.nodes.length === 0) return;
      const hydrateMermaid = (root: HTMLElement): void => {
        if (root.matches('pre.mermaid')) {
          const mTpl = root.querySelector<HTMLTemplateElement>(
            'template.mermaid-tpl'
          );
          if (mTpl) {
            root.replaceChildren(mTpl.content);
          }
          return;
        }
        root.querySelectorAll<HTMLElement>('pre.mermaid').forEach((mNode) => {
          const mTpl = mNode.querySelector<HTMLTemplateElement>(
            'template.mermaid-tpl'
          );
          if (mTpl) {
            mNode.replaceChildren(mTpl.content);
          }
        });
      };
      const frag = document.createDocumentFragment();
      for (let n = 0; n < plan.nodes.length; n++) {
        const node = plan.nodes[n];
        hydrateMermaid(node);
        frag.appendChild(node);
      }
      targetProse.appendChild(frag);
    };

    const configureRightTurnSlot = (
      rightTurn: HTMLElement | null,
      spreadIdx: number
    ): void => {
      if (!rightTurn) return;
      if (spreadIdx < totalSpreads - 1) {
        rightTurn.hidden = false;
        let btnR = rightTurn.querySelector<HTMLButtonElement>('.turn-prompt');
        if (!btnR) {
          btnR = document.createElement('button');
          btnR.type = 'button';
          btnR.className = 'turn-prompt';
          rightTurn.appendChild(btnR);
        }
        btnR.dataset.flipTo = String(spreadIdx + 1);
        btnR.textContent = `Continued on Page ${spreadIdx * 2 + 3} \u2192`;
      } else {
        rightTurn.hidden = true;
      }
    };

    const buildAndPopulateSpread = (s: number): HTMLElement => {
      const pL = s * 2 + 1;
      const pR = s * 2 + 2;
      const [lt, dk] =
        ARTICLE_INK_PAIRS[(articleIndex + s) % ARTICLE_INK_PAIRS.length];
      const { mx, my } =
        ARTICLE_OFFSETS[(articleIndex + s) % ARTICLE_OFFSETS.length];

      const fragClone = tpl.content.cloneNode(true) as DocumentFragment;
      const section = fragClone.firstElementChild as HTMLElement;
      section.id = `spread-${s}`;
      section.dataset.spreadIndex = String(s);
      section.dataset.pageLeft = String(pL);
      section.dataset.pageRight = String(pR);
      const spreadTitle = `${articleTitle} (pp. ${pL}–${pR})`;
      section.dataset.spreadTitle = spreadTitle;
      section.dataset.title = spreadTitle;
      section.setAttribute(
        'aria-label',
        `${articleTitle}, pages ${pL} and ${pR}`
      );
      section.setAttribute(
        'aria-hidden',
        s === initialTargetSpread ? 'false' : 'true'
      );
      section.classList.add('is-printed');
      if (s === initialTargetSpread) {
        section.classList.add('is-active');
      }
      section.style.cssText = `--lt:var(--${lt});--dk:var(--${dk});--mx:${mx};--my:${my};--lx:-8px;--ly:5px`;

      const newPgL = section.querySelector<HTMLElement>('.pg-l')!;
      const newPgR = section.querySelector<HTMLElement>('.pg-r')!;
      newPgL.dataset.pageNumber = String(pL);
      newPgR.dataset.pageNumber = String(pR);

      const runningLinkL =
        newPgL.querySelector<HTMLAnchorElement>('.running-link')!;
      runningLinkL.href = homeUrl;
      runningLinkL.textContent = `\u2190 ${siteName} \u00b7 Issue 01`;

      const runningR = newPgR.querySelector<HTMLElement>('.running')!;
      runningR.textContent = `${siteName} \u00b7 ${category}`;

      const flowL = newPgL.querySelector<HTMLElement>('.article-page-flow')!;
      const proseL = flowL.firstElementChild as HTMLElement;
      flowL.dataset.pageFlow = String(pL);
      proseL.dataset.prosePage = String(pL);

      const flowR = newPgR.querySelector<HTMLElement>('.article-page-flow')!;
      const proseR = flowR.firstElementChild as HTMLElement;
      flowR.dataset.pageFlow = String(pR);
      proseR.dataset.prosePage = String(pR);

      const folioL = newPgL.querySelector<HTMLElement>('.folio-l')!;
      folioL.textContent = String(pL);
      const turnL = newPgL.querySelector<HTMLElement>(
        '[data-turn-slot="left"]'
      )!;
      const btnL = turnL.firstElementChild as HTMLButtonElement;
      btnL.dataset.flipTo = String(s - 1);
      btnL.textContent = `\u2190 Turn back to Page ${pL - 1}`;

      const folioR = newPgR.querySelector<HTMLElement>('.folio-r')!;
      folioR.textContent = String(pR);
      const turnR = newPgR.querySelector<HTMLElement>(
        '[data-turn-slot="right"]'
      )!;

      appendPageNodes(proseL, s * 2);
      appendPageNodes(proseR, s * 2 + 1);
      configureRightTurnSlot(turnR, s);

      if (footerPageIdx === s * 2 + 1) {
        const footerClone = masterFooter.cloneNode(true) as HTMLElement;
        const bottomR = newPgR.querySelector<HTMLElement>(
          '.article-page-bottom'
        );
        newPgR.insertBefore(footerClone, bottomR);
      }

      return section;
    };

    // 6. Deck Virtualization (3.2):
    // Populate Spread 0 (#spread-0 holds #article-prose-root) and lazily mount only [activeSpreadIndex - 1, activeSpreadIndex, activeSpreadIndex + 1]
    appendPageNodes(proseRoot, 0);
    appendPageNodes(pg2Prose, 1);
    proseRoot.removeAttribute('data-paginating');
    configureRightTurnSlot(pg2Turn, 0);
    if (footerPageIdx === 1) {
      const footerClone = masterFooter.cloneNode(true) as HTMLElement;
      pg2.insertBefore(footerClone, pg2Bottom);
    }

    if (stacked) {
      spread0.style.display = prevSpread0Display;
    }

    if (latestSpreadCache) {
      latestSpreadCache.length = 0;
    }
    const spreadCache: (HTMLElement | null)[] = new Array(totalSpreads).fill(
      null
    );
    spreadCache[0] = spread0;
    latestSpreadCache = spreadCache;

    const getOrCreateSpread = (s: number): HTMLElement | null => {
      if (pgSignal.aborted) return null;
      if (s < 0 || s >= totalSpreads) return null;
      let sheet = spreadCache[s];
      if (!sheet) {
        sheet = buildAndPopulateSpread(s);
        spreadCache[s] = sheet;
      }
      return sheet;
    };

    const syncWindow = (centerIdx: number, extraIdx?: number): boolean => {
      if (pgSignal.aborted) return false;
      const keep = new Set<number>([0]);
      for (let s = centerIdx - 1; s <= centerIdx + 1; s++) {
        if (s >= 0 && s < totalSpreads) keep.add(s);
      }
      if (
        extraIdx !== undefined &&
        extraIdx >= 0 &&
        extraIdx < totalSpreads
      ) {
        keep.add(extraIdx);
      }

      const mountedSheets = deck.querySelectorAll<HTMLElement>('.sheet');
      for (let i = 0; i < mountedSheets.length; i++) {
        const el = mountedSheets[i];
        const sIdx = parseInt(el.dataset.spreadIndex || '0', 10);
        if (sIdx > 0 && !keep.has(sIdx)) {
          el.remove();
        }
      }

      const frag = document.createDocumentFragment();
      let hasNew = false;
      const sortedKeep = Array.from(keep).sort((a, b) => a - b);
      for (let i = 0; i < sortedKeep.length; i++) {
        const sIdx = sortedKeep[i];
        if (sIdx === 0) continue;
        const sheet = getOrCreateSpread(sIdx);
        if (sheet && !sheet.isConnected) {
          frag.appendChild(sheet);
          hasNew = true;
        }
      }
      if (hasNew) {
        deck.appendChild(frag);
      }
      return hasNew;
    };

    const virtualDeck: VirtualDeckController = {
      totalSpreads,
      getSpread: getOrCreateSpread,
      syncWindow,
      idToSpreadIndex,
    };

    if (activeEngine) {
      activeEngine.setVirtualDeck(virtualDeck, initialTargetSpread);
    } else {
      syncWindow(initialTargetSpread);
    }

    if (pgSignal.aborted || myRunId !== paginationRunId) return;

    const firstSpreadMs = Number((performance.now() - t0).toFixed(2));
    const durationMs = firstSpreadMs;
    const wallDurationMs = firstSpreadMs;

    performance.measure(measureName, markStart);
    perfReport.passCount = passNum;
    perfReport.totalDurationMs = Number(
      (perfReport.totalDurationMs + durationMs).toFixed(2)
    );
    perfReport.lastSpreadCount = totalSpreads;
    perfReport.passes.push({
      pass: passNum,
      reason,
      firstSpreadMs,
      durationMs,
      wallDurationMs,
      fromCache,
      spreads: totalSpreads,
      pages: totalSpreads * 2,
      domNodes: deck.querySelectorAll('*').length,
    });

    viewport.dataset.articlePaginated = 'true';
    window.dispatchEvent(new CustomEvent('book:paginated'));
  };

  // 2.1 Coalesce all repagination triggers through a single debounced scheduler + re-entrancy guard
  const runPagination = async (reason = 'initial'): Promise<void> => {
    if (pgSignal.aborted || !document.body.contains(viewport)) return;
    if (isPaginating) {
      queuedReason = reason;
      return;
    }
    isPaginating = true;
    try {
      runPaginationPass(reason);
    } finally {
      isPaginating = false;
      if (queuedReason && !pgSignal.aborted && document.body.contains(viewport)) {
        const nextReason = queuedReason;
        queuedReason = null;
        schedulePagination(nextReason, 16);
      } else {
        queuedReason = null;
      }
    }
  };

  const schedulePagination = (reason: string, delayMs = 60): void => {
    if (pgSignal.aborted) return;
    pendingReason = reason;
    window.clearTimeout(scheduleTimer);
    scheduleTimer = window.setTimeout(() => {
      scheduleTimer = 0;
      if (pgSignal.aborted) return;
      const r = pendingReason || reason;
      pendingReason = '';
      void runPagination(r);
    }, delayMs);
  };

  // Gate initial pagination on preloaded web fonts (with 250ms timeout fallback) so cold load runs exactly 1 pass
  if ('fonts' in document && document.fonts?.ready) {
    if (document.fonts.status === 'loaded') {
      void runPagination('initial');
    } else {
      let timedOut = false;
      const fontReady = document.fonts.ready.then(() => 'fonts' as const);
      const timeout = new Promise<'timeout'>((resolve) => {
        fontFallbackTimer = window.setTimeout(() => {
          fontFallbackTimer = 0;
          resolve('timeout');
        }, 250);
      });
      void Promise.race([fontReady, timeout]).then((winner) => {
        if (pgSignal.aborted) return;
        if (winner === 'timeout') {
          timedOut = true;
          void runPagination('initial');
          void fontReady.then(() => {
            if (!pgSignal.aborted && timedOut) {
              schedulePagination('fonts-ready', 30);
            }
          });
        } else {
          window.clearTimeout(fontFallbackTimer);
          fontFallbackTimer = 0;
          void runPagination('initial');
        }
      });
    }
  } else {
    void runPagination('initial');
  }

  // Reactive re-pagination when viewport resizes
  let lastWidth = window.innerWidth;
  let lastHeight = window.innerHeight;

  window.addEventListener(
    'resize',
    () => {
      if (
        Math.abs(window.innerWidth - lastWidth) < 2 &&
        Math.abs(window.innerHeight - lastHeight) < 2
      ) {
        return;
      }
      lastWidth = window.innerWidth;
      lastHeight = window.innerHeight;
      schedulePagination('resize', 120);
    },
    { passive: true, signal: pgSignal }
  );
}

export function initBookSingleArticle(): void {
  const viewport = document.getElementById('book-viewport');
  if (viewport) {
    initBookFlipEngine();
    initBookArticlePagination();
    return;
  }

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
