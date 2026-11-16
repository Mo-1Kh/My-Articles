// src/lib/book-theme.ts
// Centralized Risograph Book UI ink pairs, misregistration offsets, date formatting, and title sizing.

export type RisoInk = 'yellow' | 'blue' | 'red' | 'black';
export type RisoPaper = 'newsprint' | 'bone';

export interface MisregistrationOffset {
  mx: string;
  my: string;
}

export const RISO_COLOR_BAR_STEPS = [100, 70, 40, 15] as const;

export const TOC_INK_ROTATION: readonly [RisoInk, RisoInk][] = [
  ['yellow', 'blue'],
  ['blue', 'black'],
  ['yellow', 'red'],
  ['red', 'black'],
];

export const TOC_SPREAD_OFFSETS: readonly MisregistrationOffset[] = [
  { mx: '1.45px', my: '-1.10px' },
  { mx: '-1.60px', my: '1.25px' },
  { mx: '1.20px', my: '1.40px' },
  { mx: '-1.35px', my: '-1.15px' },
];

export const ARTICLE_INK_PAIRS: readonly [RisoInk, RisoInk][] = [
  ['yellow', 'blue'],
  ['yellow', 'red'],
  ['blue', 'black'],
  ['red', 'black'],
];

export const ARTICLE_OFFSETS: readonly MisregistrationOffset[] = [
  { mx: '1.55px', my: '-1.15px' },
  { mx: '-1.45px', my: '1.20px' },
  { mx: '1.30px', my: '1.35px' },
  { mx: '-1.50px', my: '-1.10px' },
];

export function getTocSpreadOffsets(spreadIndex: number): MisregistrationOffset {
  return TOC_SPREAD_OFFSETS[spreadIndex % TOC_SPREAD_OFFSETS.length];
}

export function getArticleSpreadTheme(index: number): {
  lt: RisoInk;
  dk: RisoInk;
  mx: string;
  my: string;
} {
  const [lt, dk] = ARTICLE_INK_PAIRS[index % ARTICLE_INK_PAIRS.length];
  const { mx, my } = ARTICLE_OFFSETS[index % ARTICLE_OFFSETS.length];
  return { lt, dk, mx, my };
}

/**
 * Formats a Date as YYYY-MM-DD in UTC.
 */
export function formatBookDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Dynamic display title size formula scaled proportionally to --book-base-font-size.
 */
export function computeArticleTitleSizeStyle(title: string): string {
  const mult = Math.min(
    2.35,
    Math.max(1.52, 13.5 / Math.pow(Math.max(1, title.length), 0.48))
  ).toFixed(2);
  return `--fs:calc(var(--book-base-font-size) * ${mult})`;
}
