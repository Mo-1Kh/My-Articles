// scripts/generate-book-og.mjs
// Generates public/book-og-default.png (1200x630) in the Risograph Book UI style
// by reusing generateBookOgImage from src/lib/og-image.ts.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateBookOgImage } from '../src/lib/og-image.ts';
import { siteConfig } from '../site.config.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outPath = path.join(rootDir, 'public', 'book-og-default.png');

async function main() {
  const buf = await generateBookOgImage({
    title: siteConfig.tagline,
    category: 'ARTICLES & NOTES',
    siteName: siteConfig.name,
    author: siteConfig.author,
  });

  await fs.writeFile(outPath, buf);
  console.log('Generated:', outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
