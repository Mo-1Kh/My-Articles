---
title: "Pagination Stress Test: Monolithic Paragraphs, Footnotes & Wide Equations"
description: "An edge-case verification essay testing word-boundary paragraph splitting, footnote unwrapping, long unbroken URLs, ordered lists, and KaTeX display math."
published: 2026-04-20
tags: ["writing", "typography", "math", "pagination"]
draft: false
---

Classical book composition treats the paragraph as a fluid stream of words rather than a rigid rectangular brick[^1]. When an essayist writes a sustained two-hundred-and-fifty-word paragraph that begins two-thirds of the way down a page, moving the entire paragraph to the next page would leave an unsightly three-inch void at the bottom of the leaf. Instead, our pagination engine measures the remaining vertical budget, binary-searches the exact word boundary that fills the leaf cleanly, and flows the remainder onto the top of the facing page without duplicating drop caps or breaking inline markup.

Consider what happens when a single uninterrupted paragraph spans nearly twenty lines of dense editorial analysis while mixing inline code identifiers such as `Book2DFlipEngine::splitParagraphToFit(pEl, proseEl, flowEl, maxFlowHeight)`, long unbroken canonical reference paths like `https://example.org/publications/issue-01/typographic-engineering/slotted-page-pagination-invariants/revision-2026-04-20#section-word-boundary-binary-search`, italicized editorial asides (*which must remain intact as atomic inline nodes*), and superscripted footnote anchors[^2]. In a naive block-granularity paginator, this paragraph would either overflow the bottom margin—colliding directly with the page number folio—or be evicted in its entirety to Page 2, starving Page 1 of text. By tokenizing top-level text nodes into whitespace-delimited words while keeping inline elements (`<code>`, `<em>`, `<strong>`, `<a>`, `<sup class="footnote-ref">`, and inline `.katex` spans) as indivisible tokens, the binary search finds the exact word index where `flowEl.offsetHeight <= maxFlowHeight` holds true. Furthermore, it enforces a two-line minimum both at the foot of the outgoing page and at the head of the incoming page so neither a single-line orphan nor a single-line widow is ever produced during typesetting[^3].

## Display Mathematics & Callout Boundaries

Wide display equations rendered by KaTeX scale within the column measure and never clip horizontally or push adjacent paragraphs into the bottom folio bar:

$$
k^* = \operatorname*{arg\,max}_{1 \le k \le N} \left\{ k \;\middle|\; H_{\text{top}} + \sum_{i=1}^{k} h(w_i) + H_{\text{bottom}} + \Delta_{\text{safe}} \le H_{\text{leaf}} \right\}
$$

> [!TIP]
> When an admonishment callout sits near the bottom of a page, its internal border, header icon, and body paragraphs move as a cohesive unit to the next page rather than colliding with the folio row.

## Ordered List Continuation Across Pages

When a numbered nine-step checklist crosses a page break, the `<ol>` splits cleanly between `<li>` items and sets `ol.start` on the continuation page so numbering continues seamlessly[^4]:

1. **Measure the physical leaf box**: Read `pg1.clientHeight` and subtract top padding, bottom padding, `.article-page-top`, `.article-page-bottom`, and the safety buffer.
2. **Unwrap footnote sections**: Transform `<section class="footnotes">` into a standard `<h2>Footnotes</h2>` heading plus `<ol class="footnotes-list">` before pagination begins.
3. **Fit or split lists**: Append `<li>` items until `flowEl.offsetHeight` reaches `maxFlowHeight`, then carry remaining items to the next page with `ol.start = baseStart + fitCount`.
4. **Fit or split code blocks**: Partition Shiki `.line` spans across pages while preserving syntax highlighting and adding `(cont.)` to the continuation header bar.
5. **Fit or split tables**: Partition `<tbody><tr>` rows across pages while cloning `<thead>` onto the continuation table.
6. **Fit or split long paragraphs**: Binary-search word boundaries when at least two lines fit on the current leaf and two lines remain for the next leaf.
7. **Rescue stacked headings**: Pull any trailing chain of `<h2>`, `<h3>`, and `<h4>` elements onto the next page whenever their opening content block moves.
8. **Place the colophon bar**: Attach `#article-book-foot` to the final right-hand page if it fits, or advance to the facing right leaf of the next spread.
9. **Re-paginate reactively**: Re-run pagination from pristine master clones on `document.fonts.ready`, image `load`, `book:repaginate`, and viewport `resize`.

[^1]: Robert Bringhurst, *The Elements of Typographic Style*, 4th ed. (Hartley & Marks, 2012), §2.4 "Etiquette of Hyphenation and Pagination."
[^2]: Unwrapped footnotes allow the `Footnotes` heading to be rescued with its first note rather than stranded at the bottom of a page.
[^3]: Enforcing `fittingP.offsetHeight >= lineH * 1.65` guarantees that at least two full lines remain on the outgoing page whenever a paragraph is split.
[^4]: Ordered list continuations preserve sequential numbering (`start="N"`) even across multiple page turns.
