---
title: "Pagination Stress Test: Giant Code Blocks, Wide Tables & Stacked Headings"
description: "An edge-case verification essay testing line-by-line code splitting, multi-row table continuation with repeated headers, and consecutive heading rescue."
published: 2026-04-19
tags: ["systems", "storage", "testing", "pagination"]
draft: false
---

Book pagination engines fail most visibly when confronted with rigid, non-prose block structures: long source listings, dense benchmark matrices with wide columns, and consecutive section/subsection headings (`<h2>` followed immediately by `<h3>` and `<h4>`) placed near the bottom margin of a leaf. This stress-test article exercises all three structural hazards in sequence.

## 1. Line-by-Line Code Block Splitting

Below is a thirty-four-line TypeScript implementation of a slotted-page binary search and compaction pass. Because the listing starts mid-page on Page 1, it cannot fit on the remainder of the first leaf; instead of leaving half of Page 1 blank or overflowing into the folio, the paginator splits the `.code-block-container` cleanly between `.line` spans and labels the continuation header `(cont.)` on Page 2.

```typescript
export interface SlottedTupleHeader {
  offset: number;
  length: number;
  flags: number;
  keyHash: number;
}

export class SlottedPageBuffer {
  private readonly view: DataView;
  private readonly bytes: Uint8Array;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.bytes = new Uint8Array(buffer);
  }

  public getSlotCount(): number {
    return this.view.getUint16(4, true);
  }

  public readSlot(slotIndex: number): SlottedTupleHeader {
    const base = 16 + slotIndex * 8;
    return {
      offset: this.view.getUint16(base, true),
      length: this.view.getUint16(base + 2, true),
      flags: this.view.getUint16(base + 4, true),
      keyHash: this.view.getUint16(base + 6, true),
    };
  }

  public compactLiveTuples(): number {
    const count = this.getSlotCount();
    let writeCursor = this.bytes.byteLength;
    for (let i = 0; i < count; i++) {
      const slot = this.readSlot(i);
      if ((slot.flags & 0x01) === 0 || slot.length === 0) continue;
      writeCursor -= slot.length;
      this.bytes.copyWithin(writeCursor, slot.offset, slot.offset + slot.length);
      this.view.setUint16(16 + i * 8, writeCursor, true);
    }
    return writeCursor;
  }
}
```

## 2. Multi-Row Table Splitting with Cloned Headers

When a data table straddles a page boundary, rows must split cleanly across `<tbody><tr>` boundaries while repeating `<thead>` on the continuation page so column semantics remain legible without flipping back.

| Workload Profile | Page Size | Fill Factor | Read p50 (µs) | Read p99 (µs) | Write Amp |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Sequential Append | `4096 B` | `0.95` | `1.12 µs` | `2.40 µs` | `1.04x` |
| Uniform Random Point | `4096 B` | `0.71` | `2.85 µs` | `9.60 µs` | `2.38x` |
| Zipfian80/20 Skewed | `8192 B` | `0.78` | `2.10 µs` | `6.45 µs` | `1.79x` |
| Range Scan (64 keys) | `8192 B` | `0.84` | `4.20 µs` | `11.10 µs` | `1.31x` |
| Tombstone-Heavy Churn | `8192 B` | `0.62` | `3.95 µs` | `18.70 µs` | `3.42x` |
| Prefix-Compressed Keys | `16384 B` | `0.88` | `1.94 µs` | `5.25 µs` | `1.19x` |
| Fence-Key + Bloom | `16384 B` | `0.90` | `1.48 µs` | `3.80 µs` | `1.15x` |
| Bulk Sorted Loader | `16384 B` | `0.97` | `0.98 µs` | `1.95 µs` | `1.01x` |
| Concurrent Latch Crabbing | `8192 B` | `0.76` | `2.60 µs` | `8.90 µs` | `1.88x` |
| Optimistic Lock Coupling | `8192 B` | `0.79` | `1.75 µs` | `5.10 µs` | `1.62x` |

## 3. Consecutive Stacked Headings Rescue

### 3.1 Subordinate Heading Immediately Below Major Section

#### 3.1.1 Deep Tertiary Heading Bound to Opening Callout

> [!IMPORTANT]
> If an `<h2>`, `<h3>`, and `<h4>` appear consecutively right before an unbreakable callout box near the bottom of a page, all three headings travel together with the callout onto the next page so no heading chain is ever stranded at the foot of a leaf.
