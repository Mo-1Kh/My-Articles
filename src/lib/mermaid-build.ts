// src/lib/mermaid-build.ts
// Build-time Mermaid-to-SVG renderer with persistent SHA-256 disk caching and authentic Risograph spot-ink theming.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const CACHE_VERSION = 'riso-v1';
const CACHE_DIR = path.resolve(process.cwd(), 'node_modules', '.cache', 'my-articles');
const CACHE_FILE = path.join(CACHE_DIR, 'mermaid-svg-cache.json');
const MERMAID_UMD_PATH = path.resolve(
  process.cwd(),
  'node_modules',
  'mermaid',
  'dist',
  'mermaid.min.js'
);

const RISO_MERMAID_CONFIG = {
  startOnLoad: false,
  theme: 'base',
  fontFamily: "'Archivo Variable', 'Archivo', sans-serif",
  themeVariables: {
    fontFamily: "'Archivo Variable', 'Archivo', sans-serif",
    background: '#f0ede6',
    primaryColor: '#f0ede6',
    primaryBorderColor: '#242627',
    primaryTextColor: '#242627',
    secondaryColor: '#fbdf2f',
    tertiaryColor: '#f0ede6',
    lineColor: '#242627',
    actorBkg: '#f0ede6',
    actorBorder: '#1f6ab8',
    actorTextColor: '#242627',
    actorLineColor: '#242627',
    signalColor: '#242627',
    signalTextColor: '#242627',
    labelBoxBkgColor: '#f0ede6',
    labelBoxBorderColor: '#242627',
    labelTextColor: '#242627',
    loopTextColor: '#242627',
    noteBkgColor: '#fbdf2f',
    noteBorderColor: '#242627',
    noteTextColor: '#242627',
    activationBorderColor: '#1f6ab8',
    activationBkgColor: '#fbdf2f',
    sequenceNumberColor: '#f0ede6',
  },
};

let memoryCache: Map<string, string> | null = null;
let activeRenderLock: Promise<void> = Promise.resolve();

function getCacheMap(): Map<string, string> {
  if (memoryCache) return memoryCache;
  memoryCache = new Map<string, string>();
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) as Record<string, string>;
      for (const [k, v] of Object.entries(raw)) {
        if (typeof v === 'string' && v.includes('<svg')) {
          memoryCache.set(k, v);
        }
      }
    }
  } catch {
    // Ignore corrupted cache file
  }
  return memoryCache;
}

function saveCacheMap(cache: Map<string, string>): void {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const obj: Record<string, string> = {};
    for (const [k, v] of cache.entries()) {
      obj[k] = v;
    }
    fs.writeFileSync(CACHE_FILE, JSON.stringify(obj), 'utf8');
  } catch {
    // Ignore cache write errors
  }
}

export function normalizeMermaidSource(src: string): string {
  return src.replace(/\r\n?/g, '\n').trim();
}

export function hashMermaidSource(src: string): string {
  return crypto
    .createHash('sha256')
    .update(`${CACHE_VERSION}\0${normalizeMermaidSource(src)}`)
    .digest('hex')
    .slice(0, 16);
}

function findChromeBinary(): string | null {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean) as string[];

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  return null;
}

async function renderUncachedInChrome(
  items: Array<{ hash: string; src: string }>
): Promise<Record<string, string>> {
  const chromeBin = findChromeBinary();
  if (!chromeBin || !fs.existsSync(MERMAID_UMD_PATH)) {
    return {};
  }

  const userDataDir = `/tmp/mermaid-ssr-${process.pid}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
  const chrome = spawn(
    chromeBin,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--window-size=1280,800',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );

  try {
    const wsUrl = await new Promise<string>((resolve, reject) => {
      let stderr = '';
      const timer = setTimeout(
        () => reject(new Error('Timeout waiting for headless Chrome WS: ' + stderr)),
        8000
      );
      chrome.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
        const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
    });

    const listUrl = wsUrl
      .replace('ws://', 'http://')
      .replace(/\/devtools\/browser\/.*/, '/json/list');
    const targetsRes = await fetch(listUrl);
    const targets = (await targetsRes.json()) as Array<{
      type: string;
      webSocketDebuggerUrl: string;
    }>;
    const pageTarget = targets.find((t) => t.type === 'page');
    if (!pageTarget) return {};

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((res) => ws.addEventListener('open', res, { once: true }));

    let msgId = 0;
    const pending = new Map<
      number,
      { resolve: (val: any) => void; reject: (err: Error) => void }
    >();
    ws.addEventListener('message', (ev) => {
      const data = JSON.parse(String(ev.data));
      if (data.id && pending.has(data.id)) {
        const entry = pending.get(data.id)!;
        pending.delete(data.id);
        if (data.error) entry.reject(new Error(data.error.message));
        else entry.resolve(data.result);
      }
    });

    const send = (method: string, params: Record<string, unknown> = {}) =>
      new Promise<any>((resolve, reject) => {
        const id = ++msgId;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send('Runtime.enable');

    const mermaidUmdSource = fs.readFileSync(MERMAID_UMD_PATH, 'utf8');
    await send('Runtime.evaluate', {
      expression: mermaidUmdSource,
      awaitPromise: false,
    });

    const evalRes = await send('Runtime.evaluate', {
      returnByValue: true,
      awaitPromise: true,
      expression: `
        (async () => {
          const config = ${JSON.stringify(RISO_MERMAID_CONFIG)};
          const items = ${JSON.stringify(items)};
          const out = {};
          mermaid.initialize(config);
          for (const item of items) {
            try {
              const diagId = 'mermaid-svg-' + item.hash;
              const { svg } = await mermaid.render(diagId, item.src);
              if (svg && svg.includes('<svg')) {
                out[item.hash] = svg;
              }
            } catch (err) {
              console.error('Mermaid build-time render failed for', item.hash, err);
            }
          }
          return out;
        })()
      `,
    });

    ws.close();
    return (evalRes?.result?.value as Record<string, string>) || {};
  } catch (err) {
    console.warn('[mermaid-build] Headless Chrome render warning:', err);
    return {};
  } finally {
    chrome.kill('SIGKILL');
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

export async function renderMermaidDiagramsAtBuildTime(
  sources: string[]
): Promise<Map<string, string>> {
  const cache = getCacheMap();
  const uniqueSources = Array.from(
    new Set(sources.map((s) => normalizeMermaidSource(s)).filter(Boolean))
  );
  if (uniqueSources.length === 0) return cache;

  // Serialize Chrome rendering across concurrent markdown files so at most 1 Chrome process runs
  let releaseLock!: () => void;
  const prevLock = activeRenderLock;
  activeRenderLock = new Promise<void>((res) => {
    releaseLock = res;
  });
  await prevLock;

  try {
    const missing: Array<{ hash: string; src: string }> = [];
    for (const src of uniqueSources) {
      const hash = hashMermaidSource(src);
      if (!cache.has(hash)) {
        missing.push({ hash, src });
      }
    }

    if (missing.length > 0) {
      const rendered = await renderUncachedInChrome(missing);
      let updated = false;
      for (const [hash, svg] of Object.entries(rendered)) {
        if (svg && svg.includes('<svg')) {
          cache.set(hash, svg);
          updated = true;
        }
      }
      if (updated) {
        saveCacheMap(cache);
      }
    }
  } finally {
    releaseLock();
  }

  return cache;
}
