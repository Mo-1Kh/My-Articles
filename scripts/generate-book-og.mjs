// scripts/generate-book-og.mjs
// Generates public/book-og-default.png (1200x630) matching public/og-default.png's layout
// in the new Book UI Risograph style
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outPath = path.join(rootDir, 'public', 'book-og-default.png');

async function main() {
  const category = 'ARTICLES &amp; NOTES';
  const line1 = 'Software Engineering &amp;';
  const line2 = 'Computer Science Topics';
  const siteName = "Mo&apos;s Articles";
  const author = 'Mohamed Khairy';

  const badgeWidth = 236;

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

  <!-- Top Badge: ARTICLES & NOTES (Risograph Yellow + Key Black Plate) -->
  <g transform="translate(100, 110)">
    <rect x="4" y="4" width="${badgeWidth}" height="40" fill="#fbdf2f" />
    <rect x="0" y="0" width="${badgeWidth}" height="40" fill="#f0ede6" stroke="#242627" stroke-width="2" />
    <rect x="3" y="3" width="${badgeWidth - 6}" height="34" fill="#fbdf2f" fill-opacity="0.45" />
    <text x="${badgeWidth / 2}" y="25" font-family="'JetBrains Mono', 'Archivo', Courier, monospace" font-size="14" font-weight="700" fill="#242627" text-anchor="middle" letter-spacing="0.14em">${category}</text>
  </g>

  <!-- Headline Line 1: Software Engineering & -->
  <text x="104" y="238" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#fbdf2f" letter-spacing="-0.02em">${line1}</text>
  <text x="98" y="232" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#ff2925" fill-opacity="0.8" letter-spacing="-0.02em">${line1}</text>
  <text x="100" y="234" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#242627" letter-spacing="-0.02em">${line1}</text>

  <!-- Headline Line 2: Computer Science Topics -->
  <text x="104" y="310" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#fbdf2f" letter-spacing="-0.02em">${line2}</text>
  <text x="98" y="304" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#ff2925" fill-opacity="0.8" letter-spacing="-0.02em">${line2}</text>
  <text x="100" y="306" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="56" font-weight="900" fill="#242627" letter-spacing="-0.02em">${line2}</text>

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
    <text x="38" y="18" font-family="'Archivo Black', 'Archivo', 'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="900" fill="#242627" letter-spacing="0.01em">${siteName}</text>
  </g>

  <!-- Footer Right: Author Name -->
  <g transform="translate(1100, 516)">
    <text x="0" y="18" font-family="'Source Serif 4', Georgia, 'Times New Roman', serif" font-size="20" font-weight="600" fill="#242627" text-anchor="end">By ${author}</text>
  </g>
</svg>
`.trim();

  await sharp(Buffer.from(svg))
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  console.log('Generated:', outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
