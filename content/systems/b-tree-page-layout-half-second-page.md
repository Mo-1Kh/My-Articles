---
title: "Slotted Pages & Key Prefix Compression in B+Trees"
description: "Designing cache-conscious 16 KiB slotted database pages with fence keys, indirection vectors, and prefix truncation."
published: 2026-03-08
tags:
  - systems
  - memory
  - performance
---

# Slotted Pages & Key Prefix Compression in B+Trees

Modern storage engines organize B+Tree leaf and interior nodes into fixed-size pages—typically `4 KiB` to `16 KiB`—that map directly to buffer pool frames. Because variable-length keys and payloads cannot be shifted in place on every insertion without $O(N)$ byte movement, engines decouple logical key order from physical byte offsets using a **slotted page layout**.

> [!note] Invariant: Converging Free Space
> The slot array grows **downward** from the page header while variable-length key-value tuples grow **upward** from the end of the page. Compaction is deferred until the contiguous free gap between `free_start` and `free_end` is exhausted.

## Indirection Vector & Fence Keys

Each 4-byte slot entry stores `(offset, length)` alongside a short 2-byte key head so binary search can reject non-matching entries inside L1 cache without dereferencing the variable-length payload region.

```rust
#[repr(C)]
pub struct SlottedPageHeader {
    pub lsn: u64,
    pub slot_count: u16,
    pub free_start: u16,
    pub free_end: u16,
    pub lower_fence_offset: u16,
}
```

## Prefix Truncation Across Leaf Siblings

Because every key in a leaf node falls strictly between the page's **lower fence key** $K_{\min}$ and **upper fence key** $K_{\max}$, shared leading bytes $\text{LCP}(K_{\min}, K_{\max})$ need only be stored once in the fence region.
