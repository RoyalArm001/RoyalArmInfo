/* assets/js/tree.js
   FT.renderTree compatible (old API)
   Includes:
   - Bottom-up layout
   - Clan-colored links + fallback colors
   - No-gap links (touch circles)
   - Sizes: root +50%, clan +40%, descendants +70%
   - Guest: no +/- ; click shows info bubble
*/

(function () {
  function ftGetYear(v){
    const n = parseInt(String(v ?? "").trim(), 10);
    return Number.isFinite(n) ? n : null;
  }
  function ftIsDeceased(p){
    if (!p) return false;

    // Backward compatibility: respect stored flags if present
    if (typeof p.deceased === "boolean") return p.deceased;
    if (typeof p.isDeceased === "boolean") return p.isDeceased;
    if (typeof p.dead === "boolean") return p.dead;

    const st = String(p.status || "").toLowerCase();
    if (st === "deceased" || st === "dead" || st === "rip") return true;

    const dy = ftGetYear(p.deathYear ?? p.diedYear ?? p.death ?? p.death_year);
    if (!dy) return false;
    const cy = new Date().getFullYear();
    return dy > 0 && dy <= cy;

  }
  function ftIsAlive(p){ return !ftIsDeceased(p); }

  const NS = "http://www.w3.org/2000/svg";
  const el = (t) => document.createElementNS(NS, t);

  const safeId = (s) => String(s || "").replace(/[^a-zA-Z0-9_-]+/g, "_");

  const initialsOf = (name) => {
    const s = String(name || "").trim();
    if (!s) return "";
    const parts = s.split(/\s+/).filter(Boolean);
    const a = parts[0]?.[0] || "";
    const b = (parts[1]?.[0] || parts[0]?.[1] || "");
    return (a + b).toUpperCase();
  };

  const pickPhoto = (p) => {
    const v = (p && (p.photoUrl || p.photo || p.avatar || p.image || p.img)) || "";
    return String(v || "").trim();
  };

  // Resolve relative URLs for SVG <image> href so that photos work reliably
  // on localhost + on domain (also helps when users paste relative paths).
  const resolvePhotoUrl = (url) => {
    const u = String(url || "").trim();
    if (!u) return "";
    try {
      return new URL(u, window.location.href).href;
    } catch {
      return u;
    }
  };

  const splitName2 = (name) => {
    const s = String(name || "").trim();
    if (!s) return ["", ""];
    const parts = s.split(/\s+/).filter(Boolean);
    const a = parts[0] || "";
    const b = parts.slice(1).join(" ");
    return [a, b];
  };


  // sizes
  // NOTE: base node radius is scaled by depth + children count ("branches"):
  // depth 0 (root) => +50% ; depth 1 => +30% ; each child => +5% (capped)
  const BASE = { node: 12 };
  const SCALE = { node: 1.7 };

  // spacing + shift
  // Tweaked for a more "genealogy" feel: grows upward and spreads wider as depth increases.
  // Spacing tuned for “real tree” feel: more vertical growth, less horizontal “snake”.
  const GAP = { x: 120, y: 260 };
  const SHIFT = { x: 340, y: 520 };

  // Expose shift for pan/zoom auto-fit (mobile-first anchoring)
  try{ window.FT_TREE_SHIFT = { x: SHIFT.x, y: SHIFT.y }; }catch(e){}


  // ---------- bubble (guest) ----------
  function ensureBubble() {
    let b = document.getElementById("node-bubble");
    if (!b) {
      b = document.createElement("div");
      b.id = "node-bubble";
      b.className = "hidden";
      document.body.appendChild(b);

      b.addEventListener("click", (e) => e.stopPropagation());
      document.addEventListener("click", () => b.classList.add("hidden"));
      window.addEventListener("resize", () => b.classList.add("hidden"));
      window.addEventListener("scroll", () => b.classList.add("hidden"), true);
    }
    return b;
  }

  function showBubble(p, anchorEl) {
    const b = ensureBubble();

    const r = anchorEl.getBoundingClientRect();
    const born = p.birthYear ?? p.birth ?? p.year ?? "—";
    const died = (ftIsDeceased(p)) ? "Այո" : "Ոչ";

    // parent (father) name
    // IMPORTANT: use AppState as source of truth (so parent/notes don't show stale seed data)
    const people = window.FTAppState?.getPeople?.() || window.FT?.people || [];
    const m = new Map((people||[]).map(x => [x.id, x]));
    const parent = p.parentId ? m.get(p.parentId) : null;
    const kids = (people||[]).filter(x=>x && x.parentId===p.id);

    const note = String(p.note||"").trim();
    const title = document.createElement("div");
    title.className = "ttl";
    title.textContent = p.name || "—";
    b.replaceChildren(title);
    const rows = [
      ["Հայր", parent ? (parent.name || parent.id) : "—"],
      ["Ծն.", born],
      ["Մահ.", died],
      ["Որդ.", kids.length || "—"],
    ];
    if (note) rows.push(["Նշում", note]);
    for (const [label, value] of rows) {
      const row = document.createElement("div");
      row.className = "row";
      row.appendChild(document.createElement("span")).textContent = label;
      row.appendChild(document.createElement("b")).textContent = value;
      b.appendChild(row);
    }
    b.style.position = "fixed";
    b.style.zIndex = "3000";
    b.style.left = Math.round(r.right + 12) + "px";
    b.style.top = Math.round(r.top + r.height / 2 - 44) + "px";

    b.classList.remove("hidden");
  }

  // ---------- branches / colors ----------
  function normalizeBranches(branches) {
    if (!branches) return { get: () => null };
    if (Array.isArray(branches)) {
      const by = new Map();
      for (const b of branches) by.set(b.clan, b);
      return { get: (clan) => by.get(clan) };
    }
    const by = new Map();
    for (const k of Object.keys(branches)) by.set(k, branches[k]);
    return { get: (clan) => by.get(clan) };
  }

  function hash(str = "") {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }

  function fallbackClanColor(clan) {
    const h = hash(clan) % 360;
    return `hsl(${h} 70% 60%)`;
  }

  function clanColor(branchesNorm, clan) {
    const b = branchesNorm.get(clan);
    return (b && b.color) ? b.color : fallbackClanColor(clan || "default");
  }

  // ---------- people graph ----------
  const mapById = (arr) => {
    const m = new Map();
    for (const x of arr || []) m.set(x.id, x);
    return m;
  };

  function build(people) {
    const m = mapById(people);
    for (const p of people) p.__kids = [];
    const roots = [];
    for (const p of people) {
      if (p.parentId && m.has(p.parentId)) m.get(p.parentId).__kids.push(p);
      else roots.push(p);
    }
    // Keep a stable/expected child order:
    // - prefer explicit orderIndex (set on create), then createdAt,
    // - fallback to name (legacy data).
    for (const p of people) {
      p.__kids.sort((a, b) => {
        const ao = (a?.orderIndex ?? a?._order ?? a?.createdAt);
        const bo = (b?.orderIndex ?? b?._order ?? b?.createdAt);
        const aok = Number.isFinite(+ao);
        const bok = Number.isFinite(+bo);
        if (aok && bok) return (+ao) - (+bo);
        if (aok && !bok) return -1;
        if (!aok && bok) return 1;
        return String(a?.name || "").localeCompare(String(b?.name || ""));
      });
    }
    return { roots, m };
  }

  function depthWalk(root, fn) {
    const stack = [[root, 0]];
    while (stack.length) {
      const [n, d] = stack.pop();
      fn(n, d);
      const kids = n.__kids || [];
      for (let i = kids.length - 1; i >= 0; i--) stack.push([kids[i], d + 1]);
    }
  }

  function layoutBottomUp(root) {
    // True genealogy layout: grows upward by generations (Y), spreads by subtree widths (X).
    // This keeps branches under their parent and avoids the "flat" horizontal snake.

    let nextX = 0;
    const xStep = GAP.x;
    const yStep = GAP.y;

    function assign(node, depth) {
      node.__depth = depth;
      node.__y = -(depth * yStep);

      const kids = node.__kids || [];
      if (!kids.length) {
        // leaf
        node.__x = nextX;
        nextX += xStep;
        return node.__x;
      }

      // first assign children
      for (const k of kids) assign(k, depth + 1);

      // then center this node above its children
      const minX = kids[0].__x;
      const maxX = kids[kids.length - 1].__x;
      node.__x = (minX + maxX) / 2;
      return node.__x;
    }

    // root origin (will be re-centered to 0,0)
    assign(root, 0);

    // If a node has only ONE child, keep the chain vertical (avoid long left/right drift).
    (function alignSingleChild(n){
      const kids = n.__kids || [];
      if(kids.length === 1){
        const k = kids[0];
        const dx = (n.__x - k.__x);
        if(Math.abs(dx) > 0.001){
          (function shift(sub){
            sub.__x += dx;
            for(const kk of (sub.__kids || [])) shift(kk);
          })(k);
        }
      }
      for(const kk of kids) alignSingleChild(kk);
    })(root);

    // Recenter so root is at (0,0)
    const dx = root.__x;
    const dy = root.__y;

    (function shift(n) {
      n.__x -= dx;
      n.__y -= dy;
      for (const k of (n.__kids || [])) shift(k);
    })(root);
  }

  function isClanFounder(root, person) {
    return !!root && person && person.parentId === root.id;
  }

  function radiusFor(root, p) {
    const base = BASE.node * SCALE.node;
    const depth = Number(p.__depth || 0);
    let mult = 1.10;
    if (depth === 0) mult = 1.50;       // +50%
    else if (depth === 1) mult = 1.30;  // +30%
    const kids = Array.isArray(p.__kids) ? p.__kids.length : 0;
    const kidMult = Math.min(1.60, 1 + (kids * 0.05)); // cap +60%
    return base * mult * kidMult;
  }

  // trim link endpoints to circle edges (remove "gap")
  function pointAlong(x1, y1, x2, y2, dist) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    return { x: x1 + (dx / len) * dist, y: y1 + (dy / len) * dist };
  }

  // Curved connector with "branch-like" bend.
  // Keeps minimum curvature even when y-delta is small (prevents long flat "cables").
  // laneA/laneB are small per-sibling "ports" offsets to reduce overdraw near nodes.
  function linkD(x1, y1, x2, y2, laneA = 0, laneB = 0) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const sign = (dy === 0 ? 1 : Math.sign(dy));

    // Minimum bend depends on both vertical and horizontal span.
    // This makes long horizontal links still curve like branches.
    const v = Math.max(70, Math.min(260, Math.abs(dy) * 0.55 + Math.abs(dx) * 0.28));

    // Slightly different bend near the parent and near the child (more organic).
    const c1x = x1 + laneA;
    const c2x = x2 + laneB;
    const c1y = y1 + sign * v;
    const c2y = y2 - sign * (v * 0.85);

    return `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
  }

  // ---------- MAIN RENDER ----------
  function render(group, people, branches, state) {
    if (!group) return;
    group.innerHTML = "";

    // defs for avatar patterns (keep inside the same SVG scope)
    const defs = el("defs");
    group.appendChild(defs);

    people = Array.isArray(people) ? people : [];
    const branchesNorm = normalizeBranches(branches);

    const { roots, m } = build(people);

    // Root selection (stable):
    // 1) if ft_root_id_v1 exists and matches a person -> use it
    // 2) else choose among candidates (no valid parent) by max descendants
    function pickRoot(){
      let savedId = null;
      try{ savedId = localStorage.getItem("ft_root_id_v1"); }catch(e){}
      if(savedId){
        const s = String(savedId).trim();
        const found = people.find(p=>p && String(p.id)===s);
        if(found) return found;
      }

      // candidates: roots from build() (no parentId or missing parent)
      const candidates = (Array.isArray(roots) && roots.length) ? roots.slice() : [];
      if(candidates.length===0) return null;
      if(candidates.length===1) return candidates[0];

      // descendants count using adjacency map "m"
      const memo = new Map();
      const visiting = new Set();
      function descCount(p){
        if(!p || !p.id) return 0;
        const id = String(p.id);
        if(memo.has(id)) return memo.get(id);
        if(visiting.has(id)) return 0;
        visiting.add(id);
        const node = m.get(id) || p;
        const kids = (node.__kids || []);
        let sum = kids.length;
        for(const k of kids) sum += descCount(k);
        visiting.delete(id);
        memo.set(id, sum);
        return sum;
      }

      let best = candidates[0], bestN = -1;
      for(const p of candidates){
        const n = descCount(p);
        if(n > bestN){ bestN = n; best = p; }
      }
      return best;
    }

    const root = pickRoot();
    if (!root) return;

    layoutBottomUp(root);

    const gLinks = el("g"); gLinks.setAttribute("class", "links");
    const gNodes = el("g"); gNodes.setAttribute("class", "nodes");
    group.appendChild(gLinks);
    group.appendChild(gNodes);

    // LINKS (staggered, loop)
    let linkIdx = 0;
    depthWalk(root, (child, d) => {
      if (!child.parentId) return;
      const parent = m.get(child.parentId);
      if (!parent) return;

      // Deceased person: their incoming branch should NOT animate.
      // Accept multiple legacy flags for compatibility.
      const childDeceased = (child.deceased || child.status === "deceased" || child.alive === false);

      const r1 = radiusFor(root, parent);
      const r2 = radiusFor(root, child);

      const px = SHIFT.x + parent.__x, py = SHIFT.y + parent.__y;
      const cx = SHIFT.x + child.__x,  cy = SHIFT.y + child.__y;

      const a = pointAlong(px, py, cx, cy, r1 - 1);
      const b = pointAlong(cx, cy, px, py, r2 - 1);

      // Per-sibling "ports" (small offsets) to keep multiple links from collapsing into one thick line.
      const kids = (parent.__kids || []);
      const nKids = kids.length || 1;
      let laneA = 0, laneB = 0;
      if (nKids > 1) {
        const idx = Math.max(0, kids.indexOf(child));
        const gap = Math.min(28, 10 + (nKids * 1.25));
        const off = (idx - (nKids - 1) / 2) * gap;
        laneA = off;
        laneB = off * 0.35;
      }

      const path = el("path");
      path.setAttribute("class", "link");
      // Animated mode uses clan color; deceased branches are kept muted.
      path.setAttribute(
        "stroke",
        childDeceased ? "rgba(255,255,255,0.38)" : clanColor(branchesNorm, child.clan)
      );
      path.setAttribute("d", linkD(a.x, a.y, b.x, b.y, laneA, laneB));
      if (!childDeceased) {
        // animate link drawing (staggered by depth)
        try {
          path.classList.add("link-anim");
          const len = path.getTotalLength();
          path.style.setProperty("--dash", String(len));
          path.style.strokeDasharray = String(len);
          path.style.strokeDashoffset = String(len);
          // stagger per-branch (not all at once) — slower step; negative delay keeps the loop staggered forever
          const step = 0.35;
          path.style.animationDelay = (-Math.min(60, linkIdx) * step).toFixed(2) + "s";
          linkIdx++;
        } catch (e) {}

        // dotted “droplets” overlay (visual only)
        try {
          const dots = path.cloneNode(false);
          dots.setAttribute("class", "link link-dots");
          dots.style.animationDelay = path.style.animationDelay;
          gLinks.appendChild(path);
          gLinks.appendChild(dots);
        } catch (e) {
          gLinks.appendChild(path);
        }
      } else {
        // Deceased: keep a static line (no dash / no dots)
        path.style.strokeDasharray = "none";
        path.style.strokeDashoffset = "0";
        gLinks.appendChild(path);
      }
    });

    // NODES (bloom staggered)
    let nodeIdx = 0;
    depthWalk(root, (p) => {
      const g = el("g");
      const deceased = ftIsDeceased(p);
      g.setAttribute("class", "node" + (deceased ? " deceased" : ""));
      g.setAttribute("data-person-id", String(p.id));
g.setAttribute("transform", `translate(${SHIFT.x + p.__x},${SHIFT.y + p.__y})`);

      const r = radiusFor(root, p);
      const color = clanColor(branchesNorm, p.clan);

      const circle = el("circle");
      circle.setAttribute("r", String(r));
      circle.setAttribute("fill", color);
      circle.setAttribute("fill-opacity", deceased ? "0.35" : "0.45");
      circle.setAttribute("stroke", "rgba(255,255,255,0.22)");
      circle.setAttribute("stroke-width", "1.2");

      // If photo URL provided: render it INSIDE the circle (pattern fill)
      const photo = resolvePhotoUrl(pickPhoto(p));
      if (photo) {
        try {
          // Use clipPath + <image> inside the node group so the photo stays
          // perfectly centered even when the tree is panned/zoomed.
          const cid = "clip_" + safeId(p.id || p.name || "node");
          if (!defs.querySelector("#" + cid)) {
            const cp = el("clipPath");
            cp.setAttribute("id", cid);
            const cc = el("circle");
            cc.setAttribute("r", String(r));
            cp.appendChild(cc);
            defs.appendChild(cp);
          }

          const img = el("image");
          img.setAttributeNS("http://www.w3.org/1999/xlink", "href", photo);
          img.setAttribute("href", photo);
          img.setAttribute("crossorigin", "anonymous");
          // local coords within translated node group
          img.setAttribute("x", String(-r));
          img.setAttribute("y", String(-r));
          img.setAttribute("width", String(r * 2));
          img.setAttribute("height", String(r * 2));
          img.setAttribute("preserveAspectRatio", "xMidYMid slice");
          img.setAttribute("clip-path", `url(#${cid})`);
          g.appendChild(img);

          circle.setAttribute("fill", "transparent");
          circle.setAttribute("fill-opacity", "0");
          circle.setAttribute("stroke", "rgba(255,255,255,0.55)");
          circle.setAttribute("stroke-width", "1.6");
          circle.style.pointerEvents = "all";
        } catch (e) {
          // fallback stays as color
        }
      }
      // node bloom animation (sync-ish with link loop)
      try {
        circle.classList.add("node-anim");
        // slightly after links (negative delay keeps the loop staggered forever)
        const step = 0.35;
        circle.style.animationDelay = (-(Math.min(60, nodeIdx) * step) - 0.45).toFixed(2) + "s";
      } catch(e) {}
      g.appendChild(circle);

      nodeIdx++;

      // Name inside circle (fallback when no photo)
      if (!photo) {
        const [n1, n2] = splitName2(p.name || p.full_name || p.fullName || p.id);
        const t = el("text");
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("dominant-baseline", "middle");
        t.setAttribute("fill", "rgba(255,255,255,0.94)");
        t.setAttribute("font-weight", "900");
        t.setAttribute("font-family", "system-ui, -apple-system, Segoe UI, Roboto, Arial");
        t.style.pointerEvents = "none";

        const fs1 = Math.max(7, Math.floor(r * 0.46));
        const fs2 = Math.max(6, Math.floor(r * 0.34));

        const a = el("tspan");
        a.setAttribute("x", "0");
        a.setAttribute("y", String(n2 ? -2 : 1));
        a.setAttribute("font-size", String(fs1));
        a.textContent = (n1 || "").slice(0, 10);
        t.appendChild(a);

        if (n2) {
          const b = el("tspan");
          b.setAttribute("x", "0");
          b.setAttribute("dy", String(Math.max(9, Math.floor(r * 0.42))));
          b.setAttribute("font-size", String(fs2));
          b.setAttribute("fill", "rgba(255,255,255,0.85)");
          b.textContent = n2.slice(0, 12);
          t.appendChild(b);
        }

        g.appendChild(t);
      }


      // Side label: show ONLY when photo exists (so photo stays clean)
      if (photo) {
        const name = el("text");
        name.setAttribute("x", String(r + 12));
        name.setAttribute("y", "4");
        name.textContent = p.name || p.id;
        g.appendChild(name);
      }

      if (deceased) {
        const rip = el("text");
        rip.setAttribute("class", "rip");
        rip.setAttribute("x", "-10");
        rip.setAttribute("y", String(-(r + 10)));
        rip.textContent = "RIP";
        g.appendChild(rip);
      }

      // default = guest (NO quick edit) unless explicitly allowed
      const canQuick = (typeof state?.canQuickEdit === "function") ? !!state.canQuickEdit(p) : false;

      if (canQuick) {
        const plus = el("text");
        plus.setAttribute("class", "mini-btn");
        plus.setAttribute("x", "-10");
        plus.setAttribute("y", String(r + 22));
        plus.textContent = "+";
        plus.addEventListener("click", (e) => { e.stopPropagation(); state?.onQuickAdd?.(p); });
        g.appendChild(plus);

        const minus = el("text");
        minus.setAttribute("class", "mini-btn");
        minus.setAttribute("x", "10");
        minus.setAttribute("y", String(r + 22));
        minus.textContent = "−";
        minus.addEventListener("click", (e) => { e.stopPropagation(); state?.onQuickDelete?.(p); });
        g.appendChild(minus);
      }

      // hover polish
      g.addEventListener("mouseenter", () => {
        circle.setAttribute("fill-opacity", "0.85");
        circle.setAttribute("stroke", "rgba(226, 136, 18, 0.65)");
        circle.setAttribute("stroke-width", "2");
      });
      g.addEventListener("mouseleave", () => {
        circle.setAttribute("fill-opacity", deceased ? "0.35" : "0.45");
        circle.setAttribute("stroke", "rgba(21, 250, 101, 0.25)");
        circle.setAttribute("stroke-width", "1.2");
      });

      // click behavior:
      // guest -> bubble only
      // editor -> state.onSelect
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!canQuick) {
          showBubble(p, g);
          return;
        }
        state?.onSelect?.(p);
      });

      gNodes.appendChild(g);
    });
  }

  window.FT = window.FT || {};
  window.FT.renderTree = render;
})();
