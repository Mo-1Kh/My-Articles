// src/lib/vault-utils.ts
// Pure vault, frontmatter, HTML/XML escaping, and Obsidian syntax utilities.
// Zero Astro runtime dependencies so CLI scripts, tests, Remark/Rehype plugins, and route handlers can share them.

import path from 'node:path';

export const ATTACHMENT_DIR_NAMES = new Set([
  'attachments',
  'images',
  'assets',
  'media',
]);

/**
 * Checks if local dev preview mode is enabled (showing drafts and future posts).
 * Active during local development or when PREVIEW=true / SHOW_DRAFTS=true.
 */
export function isPreviewMode(): boolean {
  if (typeof process === 'undefined') return false;
  return (
    process.env.PREVIEW === 'true' ||
    process.env.SHOW_DRAFTS === 'true' ||
    process.env.NODE_ENV === 'development'
  );
}

/**
 * Escapes unsafe characters for HTML text and attribute values.
 */
export function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes unsafe characters for XML/SVG documents (&apos; instead of &#39;).
 */
export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Converts a filename into a clean human-readable label (strips extension and normalizes separators).
 */
export function humanizeFilename(filename: string): string {
  return path
    .parse(filename)
    .name.replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts the article title following priority rules:
 * 1. frontmatter `title`
 * 2. first H1 in markdown (`# Heading`)
 * 3. humanized filename
 */
export function extractTitle(
  rawBody: string,
  id: string,
  frontmatterTitle?: string
): string {
  if (frontmatterTitle && frontmatterTitle.trim() !== '') {
    return frontmatterTitle.trim();
  }

  const h1Match = rawBody.match(/^#\s+(.+)$/m);
  if (h1Match && h1Match[1] && h1Match[1].trim() !== '') {
    return h1Match[1].trim();
  }

  const filename = id.split('/').pop()?.replace(/\.md$/i, '') || id;
  return filename
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/**
 * Extracts the top-level category name from a content-relative path:
 * - Top-level folder name in ./content (capitalized)
 * - Root-level files -> "Uncategorized"
 */
export function extractCategory(id: string): string {
  const normalized = id.replace(/\\/g, '/');
  const parts = normalized.split('/').filter(Boolean);

  if (parts.length <= 1) {
    return 'Uncategorized';
  }

  const topFolder = parts[0];
  return topFolder.charAt(0).toUpperCase() + topFolder.slice(1);
}

/**
 * Checks if a vault entry should be ignored:
 * - .obsidian or any path segment starting with "."
 * - Any file or folder starting with "_"
 * - Attachment-only folders (attachments, images, assets, media)
 * - draft: true (unless allowDrafts is true)
 */
export function shouldIgnoreArticle(
  id: string,
  data?: { draft?: boolean } | null,
  allowDrafts: boolean = isPreviewMode()
): boolean {
  const normalized = id.replace(/\\/g, '/');
  const parts = normalized.split('/');

  if (parts.some((p) => p.startsWith('.') || p.startsWith('_'))) {
    return true;
  }

  if (parts.some((p) => ATTACHMENT_DIR_NAMES.has(p.toLowerCase()))) {
    return true;
  }

  if (data?.draft === true && !allowDrafts) {
    return true;
  }

  return false;
}

/**
 * Parses the inner string of an Obsidian wikilink `[[target#heading|alias]]`.
 */
export function parseObsidianWikilink(inner: string): {
  target: string;
  heading: string;
  alias: string;
} {
  let target = inner;
  let alias = '';
  let heading = '';

  if (target.includes('|')) {
    const parts = target.split('|');
    target = parts[0].trim();
    alias = parts.slice(1).join('|').trim();
  }

  if (target.includes('#')) {
    const parts = target.split('#');
    target = parts[0].trim();
    heading = parts.slice(1).join('#').trim();
  }

  return {
    target: target.trim(),
    heading,
    alias,
  };
}

/**
 * Parses the inner string of an Obsidian image embed `![[image.png|alt text|350]]`.
 */
export function parseObsidianImageEmbed(inner: string): {
  target: string;
  customAlt: string | null;
  explicitWidth: number | null;
} {
  const segments = inner
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  const target = segments[0] || '';
  let explicitWidth: number | null = null;
  let customAlt: string | null = null;

  for (const seg of segments.slice(1)) {
    if (/^\d+(?:x\d+)?$/.test(seg)) {
      explicitWidth = parseInt(seg.split('x')[0], 10);
    } else {
      customAlt = seg;
    }
  }

  return { target, customAlt, explicitWidth };
}

/**
 * Extracts unique tags from frontmatter and inline `#tags` (excluding code blocks, inline code, and Obsidian comments).
 */
export function extractArticleTags(
  rawBody: string,
  rawFrontmatterTags?: string | string[] | null
): string[] {
  const rawFmList = rawFrontmatterTags
    ? Array.isArray(rawFrontmatterTags)
      ? rawFrontmatterTags
      : [rawFrontmatterTags]
    : [];

  const frontmatterTags = rawFmList
    .map((t) => String(t).replace(/^#+/, '').trim())
    .filter(Boolean);

  const bodyWithoutCodeOrComments = rawBody
    .replace(/%%[\s\S]*?%%/g, '')
    .replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, '')
    .replace(/`[^`\n]*`/g, '');

  const inlineTagMatches = [
    ...bodyWithoutCodeOrComments.matchAll(
      /(?<=\s|^)#(\p{L}[\p{L}\p{N}_/-]*)(?=\s|$|[.,;:!?])/gu
    ),
  ].map((m) => m[1]);

  return Array.from(new Set([...frontmatterTags, ...inlineTagMatches]));
}
