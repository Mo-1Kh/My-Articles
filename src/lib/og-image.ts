// src/lib/og-image.ts
// Generates 1200x630 coffee-themed Open Graph social share images using SVG & Sharp

import sharp from 'sharp';

interface OgImageOptions {
  title: string;
  category?: string;
  siteName?: string;
  author?: string;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxCharsPerLine: number = 30): string[] {
  const rawWords = text.trim().split(/\s+/).filter(Boolean);
  const words: string[] = [];

  // Hard-break any single word longer than maxCharsPerLine so it never overflows the card
  for (const w of rawWords) {
    if (w.length <= maxCharsPerLine) {
      words.push(w);
    } else {
      for (let i = 0; i < w.length; i += maxCharsPerLine - 1) {
        const chunk = w.slice(i, i + maxCharsPerLine - 1);
        words.push(i + maxCharsPerLine - 1 < w.length ? `${chunk}-` : chunk);
      }
    }
  }

  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      currentLine = candidate;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);

  if (lines.length > 3) {
    const third = lines[2].replace(/[.,;:!?\s-]+$/, '');
    const clipped = third.length >= maxCharsPerLine ? third.slice(0, maxCharsPerLine - 1).trimEnd() : third;
    return [lines[0], lines[1], `${clipped}…`];
  }

  return lines;
}

export async function generateOgImage(options: OgImageOptions): Promise<Buffer> {
  const {
    title,
    category,
    siteName = "Mo's Articles",
    author = 'Mohamed Khairy',
  } = options;

  const hasCategory = Boolean(category && category.trim().length > 0);
  const escapedCategory = hasCategory ? escapeXml(category!.trim().toUpperCase()) : '';
  const escapedSiteName = escapeXml(siteName);
  const escapedAuthor = escapeXml(author);

  const titleLines = wrapText(title, 30);
  const titleYStart = 270 - ((titleLines.length - 1) * 35);

  const titleSpans = titleLines
    .map((line, index) => {
      const y = titleYStart + (index * 70);
      return `<text x="100" y="${y}" font-family="Fraunces, Georgia, 'Times New Roman', 'Noto Sans', 'Noto Sans Arabic', serif" font-size="54" font-weight="600" fill="#E6EDF3" letter-spacing="-0.02em">${escapeXml(line)}</text>`;
    })
    .join('\n');

  const svg = `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Background Gradient (Deep midnight slate #1B1D23) -->
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#14161A" />
      <stop offset="60%" stop-color="#1B1D23" />
      <stop offset="100%" stop-color="#23262E" />
    </linearGradient>

    <!-- Warm Radiant Ambient Glow (Smooth monotonic decay without dark middle spot) -->
    <radialGradient id="glow" cx="80%" cy="25%" r="60%">
      <stop offset="0%" stop-color="#E2B170" stop-opacity="0.18" />
      <stop offset="40%" stop-color="#E2B170" stop-opacity="0.08" />
      <stop offset="70%" stop-color="#E2B170" stop-opacity="0.02" />
      <stop offset="100%" stop-color="#E2B170" stop-opacity="0" />
    </radialGradient>

    <!-- Subtle Grid Pattern -->
    <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
      <circle cx="20" cy="20" r="1" fill="#E2B170" fill-opacity="0.06" />
    </pattern>
  </defs>

  <!-- Background Rectangles -->
  <rect width="1200" height="630" fill="url(#bgGrad)" />
  <rect width="1200" height="630" fill="url(#gridPattern)" />
  <rect width="1200" height="630" fill="url(#glow)" />

  <!-- Outer Frame -->
  <rect x="40" y="40" width="1120" height="550" rx="16" fill="none" stroke="#313540" stroke-width="2" />
  <rect x="52" y="52" width="1096" height="526" rx="10" fill="none" stroke="#E2B170" stroke-opacity="0.25" stroke-width="1" />

  <!-- Corner Accents -->
  <circle cx="52" cy="52" r="3" fill="#E2B170" fill-opacity="0.8" />
  <circle cx="1148" cy="52" r="3" fill="#E2B170" fill-opacity="0.8" />
  <circle cx="52" cy="578" r="3" fill="#E2B170" fill-opacity="0.8" />
  <circle cx="1148" cy="578" r="3" fill="#E2B170" fill-opacity="0.8" />

  ${
    hasCategory
      ? `<!-- Category Badge Pill -->
  <g transform="translate(100, 110)">
    <rect width="${Math.max(140, escapedCategory.length * 11.5 + 44)}" height="40" rx="8" fill="#23262E" stroke="#E2B170" stroke-width="1.5" />
    <text x="${(Math.max(140, escapedCategory.length * 11.5 + 44)) / 2}" y="25" font-family="'JetBrains Mono', 'Noto Sans', Courier, monospace" font-size="14" font-weight="500" fill="#E2B170" text-anchor="middle" letter-spacing="0.1em">${escapedCategory}</text>
  </g>`
      : ''
  }

  <!-- Article Title (Multi-line) -->
  ${titleSpans}

  <!-- Footer Divider Line -->
  <line x1="100" y1="480" x2="1100" y2="480" stroke="#313540" stroke-width="1.5" />

  <!-- Footer Left: Coffee Icon with Steam + Site Name -->
  <g transform="translate(100, 520)">
    <!-- Steam Trails -->
    <path d="M4 -2c-0.8 1.2 0.8 2 0 3.2 M9 -3c-0.8 1.4 0.8 2.2 0 3.6 M14 -2c-0.8 1.2 0.8 2 0 3.2" fill="none" stroke="#E2B170" stroke-width="1.5" stroke-linecap="round" opacity="0.85" />
    <!-- Cup Body -->
    <path d="M0 4h16v6a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V4z" fill="none" stroke="#E2B170" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    <!-- Cup Handle -->
    <path d="M16 6h3a2.5 2.5 0 0 1 2.5 2.5v0a2.5 2.5 0 0 1-2.5 2.5H16" fill="none" stroke="#E2B170" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    <!-- Saucer / Base -->
    <line x1="-2" y1="19" x2="23" y2="19" stroke="#E2B170" stroke-width="2" stroke-linecap="round" />
    
    <!-- Site Name (Vertically Centered with Icon) -->
    <text x="40" y="16" font-family="Fraunces, Georgia, serif" font-size="22" font-weight="600" fill="#E2B170">${escapedSiteName}</text>
  </g>

  <!-- Footer Right: Author Name -->
  <g transform="translate(1100, 520)">
    <text x="0" y="16" font-family="'Source Serif 4', Georgia, 'Noto Sans', serif" font-size="20" font-weight="500" fill="#9DA7B3" text-anchor="end">By ${escapedAuthor}</text>
  </g>
</svg>
`.trim();

  return sharp(Buffer.from(svg))
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function generateBookOgImage(options: OgImageOptions): Promise<Buffer> {
  const {
    title,
    category,
    siteName = "Mo's Articles",
    author = 'Mohamed Khairy',
  } = options;

  const hasCategory = Boolean(category && category.trim().length > 0);
  const escapedCategory = hasCategory ? escapeXml(category!.trim().toUpperCase()) : '';
  const escapedSiteName = escapeXml(siteName);
  const escapedAuthor = escapeXml(author);

  const titleLines = wrapText(title, 30);
  const titleYStart = 270 - (titleLines.length - 1) * 36;

  const titleSpans = titleLines
    .map((line, index) => {
      const y = titleYStart + index * 72;
      const safeLine = escapeXml(line);
      return `
  <!-- Misregistered Spot-Yellow & Spot-Red Under-Plates + Key Black Over-Plate -->
  <text x="104" y="${y + 4}" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#fbdf2f" letter-spacing="-0.02em">${safeLine}</text>
  <text x="98" y="${y - 2}" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#ff2925" fill-opacity="0.8" letter-spacing="-0.02em">${safeLine}</text>
  <text x="100" y="${y}" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#242627" letter-spacing="-0.02em">${safeLine}</text>`;
    })
    .join('\n');

  const badgeWidth = Math.max(200, escapedCategory.length * 12 + 52);

  const svg = `
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Subtle Risograph Halftone Dot Pattern -->
    <pattern id="risoGrid" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="1.15" fill="#242627" fill-opacity="0.1" />
    </pattern>
    <!-- Soft Warm Paper Grain Highlight -->
    <radialGradient id="paperLight" cx="78%" cy="24%" r="65%">
      <stop offset="0%" stop-color="#fbdf2f" stop-opacity="0.14" />
      <stop offset="45%" stop-color="#fbdf2f" stop-opacity="0.04" />
      <stop offset="100%" stop-color="#fbdf2f" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Press Desk Background (#bdb9b3) -->
  <rect width="1200" height="630" fill="#bdb9b3" />

  <!-- Corner Crop Marks on Desk -->
  <g stroke="#242627" stroke-width="1.5" opacity="0.6">
    <line x1="16" y1="40" x2="32" y2="40" />
    <line x1="40" y1="16" x2="40" y2="32" />
    <line x1="1168" y1="40" x2="1184" y2="40" />
    <line x1="1160" y1="16" x2="1160" y2="32" />
    <line x1="16" y1="590" x2="32" y2="590" />
    <line x1="40" y1="598" x2="40" y2="614" />
    <line x1="1168" y1="590" x2="1184" y2="590" />
    <line x1="1160" y1="598" x2="1160" y2="614" />
  </g>

  <!-- Misregistered Offset Shadow Plate -->
  <rect x="48" y="48" width="1120" height="550" fill="#242627" />

  <!-- Warm Newsprint Sheet (#f0ede6) Framed in Key Black (#242627) -->
  <rect x="40" y="40" width="1120" height="550" fill="#f0ede6" stroke="#242627" stroke-width="2.5" />
  <rect x="40" y="40" width="1120" height="550" fill="url(#risoGrid)" />
  <rect x="40" y="40" width="1120" height="550" fill="url(#paperLight)" />

  <!-- Inner Registration Frame -->
  <rect x="52" y="52" width="1096" height="526" fill="none" stroke="#242627" stroke-opacity="0.32" stroke-width="1.2" />

  <!-- Corner Registration Marks -->
  <g stroke="#242627" stroke-width="1.3" fill="none">
    <circle cx="52" cy="52" r="4.5" fill="#fbdf2f" />
    <circle cx="1148" cy="52" r="4.5" fill="#ff2925" />
    <circle cx="52" cy="578" r="4.5" fill="#1f6ab8" />
    <circle cx="1148" cy="578" r="4.5" fill="#fbdf2f" />
  </g>

  ${
    hasCategory
      ? `<!-- Category Badge (Risograph Yellow + Key Black Plate) -->
  <g transform="translate(100, 110)">
    <rect x="4" y="4" width="${badgeWidth}" height="40" fill="#fbdf2f" />
    <rect x="0" y="0" width="${badgeWidth}" height="40" fill="#f0ede6" stroke="#242627" stroke-width="2" />
    <rect x="3" y="3" width="${badgeWidth - 6}" height="34" fill="#fbdf2f" fill-opacity="0.45" />
    <text x="${badgeWidth / 2}" y="25" font-family="'JetBrains Mono', 'Archivo', Courier, monospace" font-size="14" font-weight="700" fill="#242627" text-anchor="middle" letter-spacing="0.14em">${escapedCategory}</text>
  </g>`
      : ''
  }

  <!-- Headline / Article Title (Multi-line) -->
  ${titleSpans}

  <!-- Footer Divider Line + 4-Ink Registration Bars -->
  <line x1="100" y1="480" x2="1100" y2="480" stroke="#242627" stroke-width="2" />
  <g transform="translate(972, 471)">
    <rect x="0" y="0" width="28" height="7" fill="#fbdf2f" stroke="#242627" stroke-width="1" />
    <rect x="32" y="0" width="28" height="7" fill="#ff2925" stroke="#242627" stroke-width="1" />
    <rect x="64" y="0" width="28" height="7" fill="#1f6ab8" stroke="#242627" stroke-width="1" />
    <rect x="96" y="0" width="32" height="7" fill="#242627" />
  </g>

  <!-- Footer Left: Open Book Risograph Icon + Site Name -->
  <g transform="translate(100, 516)">
    <!-- Misregistered blue under-plate of open book -->
    <path d="M1.5 3.5 L12.5 5.2 L23.5 3.5 L23.5 19.5 L12.5 21.2 L1.5 19.5 Z" fill="none" stroke="#1f6ab8" stroke-width="1.8" stroke-linejoin="miter" opacity="0.85" />
    <!-- Yellow page highlight -->
    <rect x="2.5" y="4.5" width="8.5" height="5" fill="#fbdf2f" />
    <!-- Key black open book spread -->
    <path d="M0 2 L11 3.7 L22 2 L22 18 L11 19.7 L0 18 Z" fill="none" stroke="#242627" stroke-width="2" stroke-linejoin="miter" />
    <line x1="11" y1="3.7" x2="11" y2="19.7" stroke="#242627" stroke-width="2" />
    <!-- Page text lines inside icon -->
    <line x1="3" y1="8" x2="8.5" y2="8.7" stroke="#242627" stroke-width="1.5" />
    <line x1="3" y1="12" x2="8.5" y2="12.7" stroke="#242627" stroke-width="1.5" />
    <line x1="13.5" y1="8.7" x2="19" y2="8" stroke="#ff2925" stroke-width="1.6" />
    <line x1="13.5" y1="12.7" x2="19" y2="12" stroke="#1f6ab8" stroke-width="1.5" />

    <!-- Site Name -->
    <text x="38" y="18" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="900" fill="#242627" letter-spacing="0.01em">${escapedSiteName}</text>
  </g>

  <!-- Footer Right: Author Name -->
  <g transform="translate(1100, 516)">
    <text x="0" y="18" font-family="'Source Serif 4', Georgia, 'Times New Roman', serif" font-size="20" font-weight="600" fill="#242627" text-anchor="end">By ${escapedAuthor}</text>
  </g>
</svg>
`.trim();

  return sharp(Buffer.from(svg))
    .png({ compressionLevel: 9 })
    .toBuffer();
}

