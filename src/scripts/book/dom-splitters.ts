// src/scripts/book/dom-splitters.ts
// Pure-read binary-search DOM block splitters and slice builders for code blocks,
// tables, tokenized paragraphs/inline sequences, and recursive boxes (lists, blockquotes, callouts).

export function isHeadingElement(el: Element | null | undefined): boolean {
  if (!el) return false;
  return /^H[1-6]$/.test(el.tagName);
}

export function isCodeBlockElement(el: Element | null | undefined): boolean {
  if (!el) return false;
  return (
    el.classList.contains('code-block-container') ||
    (el.tagName === 'PRE' && !el.classList.contains('mermaid'))
  );
}

export function getBlockTopMarginEm(el: HTMLElement): number {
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

export function getBlockBottomMarginEm(el: HTMLElement): number {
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
export function normalizeRawArticleBlocks(rawChildren: Element[]): HTMLElement[] {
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

export type SubSliceSpec =
  | { k: 'seg'; i: number }
  | { k: 'p'; i: number; s: number; e: number; h: boolean; t: boolean }
  | { k: 'c'; i: number; s: number; e: number; c: boolean }
  | { k: 't'; i: number; s: number; e: number; c: boolean }
  | { k: 'box'; i: number; c: boolean; items: SubSliceSpec[] };

export type SplitNodeDescriptor =
  | number
  | { k: 'c' | 't'; b: number; s: number; e: number; c: boolean }
  | { k: 'p'; b: number; s: number; e: number; h: boolean; t: boolean }
  | { k: 'box'; b: number; c: boolean; items: SubSliceSpec[] };

export interface CodeMeasureCache {
  lineSpans: HTMLElement[];
  lineTops: number[];
  lineBottoms: number[];
  shellOverhead: number;
}

export interface TableMeasureCache {
  rows: HTMLTableRowElement[];
  rowTops: number[];
  rowBottoms: number[];
  headOverhead: number;
  botOverhead: number;
}

export interface ParagraphToken {
  kind: 'text' | 'node';
  text?: string;
  textNode?: Text;
  startOffset?: number;
  endOffset?: number;
  node?: Node;
  hasInk: boolean;
}

export interface TokenSequenceMeasureCache {
  tokens: ParagraphToken[];
  top: number;
  bottom: number;
  range: Range;
}

export type FlowSegment =
  | { kind: 'el'; el: HTMLElement }
  | { kind: 'inline'; nodes: ChildNode[] };

export interface FlowContainerMeta {
  segments: FlowSegment[];
  segRects: (DOMRect | null)[];
  isCallout: boolean;
  calloutTitleEl: HTMLElement | null;
  calloutContentEl: HTMLElement | null;
  boxRect: DOMRect;
  padTopBorder: number;
  padBotBorder: number;
}

export interface PaginationMeasureCtx {
  codeMap: WeakMap<HTMLElement, CodeMeasureCache>;
  tableMap: WeakMap<HTMLElement, TableMeasureCache>;
  tokenKeyMap: WeakMap<object, TokenSequenceMeasureCache>;
  flowMap: WeakMap<HTMLElement, FlowContainerMeta>;
  inlineKeyMap: WeakMap<FlowSegment, object>;
}

export function createMeasureCtx(): PaginationMeasureCtx {
  return {
    codeMap: new WeakMap(),
    tableMap: new WeakMap(),
    tokenKeyMap: new WeakMap(),
    flowMap: new WeakMap(),
    inlineKeyMap: new WeakMap(),
  };
}

export interface MeasuredSplitStep {
  fittingEl: HTMLElement;
  fitHeight: number;
  nextCursor: number[];
  isComplete: boolean;
  descriptor: SplitNodeDescriptor;
}

export interface SubSplitResult {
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

export function buildCodeSlice(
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

export function buildTableSlice(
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

export function tokenizeNodes(nodes: ChildNode[]): ParagraphToken[] {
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

export function buildFragmentFromTokens(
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

export function buildParagraphElementSlice(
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

  const inkIndices: number[] = [];
  for (let i = effStart; i < total; i++) {
    if (tokens[i].hasInk) inkIndices.push(i);
  }
  if (inkIndices.length < 4) return null;

  let lo = 1;
  let hi = inkIndices.length - 3;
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

export function materializeBoxSpec(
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
    return splitBoxMeasured(
      el,
      segIdx,
      cursor,
      availableHeight,
      lineH,
      baseEm,
      allowOrphan,
      ctx
    );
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

export function splitBlockMeasured(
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

export function materializeDescriptor(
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
