// src/scripts/book/media-queries.ts
// 2D polygon clipping geometry, easing, and cached matchMedia state for the Book UI.

export interface Point2D {
  x: number;
  y: number;
}

export interface ClipResult {
  polygonCss: string;
  intersections: Point2D[];
}

/**
 * Clips the rectangle [0, W] x [0, H] against the linear half-plane:
 *   a * x + b * y + c <= 0
 * using the Sutherland-Hodgman polygon clipping algorithm.
 */
export function clipRectToHalfPlane(
  W: number,
  H: number,
  a: number,
  b: number,
  c: number
): ClipResult {
  const rect: Point2D[] = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];

  const out: Point2D[] = [];
  const intersections: Point2D[] = [];
  const evalLine = (p: Point2D): number => a * p.x + b * p.y + c;

  for (let i = 0; i < rect.length; i++) {
    const cur = rect[i];
    const prev = rect[(i + rect.length - 1) % rect.length];
    const dCur = evalLine(cur);
    const dPrev = evalLine(prev);

    const curInside = dCur <= 1e-5;
    const prevInside = dPrev <= 1e-5;

    if (curInside !== prevInside) {
      const denom = dPrev - dCur;
      const t = Math.abs(denom) > 1e-9 ? dPrev / denom : 0.5;
      const pt: Point2D = {
        x: prev.x + t * (cur.x - prev.x),
        y: prev.y + t * (cur.y - prev.y),
      };
      out.push(pt);
      intersections.push(pt);
    }

    if (curInside) {
      out.push(cur);
    }
  }

  if (out.length < 3) {
    return {
      polygonCss: 'polygon(0px 0px, 0px 0px, 0px 0px)',
      intersections,
    };
  }

  const pts = out
    .map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`)
    .join(', ');
  return {
    polygonCss: `polygon(${pts})`,
    intersections,
  };
}

/** Smooth cubic ease-in-out for scroll/button-driven 2D page turns */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Cache matchMedia queries instead of parsing media query strings on every event
let mqlReducedMotion: MediaQueryList | null = null;
let mqlFinePointer: MediaQueryList | null = null;
let mqlStackedView: MediaQueryList | null = null;
let cachedReducedMotion = false;
let cachedFinePointer = true;
let cachedStackedView = false;

function ensureMediaQueryCache(): void {
  if (typeof window === 'undefined' || mqlReducedMotion) return;
  mqlReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  mqlFinePointer = window.matchMedia('(pointer: fine)');
  mqlStackedView = window.matchMedia(
    '(max-width: 960px), (max-aspect-ratio: 11/10)'
  );
  cachedReducedMotion = mqlReducedMotion.matches;
  cachedFinePointer = mqlFinePointer.matches;
  cachedStackedView = mqlStackedView.matches;
  mqlReducedMotion.addEventListener('change', (e) => {
    cachedReducedMotion = e.matches;
  });
  mqlFinePointer.addEventListener('change', (e) => {
    cachedFinePointer = e.matches;
  });
  mqlStackedView.addEventListener('change', (e) => {
    cachedStackedView = e.matches;
  });
}

export const isReducedMotion = (): boolean => {
  ensureMediaQueryCache();
  return cachedReducedMotion;
};

export const isFinePointer = (): boolean => {
  ensureMediaQueryCache();
  return cachedFinePointer;
};

export const isStackedView = (): boolean => {
  ensureMediaQueryCache();
  return cachedStackedView;
};
