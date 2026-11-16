// src/scripts/book/article-paginator.ts
// Measure-Once Open-Book Article Paginator with sessionStorage page-break descriptor caching,
// virtualized spread windowing, font-ready gating, and reading position preservation across resizes.

import { getArticleSpreadTheme } from '../../lib/book-theme';
import {
  createMeasureCtx,
  getBlockBottomMarginEm,
  getBlockTopMarginEm,
  isCodeBlockElement,
  isHeadingElement,
  materializeDescriptor,
  normalizeRawArticleBlocks,
  splitBlockMeasured,
  type SplitNodeDescriptor,
} from './dom-splitters';
import type { Book2DFlipEngine, VirtualDeckController } from './flip-engine';
import { isStackedView } from './media-queries';

interface CachedPaginationPlan {
  footerPageIdx: number;
  pages: SplitNodeDescriptor[][];
}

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

export function startBookArticlePaginator(
  viewport: HTMLElement,
  deck: HTMLElement,
  getActiveEngine: () => Book2DFlipEngine | null
): AbortController | null {
  const spread0 = deck.querySelector<HTMLElement>('#spread-0');
  const proseRoot = spread0?.querySelector<HTMLElement>('#article-prose-root');
  const initialFooterEl =
    spread0?.querySelector<HTMLElement>('#article-book-foot');
  const pg1 = spread0?.querySelector<HTMLElement>('.pg-l');
  const pg2 = spread0?.querySelector<HTMLElement>('.pg-r');
  if (!spread0 || !proseRoot || !initialFooterEl || !pg1 || !pg2) return null;

  const siteName = viewport.dataset.siteName || "Mo's Articles";
  const category = viewport.dataset.category || 'Article';
  const articleTitle = viewport.dataset.articleTitle || 'Article';
  const articleSlug = viewport.dataset.articleSlug || window.location.pathname;
  const homeUrl = viewport.dataset.homeUrl || '/';
  const articleIndex = parseInt(viewport.dataset.articleIndex || '0', 10) || 0;

  const masterFooter = initialFooterEl;
  masterFooter.remove();

  const masterBlocks = normalizeRawArticleBlocks(
    Array.from(proseRoot.children)
  );
  proseRoot.textContent = '';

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

  const paginationAbort = new AbortController();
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

    // Preserve reading position across repagination before removing spreads
    const activeEngine = getActiveEngine();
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

    // Read static page-box dimensions from pg1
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
      const measureCtx = createMeasureCtx();
      const stageFrag = document.createDocumentFragment();
      for (let i = 0; i < numBlocks; i++) {
        stageFrag.appendChild(masterBlocks[i]);
      }
      pg2Prose.classList.add('dropcap-article');
      pg2Prose.appendChild(stageFrag);
      pg2.insertBefore(masterFooter, pg2Bottom);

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
      const { lt, dk, mx, my } = getArticleSpreadTheme(articleIndex + s);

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

    const currentEngine = getActiveEngine();
    if (currentEngine) {
      currentEngine.setVirtualDeck(virtualDeck, initialTargetSpread);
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

  // Coalesce all repagination triggers through a single debounced scheduler + re-entrancy guard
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

  // Gate initial pagination on preloaded web fonts (with 250ms timeout fallback)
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

  return paginationAbort;
}
