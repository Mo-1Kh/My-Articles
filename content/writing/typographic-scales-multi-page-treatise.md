---
title: "Modular Grids, Risograph Halftones & Print-Screen Pagination"
description: "A multi-spread treatise on Swiss typographic grids, two-drum stencil registration, container-query proportions, and paginating living HTML into physical book spreads."
published: 2026-03-12
tags:
  - writing
  - typography
  - systems
---

# Modular Grids, Risograph Halftones & Print-Screen Pagination

When a digital essay abandons the infinite vertical scroll in favor of an **open two-page book spread**, every typographic decision acquires physical boundaries. A paragraph is no longer a stream of text floating in an unbounded viewport; it is an ink block composed within a fixed aspect-ratio sheet, flanked by a central binding gutter, running heads, and numbered folios.

> "The grid is an ordering system that makes the complex relationships of text, tables, and diagrams immediately intelligible—not by suppressing expression, but by giving every proportion a harmonic anchor."

## I. The Geometry of the Facing Spread

In classical bookmaking—from Villard de Honnecourt's thirteenth-century canon to Jan Tschichold's *Die neue Typographie*—the fundamental unit of design is never the single leaf in isolation, but the **facing pair of verso and recto pages**. Together they form a unified visual field bisected by the spine fold.

When we model an open book on screen using CSS Container Queries (`container-type: inline-size`) with a spread aspect ratio of $R_{\text{spread}} = 1.52$, each page half inherits a deterministic width and height expressed purely in container query width units (`cqw`):

$$
W_{\text{page}} = 50\,\text{cqw}, \qquad H_{\text{page}} = \frac{100\,\text{cqw}}{1.52} \approx 65.79\,\text{cqw}
$$

Because every font size, margin, rule thickness, and figure cap scales in `cqw`, the typographic color of a page remains invariant across laptop displays and wide studio monitors.

> [!tip] Container-Query Invariance
> Sizing prose at `0.98cqw` with a `1.5` line height yields approximately `62–68` characters per measure and `32–36` lines per full page column—matching the golden measure of trade paperbacks.

## II. Two-Drum Risograph Stencil Registration

Unlike offset lithography or laser toner, a Risograph duplicator wraps a thermal master stencil around a rotating ink drum—one drum per spot color (`yellow`, `red`, `blue`, `black`). As sheets of uncoated newsprint feed through the press twice to receive a light plate (`--lt`) and a dark plate (`--dk`), slight mechanical play introduces **plate misregistration** $(\Delta x, \Delta y)$.

| Spot Ink Drum | Hex Approximation | Emulsion Role | Multiply Overprint Behavior |
| :--- | :--- | :--- | :--- |
| **Yellow (`--yellow`)** | `#fbdf2f` | Warm under-screen & highlight | Warms newsprint; creates amber with red |
| **Red (`--red`)** | `#ff2925` | Editorial accent & postmark ink | Deepens into crimson over blue |
| **Blue (`--blue`)** | `#1f6ab8` | Primary technical diagram ink | Forms dense slate-indigo over yellow |
| **Black (`--black`)** | `#242627` | Soy-carbon body & key plate | Anchors serif body copy & hairlines |

### Modeling Plate Offset in CSS

We reproduce this two-pass stencil behavior by layering pseudo-elements (`::before` and `::after`) with `mix-blend-mode: multiply` and driving their displacement from both a static per-sheet seed `(--mx, --my)` and pointer-reactive spring coordinates `(--px, --py)`:

```typescript
export interface PlateRegistration {
  mx: number; // Static horizontal press offset (px)
  my: number; // Static vertical press offset (px)
  px: number; // Normalized pointer spring X in [-1, 1]
  py: number; // Normalized pointer spring Y in [-1, 1]
}

export function computeLightPlateTransform(reg: PlateRegistration): string {
  const dx = (reg.mx * 1.8 + reg.px * 9).toFixed(2);
  const dy = (reg.my * 1.8 + reg.py * 9).toFixed(2);
  return `translate(${dx}px, ${dy}px)`;
}
```

## III. Deterministic DOM Pagination Across Spreads

Translating arbitrary Markdown prose—headings, paragraphs, callouts, tables, math blocks, and syntax-highlighted code—into discrete book pages requires a layout pass that respects typographic rhythm.

1. **Measure True Rendered Block Heights**: Rather than guessing line counts from raw character strings, appending rendered DOM blocks into a live `.article-page-flow` container lets the browser resolve exact font metrics, margin collapsing, and table wrapping.
2. **Prevent Orphan Headings**: An `<h2>` or `<h3>` must never sit stranded at the bottom of a verso or recto page. Whenever the block immediately following a heading overflows the current page budget, the heading is lifted and carried forward to open the next page.
3. **Split Ordered & Unordered Lists Cleanly**: When a multi-item `<ol>` or `<ul>` crosses a page boundary, fitting `<li>` items remain on the current page while the continuation list on the next page preserves numbering via the `start` attribute.
4. **Anchor the End-of-Piece Colophon**: When an article concludes on a verso (left) page, placing the adjacent-article navigation cards and color-registration bar on the facing recto (right) page keeps the spread balanced without crowding the prose.

> [!warning] Never Clip Mid-Line
> Relying on raw `overflow: hidden` slicing without block-boundary pagination shears ascenders and descenders in half across page turns. Every page break must occur cleanly between block boxes or list items.

## IV. Kinematics of the 2D Center-Edge Page Flip

When the reader scrolls the wheel, presses `ArrowRight`, or clicks a `Continued on Page →` prompt, the outgoing recto page (`.pg-r` of Spread $k$) and incoming verso page (`.pg-l` of Spread $k+1$) execute a synchronous **Sutherland–Hodgman half-plane polygon clip**.

```rust
pub struct HalfPlane2D {
    pub a: f64,
    pub b: f64,
    pub c: f64,
}

impl HalfPlane2D {
    #[inline]
    pub fn signed_distance(&self, x: f64, y: f64) -> f64 {
        self.a * x + self.b * y + self.c
    }
}
```

### Why Pure 2D Live-DOM Clipping Beats WebGL Textures

- **Zero Rasterization Blur**: Live DOM text remains crisp vector glyphs at every sub-frame of the 450 ms cubic ease-in-out curve.
- **Instant Accessibility & Selection**: Links, copy buttons, and keyboard focus remain native HTML elements without canvas synchronization overhead.
- **Seamless Print-In Roll**: As the incoming spread unfolds across the spine seam, adding `.is-printed` triggers the two-plate Risograph roller transition so yellow, red, and blue plates settle into register just as the page lands flat on the desk.

## V. Spine Shadows, Paper Grain & Tactile Cues

A convincing open book relies as much on surface lighting as on page geometry. At the central binding gutter where `.pg-l` meets `.pg-r`, ambient occlusion deepens along a non-linear gradient while the opposing recto edge catches a faint specular highlight before curving down into the spine.

$$
I(\xi) = I_0 \left(1 - \alpha e^{-\beta (1 - \xi)^2}\right), \qquad \xi \in [0, 1]
$$

Beneath the spread, stacked pseudo-elements (`::before` and `::after` on `.book-viewport`) render the stepped paper edges of the remaining signatures resting on the desk.

> [!note] Maintaining View Transitions Across Routes
> Navigating from the Table of Contents to an article—or stepping between adjacent pieces—retains the `press-sheet-lift` and `press-sheet-land` View Transitions while keeping intra-article spread turns on the 2D fold engine.

## VI. Checklist for Multi-Page Technical Editions

- Keep section headings concise and pair mathematical derivations with summary tables to vary visual texture across consecutive spreads.
- Verify that single-page notes, mid-page cutoffs, and multi-spread essays all maintain consistent running heads, folios, and colophon registration bars.
