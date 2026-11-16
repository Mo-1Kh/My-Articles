import { getCollection, type CollectionEntry } from 'astro:content';
import { getPath } from '../../site.config';
import fs from 'node:fs';
import path from 'node:path';
import { resolveArticleDates } from './git-dates';
import { slugify } from './slug.js';
import {
  extractArticleTags,
  extractCategory,
  extractTitle,
  isPreviewMode,
  shouldIgnoreArticle,
} from './vault-utils.js';

export {
  slugify,
  isPreviewMode,
  extractTitle,
  extractCategory,
  shouldIgnoreArticle,
};

export interface Article {
  id: string;
  slug: string;
  category: string;
  categorySlug: string;
  title: string;
  description: string;
  publishedDate: Date;
  modifiedDate?: Date;
  draft: boolean;
  isScheduled?: boolean;
  rawBody: string;
  url: string;
  tags: string[];
  lang: string;
  dir: 'ltr' | 'rtl';
  redirects: string[];
  entry: CollectionEntry<'articles'>;
}

export interface CategoryGroup {
  name: string;
  slug: string;
  articles: Article[];
  oldestDate: Date;
  latestDate: Date;
}

let cachedArticlesPromise: Promise<Article[]> | null = null;

/**
 * Fetches all valid articles from the content collection.
 * Memoized during production builds so multiple route generators don't re-parse the vault.
 */
export async function getArticles(): Promise<Article[]> {
  if (!isPreviewMode() && cachedArticlesPromise) {
    return cachedArticlesPromise;
  }
  const promise = computeArticles();
  if (!isPreviewMode()) {
    cachedArticlesPromise = promise;
  }
  return promise;
}

async function computeArticles(): Promise<Article[]> {
  const entries = await getCollection('articles');
  const validArticles: Article[] = [];

  for (const entry of entries) {
    if (shouldIgnoreArticle(entry.id, entry.data)) {
      continue;
    }

    const rawBody = entry.body || '';
    const category = extractCategory(entry.id);
    const categorySlug = slugify(category);
    const title = extractTitle(rawBody, entry.id, entry.data?.title);

    const fallbackSlug = entry.id.split('/').pop()?.replace(/\.md$/i, '') || entry.id;
    const finalSlug = slugify(entry.data?.slug || fallbackSlug);

    let resolvedFilePath = entry.filePath
      ? path.resolve(process.cwd(), entry.filePath)
      : path.join(process.cwd(), 'content', entry.id);
    if (!fs.existsSync(resolvedFilePath) && fs.existsSync(`${resolvedFilePath}.md`)) {
      resolvedFilePath = `${resolvedFilePath}.md`;
    }
    if (!fs.existsSync(resolvedFilePath)) {
      const dir = path.dirname(resolvedFilePath);
      const targetLower = `${path.basename(resolvedFilePath).replace(/\.md$/i, '').toLowerCase()}.md`;
      if (fs.existsSync(dir)) {
        const match = fs.readdirSync(dir).find((f) => f.toLowerCase() === targetLower);
        if (match) {
          resolvedFilePath = path.join(dir, match);
        }
      }
    }
    if (!fs.existsSync(resolvedFilePath)) {
      continue;
    }

    const dates = resolveArticleDates(resolvedFilePath, {
      published: entry.data?.published ?? entry.data?.publishDate,
      modified: entry.data?.modified ?? entry.data?.modifiedDate,
      minor: entry.data?.minor,
    });

    if (dates.isFuture && !isPreviewMode()) {
      continue;
    }

    const publishedDate = dates.published;
    const modifiedDate = dates.modified;
    const url = getPath(`/${categorySlug}/${finalSlug}/`);
    const tags = extractArticleTags(rawBody, entry.data?.tags);

    validArticles.push({
      id: entry.id,
      slug: finalSlug,
      category,
      categorySlug,
      title,
      description: entry.data?.description || '',
      publishedDate,
      modifiedDate,
      draft: entry.data?.draft === true,
      isScheduled: dates.isFuture,
      rawBody,
      url,
      tags,
      lang: entry.data?.lang || 'en',
      dir: entry.data?.dir === 'rtl' ? 'rtl' : 'ltr',
      redirects: Array.isArray(entry.data?.redirects) ? entry.data.redirects : [],
      entry,
    });
  }

  return validArticles;
}

export interface TagGroup {
  name: string;
  slug: string;
  articles: Article[];
}

/**
 * Groups articles by tag for /tags/[tag]/ hub pages.
 */
export async function getAllTags(): Promise<TagGroup[]> {
  const articles = await getArticles();
  const map = new Map<string, { name: string; articles: Article[] }>();

  for (const article of articles) {
    for (const rawTag of article.tags) {
      const tagSlug = slugify(rawTag);
      if (!tagSlug) continue;
      const existing = map.get(tagSlug);
      if (existing) {
        existing.articles.push(article);
      } else {
        map.set(tagSlug, { name: rawTag, articles: [article] });
      }
    }
  }

  const groups: TagGroup[] = [];
  for (const [slug, { name, articles: tagArticles }] of map.entries()) {
    tagArticles.sort((a, b) => b.publishedDate.getTime() - a.publishedDate.getTime());
    groups.push({ name, slug, articles: tagArticles });
  }

  groups.sort((a, b) => b.articles.length - a.articles.length || a.name.localeCompare(b.name));
  return groups;
}

/**
 * Groups and sorts articles for the Home Page:
 * - Articles within category: OLDEST to NEWEST by published date
 * - Categories: NEWEST to OLDEST by the published date of the latest article in each category
 */
export async function getGroupedCategories(): Promise<CategoryGroup[]> {
  const articles = await getArticles();
  const map = new Map<string, Article[]>();

  for (const article of articles) {
    const list = map.get(article.category) || [];
    list.push(article);
    map.set(article.category, list);
  }

  const groups: CategoryGroup[] = [];

  for (const [name, groupArticles] of map.entries()) {
    groupArticles.sort((a, b) => a.publishedDate.getTime() - b.publishedDate.getTime());

    groups.push({
      name,
      slug: slugify(name),
      articles: groupArticles,
      oldestDate: groupArticles[0].publishedDate,
      latestDate: groupArticles[groupArticles.length - 1].publishedDate,
    });
  }

  groups.sort((a, b) => {
    const diff = b.latestDate.getTime() - a.latestDate.getTime();
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });

  return groups;
}
