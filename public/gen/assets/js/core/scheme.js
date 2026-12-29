/* Layout for the desktop descendant chart. Every family owns a rectangle,
   including its partner cards, children and the rails connecting them. */
(function (root) {
  "use strict";
  const width = 176, height = 148, gap = 24, rail = 24;
  const step = height + 58, partnerStep = width + 18;

  // Keep siblings in birth order. Balance columns by the height of their
  // subtrees so a large family doesn't force every sibling onto a single row.
  function columnsFor(blocks, isRoot) {
    if (!blocks.length) return [];
    const total = blocks.reduce((n, b) => n + b.h + gap, 0);
    let best, score = Infinity;
    const limit = Math.min(blocks.length, Math.ceil(2 * Math.sqrt(blocks.length)));
    for (let count = 1; count <= limit; count++) {
      const cols = [];
      let i = 0, remaining = total;
      for (let n = count; n; n--) {
        const target = remaining / n;
        const col = { items: [], w: 0, h: 0 };
        do {
          const b = blocks[i++];
          col.items.push(b);
          col.w = Math.max(col.w, b.w);
          col.h += b.h + gap;
        } while (i <= blocks.length - n &&
          (n === 1 || col.h + (blocks[i].h + gap) / 2 < target));
        remaining -= col.h;
        col.h -= gap;
        if (col.items.length > 1) col.w += rail;
        cols.push(col);
      }
      const w = cols.reduce((x, col) => x + col.w + gap, -gap);
      const h = step + Math.max(...cols.map(c => c.h));
      const cost = Math.max(w / (isRoot ? 1.85 : 1.45), h) + Math.sqrt(w * h) * 0.35;
      if (cost < score) { best = cols; score = cost; }
    }
    return best;
  }

  function layout(rootId, children, partners) {
    const positions = new Map();
    function measure(id) {
      const family = partners.get(id) || [];
      const kids = (children.get(id) || []).map(child => measure(String(child.id)));
      const cols = columnsFor(kids, id === rootId);
      const span = cols.reduce((x, c) => x + c.w + gap, -gap);
      const w = Math.max(width + family.length * partnerStep, span);
      const h = cols.length ? step + Math.max(...cols.map(c => c.h)) : height;
      // In very wide trees keep the parent above a visible line of descent,
      // instead of centering over several screens of empty space.
      let left = -span / 2, nearest = Infinity;
      for (const col of cols) {
        col.center = left + (col.w + (col.items.length > 1 ? rail : 0)) / 2;
        // In a mixed column line up short sibling cards with the first
        // expanded family, even if it is thousands of pixels wide.
        col.axis = col.items.find(b => b.cols.length)?.anchor || 0;
        const offset = col.center + col.axis;
        if (Math.abs(offset) < Math.abs(nearest)) nearest = offset;
        left += col.w + gap;
      }
      const room = (w - width - family.length * partnerStep) / 2;
      const anchor = cols.length && Math.abs(nearest) > width * 1.35
        ? Math.max(-room, Math.min(room, nearest)) : 0;
      return { id, cols, span, w, h, family, anchor };
    }
    function place(block, center, y, depth, via) {
      const { id, family, cols, span } = block;
      const x = center + block.anchor - family.length * partnerStep / 2;
      positions.set(id, { x, y, depth, via });
      family.forEach((p, i) => positions.set(String(p.person.id), {
        x: x + (i + 1) * partnerStep, y, depth, partnerId: id,
        isSpouse: p.isUnion, isCoParent: !p.isUnion, union: p.union,
      }));
      let left = center - span / 2;
      for (const col of cols) {
        const stacked = col.items.length > 1;
        const childX = center + col.center;
        let top = y + step;
        for (const child of col.items) {
          const room = (col.w - (stacked ? rail : 0) - child.w) / 2;
          const shift = Math.min(room, Math.max(-room, col.axis - child.anchor));
          place(child, childX + shift, top, depth + 1, stacked ? left : null);
          top += child.h + gap;
        }
        left += col.w + gap;
      }
    }
    const rootBlock = measure(rootId);
    place(rootBlock, rootBlock.family.length * partnerStep / 2 - rootBlock.anchor, 0, 0, null);
    return positions;
  }

  // Grow towards negative Y. Reserve space for short siblings below the
  // crown, so their widths never accumulate along a single open lineage.
  function roots(rootId, children, partners, crown) {
    const positions = new Map();
    function measure(id) {
      const family = partners.get(id) || [];
      const kids = (children.get(id) || []).map(kid => measure(String(kid.id)));
      const tips = kids.filter(kid => !kid.hasKids && !kid.family.length);
      const limbs = kids.filter(kid => kid.hasKids || kid.family.length);
      const cols = columnsFor(limbs, id === rootId);
      const span = cols.reduce((total, c) => total + c.w + gap, -gap);
      const lower = [];
      let base = 0, extent = 0;
      // A renderer can supply its own crown silhouette. Both views use
      // the same packing for expanded subtrees and connected partners.
      if (crown) {
        base = crown(tips, lower, limbs.length, id === rootId);
      } else {
        // Each band has two offset rows. The centre stays open for the stem.
        for (let i = 0; i < tips.length; i += 9) {
          const row = tips.slice(i, i + 9);
          const split = limbs.length || i + row.length < tips.length;
          const stagger = row.length > (split ? 4 : 5);
          const pitch = stagger ? 122 : 194;
          const half = Math.ceil(row.length / 2);
          row.forEach((kid, n) => {
            const rank = n < half ? half - n - 1 : n - half;
            const x = split ? (n < half ? -1 : 1) * (132 + pitch * rank)
              : (n - (row.length - 1) / 2) * pitch;
            const high = stagger && (split ? rank : n) % 2 === 1;
            const rise = base + 280 - Math.abs(x) * 0.085 + (high ? 194 : 0);
            lower.push({ kid, x, rise, high, base });
          });
          base += stagger ? 472 : 282;
        }
      }
      for (const tip of lower) extent = Math.max(extent, Math.abs(tip.x) + width / 2);
      const fork = base && limbs.length > 1 ? base + 24 : 0;
      const rise = base && limbs.length === 1 ? base + 156 : fork + 266;
      const w = Math.max(width + family.length * partnerStep, 2 * extent, span);
      const h = Math.max(height, ...lower.map(t => t.rise + height), ...cols.map(c => rise + c.h));
      return { id, family, lower, cols, w, h, span, rise, fork, hasKids: kids.length > 0 };
    }

    function grow(block, center, y, depth, route = {}) {
      const { id, family, cols, span } = block;
      const x = center - family.length * partnerStep / 2;
      positions.set(id, { x, y, depth, ...route });
      family.forEach((p, index) => positions.set(String(p.person.id), {
        x: x + (index + 1) * partnerStep, y, depth, partnerId: id,
        isSpouse: p.isUnion, isCoParent: !p.isUnion, union: p.union,
      }));
      for (const tip of block.lower) {
        grow(tip.kid, center + tip.x, y - tip.rise, depth + 1,
          { longRoot: tip.high, fork: tip.base, stem: center });
      }
      let left = center - span / 2;
      for (const col of cols) {
        const stacked = col.items.length > 1;
        const childX = left + (col.w + (stacked ? rail : 0)) / 2;
        let top = y - block.rise;
        for (const kid of col.items) {
          grow(kid, childX, top, depth + 1, {
            stem: center, fork: block.fork, via: stacked ? left + 6 : null,
          });
          top -= kid.h + gap;
        }
        left += col.w + gap;
      }
    }
    const start = measure(rootId);
    grow(start, start.family.length * partnerStep / 2, 0, 0);
    return positions;
  }

  const api = { layout, roots, width, height, step, partnerStep };
  if (typeof module !== "undefined") module.exports = api;
  else root.FTScheme = api;
})(globalThis);
