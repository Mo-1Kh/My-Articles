// src/scripts/book/flip-engine.ts
// Pure 2D Live-DOM Center-Edge Flipbook Engine (450ms scroll/button/swipe/keyboard flip)
// and right-margin pagerail synchronization.

import {
  clipRectToHalfPlane,
  easeInOutCubic,
  isReducedMotion,
  isStackedView,
  type Point2D,
} from './media-queries';
import { initSpreadPressAndPlatePhysics } from './press-physics';

export type FlipDirection = 'next' | 'prev';

export interface ActiveFlip {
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

export interface VirtualDeckController {
  totalSpreads: number;
  idToSpreadIndex: Map<string, number>;
  getSpread: (spreadIdx: number) => HTMLElement | null;
  syncWindow: (centerIdx: number, extraIdx?: number) => boolean;
}

export class Book2DFlipEngine {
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
  private cleanupPressPhysics: (() => void) | null = null;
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
    this.cleanupPressPhysics = initSpreadPressAndPlatePhysics({
      viewport: this.viewport,
      getSheets: () => this.getSheets(),
      getInitialSheet: () => this.getSheetForSpread(this.activeSpreadIndex),
      signal: this.abortController.signal,
    });
    this.syncRailAndProgress();
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.cleanupPressPhysics?.();
    this.cleanupPressPhysics = null;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.abortController.abort();
    this.virtualDeck = null;
    this.activeFlip = null;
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
    this.syncRailAndProgress(this.activeSpreadIndex, total);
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

    const p = Math.max(0.001, Math.min(0.999, flip.progress));
    const u = 1 - p;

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
      this.syncRailAndProgress();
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
        this.syncRailAndProgress();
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

    this.syncRailAndProgress(targetIndex);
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
      this.syncRailAndProgress();
      window.dispatchEvent(new CustomEvent('book:paginated'));
    }
  };

  private syncRailAndProgress(
    displayIndex = this.activeSpreadIndex,
    expectedTotalSpreads?: number
  ): void {
    const totalSpreads = expectedTotalSpreads ?? this.getTotalSpreads();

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
          this.syncRailAndProgress();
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
