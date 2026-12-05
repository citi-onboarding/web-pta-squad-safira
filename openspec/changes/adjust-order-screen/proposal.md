## Why

The PM's review of FRONT-04 after PR #20 calls for typo-tolerant product search, uninterrupted item entry, and tighter item cards on mobile.

## What Changes

- Search the entire bounded active-product catalog in the browser and show at most eight results.
- Retain the search after adding or summing an item.
- Align item labels and values and group quantity, pricing, and removal on mobile.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: Revise product search, adding items, and phone layout in the existing FRONT-04 specification.

## Impact

The order screen, its product query, and its mobile card layout change. The existing endpoint, desktop table, and autosave remain compatible.
