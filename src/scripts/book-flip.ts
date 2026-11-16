/**
 * src/scripts/book-flip.ts
 * Lifecycle entry point coordinating the Risograph Open-Book 2D Flip Engine,
 * Article Paginator, and Single-Sheet Press Animation.
 */

import { startBookArticlePaginator } from './book/article-paginator';
import { Book2DFlipEngine } from './book/flip-engine';
import { initSingleSheetPressPrint } from './book/press-physics';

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

export function initBookArticlePagination(): void {
  const viewport = document.getElementById('book-viewport');
  const deck = document.getElementById('deck-real');
  if (!viewport || !deck || viewport.dataset.articleBook !== 'true') return;
  if (viewport.dataset.articlePaginated === 'true') return;
  viewport.dataset.articlePaginated = 'true';

  if (paginationAbort) {
    paginationAbort.abort();
    paginationAbort = null;
  }

  paginationAbort = startBookArticlePaginator(
    viewport,
    deck,
    () => activeEngine
  );
}

export function initBookSingleArticle(): void {
  const viewport = document.getElementById('book-viewport');
  if (viewport) {
    initBookFlipEngine();
    initBookArticlePagination();
    return;
  }

  initSingleSheetPressPrint();
}
