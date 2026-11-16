import type { CategoryGroup } from './articles';
import { generateExcerpt } from './excerpt';
import { getPath } from '../../site.config';
import {
  TOC_INK_ROTATION,
  getTocSpreadOffsets,
  formatBookDate,
  type RisoInk,
  type RisoPaper,
} from './book-theme';

export { formatBookDate, type RisoInk, type RisoPaper };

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

const SPREAD_INK_ROTATION = TOC_INK_ROTATION;
const SPREAD_PAPER_ROTATION: RisoPaper[] = ['newsprint', 'newsprint'];
const spreadOffsets = getTocSpreadOffsets;

/**
 * Vertical budget per page in container-query width units (`cqw`).
 * A spread has aspect-ratio 1.52 -> total height ~65.79cqw, minus top/bottom padding (6.6cqw)
 * and bottom turn navigation / colophon (~3.9cqw).
 * Page 3 also has the "Content" masthead banner (~7.9cqw), so it has ~46.5cqw of room,
 * while subsequent pages (Page 4, 5, 6, ...) have ~53.5cqw of safe room.
 */
const FIRST_PAGE_BUDGET = 46.5;
const STANDARD_PAGE_BUDGET = 53.5;
const SECTION_GAP_COST = 1.55;
const CATEGORY_HEADER_COST = 2.95;
const ARTICLE_LIST_GAP = 0.88;

function estimateArticleCost(entry: BookArticleEntry): number {
  // Article titles wrap around ~41 chars in Source Serif 4 at 1.48cqw alongside date metadata
  const titleLines = Math.max(1, Math.ceil(entry.title.length / 41));
  const titleHeight = titleLines * 1.9;
  // Excerpts are clamped to at most 2 lines via `-webkit-line-clamp: 2`
  const excerptLines = entry.excerpt
    ? Math.min(2, Math.ceil(entry.excerpt.length / 54))
    : 0;
  const excerptHeight = excerptLines > 0 ? 0.24 + excerptLines * 1.74 : 0;
  return titleHeight + excerptHeight;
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
      const sectionGap = currentPage.slices.length > 0 ? SECTION_GAP_COST : 0;
      const headerCost = isContinuation ? 0 : CATEGORY_HEADER_COST;

      // Ensure at least the category header (for a new category) + 1 article can fit;
      // if not (and the page already has content), advance to a fresh page.
      if (
        currentPage.slices.length > 0 &&
        remainingBudget < sectionGap + headerCost + firstEntryCost
      ) {
        pushCurrentPageAndStartNext();
      }

      const activeSectionGap = currentPage.slices.length > 0 ? SECTION_GAP_COST : 0;
      remainingBudget -= activeSectionGap + headerCost;
      const sliceArticles: BookArticleEntry[] = [];

      while (articleCursor < entries.length) {
        const entry = entries[articleCursor];
        const itemGap = sliceArticles.length > 0 ? ARTICLE_LIST_GAP : 0;
        const cost = itemGap + estimateArticleCost(entry);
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
