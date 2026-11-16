// src/plugins/rehype-article-enhancements.ts
// Build-time rehype plugin that performs DOM enhancements:
// 1. Wraps Shiki <pre class="astro-code"> blocks in .code-block-container with language label & copy button
// 2. Appends .heading-anchor permalink links to <h2> and <h3> elements with an id
// 3. Adds target="_blank", rel="noopener noreferrer", external icon SVG, and .sr-only label to external links
// 4. Adds zoomable class and keyboard/screen-reader attributes to article <img> elements

import { visit } from 'unist-util-visit';
import { getSiteOrigin } from '../../site.config.ts';

export interface HastText {
  type: 'text';
  value: string;
}

export interface HastElement {
  type: 'element';
  tagName: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

export interface HastRoot {
  type: 'root';
  children: HastNode[];
}

export type HastNode = HastElement | HastText | { type: string; [key: string]: unknown };

function extractText(node: HastNode | null | undefined): string {
  if (!node) return '';
  if (node.type === 'text' && typeof (node as HastText).value === 'string') {
    return (node as HastText).value;
  }
  const children = (node as HastElement).children;
  if (Array.isArray(children)) {
    return children.map(extractText).join('');
  }
  return '';
}

function getClassList(node: HastElement | null | undefined): string[] {
  const cls = node?.properties?.className ?? node?.properties?.class;
  if (Array.isArray(cls)) return cls.map(String);
  if (typeof cls === 'string') return cls.split(/\s+/).filter(Boolean);
  return [];
}

function createExternalLinkIconSvg(): HastElement {
  return {
    type: 'element',
    tagName: 'svg',
    properties: {
      className: ['external-link-icon'],
      'aria-hidden': 'true',
      focusable: 'false',
    },
    children: [],
  };
}

export function rehypeArticleEnhancements() {
  const siteOrigin = getSiteOrigin();
  let siteHost = '';
  try {
    siteHost = new URL(siteOrigin).host;
  } catch {
    siteHost = '';
  }

  return (tree: HastRoot | HastNode) => {
    visit(
      tree,
      'element',
      (node: HastElement, index: number | undefined, parent: HastElement | HastRoot | undefined) => {
        if (!node || typeof node !== 'object') return;

        // 1. Wrap Shiki <pre class="astro-code"> in .code-block-container
        if (node.tagName === 'pre' && parent && Array.isArray(parent.children) && typeof index === 'number') {
          const classes = getClassList(node);
          const parentClasses = parent.type === 'element' ? getClassList(parent as HastElement) : [];
          if (
            classes.includes('astro-code') &&
            !classes.includes('mermaid') &&
            !parentClasses.includes('code-block-container')
          ) {
            let lang = String(
              node.properties?.dataLanguage || node.properties?.['data-language'] || ''
            ).trim();
            if (!lang) {
              for (const cls of classes) {
                if (cls.startsWith('lang-') || cls.startsWith('language-')) {
                  lang = cls.replace(/^(lang-|language-)/, '');
                  break;
                }
              }
            }
            if (!lang) lang = 'code';

            const headerNode: HastElement = {
              type: 'element',
              tagName: 'div',
              properties: { className: ['code-block-header'] },
              children: [
                {
                  type: 'element',
                  tagName: 'span',
                  properties: { className: ['code-lang-label'] },
                  children: [{ type: 'text', value: lang }],
                },
                {
                  type: 'element',
                  tagName: 'button',
                  properties: {
                    type: 'button',
                    className: ['code-copy-btn'],
                    'aria-label': `Copy ${lang} code`,
                  },
                  children: [
                    {
                      type: 'element',
                      tagName: 'span',
                      properties: { className: ['copy-text'] },
                      children: [{ type: 'text', value: 'Copy' }],
                    },
                  ],
                },
              ],
            };

            const containerNode: HastElement = {
              type: 'element',
              tagName: 'div',
              properties: { className: ['code-block-container'] },
              children: [headerNode, node],
            };

            parent.children[index] = containerNode;
            return;
          }
        }

        // 2. Append .heading-anchor to h2 and h3 with an id
        if (node.tagName === 'h2' || node.tagName === 'h3') {
          const id = node.properties?.id;
          if (id && Array.isArray(node.children)) {
            const hasAnchor = node.children.some(
              (child) =>
                child?.type === 'element' && getClassList(child as HastElement).includes('heading-anchor')
            );
            if (!hasAnchor) {
              const headingText = extractText(node).trim();
              node.children.push({
                type: 'element',
                tagName: 'a',
                properties: {
                  href: `#${id}`,
                  className: ['heading-anchor'],
                  'aria-label': `Permalink to section: ${headingText}`,
                },
                children: [
                  {
                    type: 'element',
                    tagName: 'span',
                    properties: { 'aria-hidden': 'true' },
                    children: [{ type: 'text', value: '#' }],
                  },
                ],
              });
            }
          }
          return;
        }

        // 3. Enhance external links with target="_blank", rel="noopener noreferrer", icon, and .sr-only text
        if (node.tagName === 'a' && node.properties?.href) {
          const href = String(node.properties.href);
          if (/^https?:\/\//i.test(href)) {
            try {
              const parsed = new URL(href);
              if (!siteHost || parsed.host !== siteHost) {
                node.properties.target = '_blank';
                node.properties.rel = 'noopener noreferrer';
                if (!Array.isArray(node.children)) {
                  node.children = [];
                }
                const hasIcon = node.children.some(
                  (child) =>
                    child?.type === 'element' &&
                    getClassList(child as HastElement).includes('external-link-icon')
                );
                if (!hasIcon) {
                  node.children.push(createExternalLinkIconSvg(), {
                    type: 'element',
                    tagName: 'span',
                    properties: { className: ['sr-only'] },
                    children: [{ type: 'text', value: ' (opens in a new tab)' }],
                  });
                }
              }
            } catch {
              // Leave malformed URLs untouched
            }
          }
          return;
        }

        // 4. Enhance standard markdown <img> elements for delegated ImageLightbox
        if (node.tagName === 'img') {
          if (!node.properties || typeof node.properties !== 'object') {
            node.properties = {};
          }
          const classes = getClassList(node);
          if (!classes.includes('zoomable-image')) {
            node.properties.className = [...classes, 'zoomable-image'];
          }
          if (node.properties.tabindex === undefined && node.properties.tabIndex === undefined) {
            node.properties.tabindex = '0';
          }
          if (node.properties.role === undefined) {
            node.properties.role = 'button';
          }
          if (node.properties['aria-label'] === undefined && node.properties.ariaLabel === undefined) {
            const alt = typeof node.properties.alt === 'string' ? node.properties.alt.trim() : '';
            node.properties['aria-label'] = `Zoom image: ${alt || 'article image'}`;
          }
        }
      }
    );
  };
}
