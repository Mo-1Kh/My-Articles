import type { CategoryGroup } from './articles';
import { generateExcerpt } from './excerpt';
import { getPath } from '../../site.config';

export type RisoInk = 'yellow' | 'blue' | 'red' | 'black';
export type RisoPaper = 'newsprint' | 'bone';

export interface BookArticleEntry {
  title: string;
  url: string;
  publishedIso: string;
  formattedDate: string;
  excerpt: string;
  draft?: boolean;
  isScheduled?: boolean;
  isHeavy?: boolean;
}

export interface BookCategorySlice {
  categoryIndex: number; // 1-based category index
  name: string;
  slug: string;
  totalCount: number;
  continued: boolean;
  articles: BookArticleEntry[];
}

export interface BookContentsPage {
  pageNumber: number; // 3, 4, 5, 6, ...
  side: 'left' | 'right';
  isFirstContentsPage: boolean;
  isLastContentsPage: boolean;
  isEmptyState?: boolean;
  slices: BookCategorySlice[];
}

export interface BookContentsSpread {
  spreadIndex: number; // 1, 2, ... (since 0 is the Cover+Hero spread)
  leftPage: BookContentsPage;
  rightPage: BookContentsPage;
  inks: [RisoInk, RisoInk];
  paper: RisoPaper;
  mx: string;
  my: string;
}

const SPREAD_INK_ROTATION: [RisoInk, RisoInk][] = [
  ['yellow', 'blue'],
  ['blue', 'black'],
  ['yellow', 'red'],
  ['red', 'black'],
];

const SPREAD_PAPER_ROTATION: RisoPaper[] = ['newsprint', 'newsprint'];

/**
 * Formats a Date as YYYY-MM-DD (matching src/pages/index.astro).
 */
export function formatBookDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Deterministic misregistration offsets per spread index.
 */
function spreadOffsets(spreadIndex: number): { mx: string; my: string } {
  const seeds = [
    { mx: '1.45px', my: '-1.10px' },
    { mx: '-1.60px', my: '1.25px' },
    { mx: '1.20px', my: '1.40px' },
    { mx: '-1.35px', my: '-1.15px' },
  ];
  return seeds[spreadIndex % seeds.length];
}

/**
 * Vertical budget per page in container-query width units (`cqw`).
 * A spread has aspect-ratio 1.45 -> total height ~68.96cqw, minus top/bottom padding (8.6cqw)
 * and bottom turn navigation (~4.5cqw).
 * Page 3 also has the "Contents" masthead banner (~7cqw), so it has ~48cqw of room,
 * while subsequent pages (Page 4, 5, 6, ...) have ~55cqw of room.
 */
const FIRST_PAGE_BUDGET = 48;
const STANDARD_PAGE_BUDGET = 55;
const CATEGORY_HEADER_COST = 5.2;
const ARTICLE_BASE_COST = 3.1;

function estimateArticleCost(entry: BookArticleEntry): number {
  // Excerpts are clamped to at most 2 lines via `-webkit-line-clamp: 2`
  const excerptLines = entry.excerpt
    ? Math.min(2, Math.ceil(entry.excerpt.length / 48))
    : 0;
  return ARTICLE_BASE_COST + excerptLines * 1.65;
}

/**
 * Converts raw CategoryGroup[] from src/lib/articles.ts into paginated
 * two-page spreads starting at Page 3 (Spread 2), filling each page completely
 * before advancing to the next page.
 */
export function paginateBookContents(categoryGroups: CategoryGroup[]): BookContentsSpread[] {
  const pages: BookContentsPage[] = [];

  const createEmptyPage = (pageNumber: number): BookContentsPage => ({
    pageNumber,
    side: pageNumber % 2 === 1 ? 'left' : 'right',
    isFirstContentsPage: pageNumber === 3,
    isLastContentsPage: false,
    slices: [],
  });

  if (categoryGroups.length === 0) {
    const leftPage = createEmptyPage(3);
    leftPage.isEmptyState = true;
    const rightPage = createEmptyPage(4);
    rightPage.isLastContentsPage = true;

    return [
      {
        spreadIndex: 1,
        leftPage,
        rightPage,
        inks: SPREAD_INK_ROTATION[0],
        paper: SPREAD_PAPER_ROTATION[0],
        ...spreadOffsets(1),
      },
    ];
  }

  let currentPage = createEmptyPage(3);
  let remainingBudget = FIRST_PAGE_BUDGET;

  const pushCurrentPageAndStartNext = () => {
    pages.push(currentPage);
    const nextNum = currentPage.pageNumber + 1;
    currentPage = createEmptyPage(nextNum);
    remainingBudget = STANDARD_PAGE_BUDGET;
  };

  categoryGroups.forEach((group, groupIdx) => {
    const categoryIndex = groupIdx + 1;
    const entries: BookArticleEntry[] = group.articles.map((article) => {
      const excerpt =
        article.description && article.description.trim() !== ''
          ? article.description.trim()
          : generateExcerpt(article.rawBody, 120);
      return {
        title: article.title,
        url: getPath(`/${group.slug}/${article.slug}/`),
        publishedIso: article.publishedDate.toISOString(),
        formattedDate: formatBookDate(article.publishedDate),
        excerpt,
        draft: article.draft,
        isScheduled: article.isScheduled,
        isHeavy: article.rawBody.length > 30000,
      };
    });

    let articleCursor = 0;
    let isContinuation = false;

    while (articleCursor < entries.length) {
      const firstEntryCost = estimateArticleCost(entries[articleCursor]);

      // Ensure at least the category header + 1 article can fit on the current page;
      // if not (and the page already has content), advance to a fresh page.
      if (
        currentPage.slices.length > 0 &&
        remainingBudget < CATEGORY_HEADER_COST + firstEntryCost
      ) {
        pushCurrentPageAndStartNext();
      }

      remainingBudget -= CATEGORY_HEADER_COST;
      const sliceArticles: BookArticleEntry[] = [];

      while (articleCursor < entries.length) {
        const entry = entries[articleCursor];
        const cost = estimateArticleCost(entry);
        if (sliceArticles.length > 0 && remainingBudget < cost) {
          break;
        }
        sliceArticles.push(entry);
        remainingBudget -= cost;
        articleCursor++;
      }

      currentPage.slices.push({
        categoryIndex,
        name: group.name,
        slug: group.slug,
        totalCount: entries.length,
        continued: isContinuation,
        articles: sliceArticles,
      });

      if (articleCursor < entries.length) {
        isContinuation = true;
        pushCurrentPageAndStartNext();
      }
    }
  });

  if (currentPage.slices.length > 0 || pages.length === 0) {
    pages.push(currentPage);
  }

  // Ensure an even number of contents pages so every spread has a left & right page
  if (pages.length % 2 === 1) {
    const fillerPage = createEmptyPage(pages[pages.length - 1].pageNumber + 1);
    pages.push(fillerPage);
  }

  pages[pages.length - 1].isLastContentsPage = true;

  // Pair pages into two-page spreads
  const spreads: BookContentsSpread[] = [];
  for (let i = 0; i < pages.length; i += 2) {
    const spreadIndex = i / 2 + 1; // 1-based because Spread 0 is Cover+Hero
    spreads.push({
      spreadIndex,
      leftPage: pages[i],
      rightPage: pages[i + 1],
      inks: SPREAD_INK_ROTATION[(spreadIndex - 1) % SPREAD_INK_ROTATION.length],
      paper: SPREAD_PAPER_ROTATION[(spreadIndex - 1) % SPREAD_PAPER_ROTATION.length],
      ...spreadOffsets(spreadIndex),
    });
  }

  return spreads;
}
