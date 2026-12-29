(() => {
  "use strict";
  const ns = "http://www.w3.org/2000/svg";
  const svg = () => document.createElementNS(ns, "svg");
  const labels = {
    hy: ["Տպել", "Թղթի չափ", "Ուղղություն", "Ավտոմատ", "Ուղղաձիգ", "Հորիզոնական",
      "Ընթեռնելի՝ մի քանի թերթով ըստ կարիքի", "Տեղավորել մեկ թերթում", "Բացել նաև ծալված ճյուղերը",
      "անուն", "թերթ", "Անունները մանր կլինեն։ Ընտրեք ընթեռնելի ռեժիմը կամ ավելի մեծ թուղթ։",
      "Նախադիտում", "Տպել կամ պահել PDF", "Տպելու համար ծառը դատարկ է։", "Մասշտաբ", "Նախորդ", "Հաջորդ"],
    en: ["Print", "Paper", "Orientation", "Auto", "Portrait", "Landscape",
      "Readable · multiple sheets if needed", "Fit on one sheet", "Include folded branches",
      "names", "sheets", "Names will be small. Choose readable mode or larger paper.",
      "Preview", "Print or save PDF", "No tree to print.", "Scale", "Previous", "Next"],
    ru: ["Печать", "Бумага", "Ориентация", "Авто", "Книжная", "Альбомная",
      "Читаемо · при необходимости на нескольких листах", "На одном листе", "Включить свёрнутые ветви",
      "имён", "листов", "Имена будут мелкими. Выберите читаемый режим или бумагу побольше.",
      "Предпросмотр", "Печать или PDF", "Дерево пусто.", "Масштаб", "Назад", "Далее"],
  };

  // Measure clean print artwork independently from the live pan, zoom and theme.
  function artwork(expand) {
    const group = expand && window.FTLayout.expandedGroup
      ? window.FTLayout.expandedGroup() : document.getElementById("tree-group").cloneNode(true);
    group.removeAttribute("id");
    group.querySelectorAll(".wood-fold,.person-quick-actions,.collapse-badge,.link-flow-pulse,.gen-zones,.gen-rings,.r-hit,title,.fan-trunk").forEach(el => el.remove());
    group.querySelectorAll("[tabindex]").forEach(el => el.removeAttribute("tabindex"));
    group.querySelectorAll(".is-dimmed").forEach(el => el.classList.remove("is-dimmed"));
    // Keep masks local to each portrait. Sheet copies get unique ids below.
    const masks = new Map([...group.querySelectorAll("clipPath")].map(mask => [mask.id, mask]));
    group.querySelectorAll("image[clip-path]").forEach((image, i) => {
      const mask = masks.get(image.getAttribute("clip-path").slice(5, -1));
      if (!mask) return;
      mask.id = "paper-photo-" + i;
      image.before(mask);
      image.setAttribute("clip-path", "url(#" + mask.id + ")");
    });
    const stage = svg();
    stage.setAttribute("class", "gen-ink paper-measure");
    stage.append(group);
    document.body.append(stage);
    try {
      const names = group.querySelectorAll("[data-person-id]").length;
      if (!names) return null;
      const font = group.querySelector(".wood-person") ? 16 : group.querySelector(".r-daughter-label") ? 10 : group.querySelector(".r-node") ? 11
        : group.querySelector(".family-name") ? 14 : 17;
      const { x, y, width, height } = group.getBBox();
      const box = { x: x - 12, y: y - 12, width: width + 24, height: height + 24 };
      const parts = [];
      for (const layer of group.children) {
        if (layer.localName === "defs") continue;
        for (const el of layer.children) {
          const b = el.getBBox();
          const m = el.getCTM();
          if (!m) continue;
          const bounds = [new DOMPoint(b.x, b.y), new DOMPoint(b.x + b.width, b.y + b.height)]
            .map(point => point.matrixTransform(m));
          parts.push({ el, left: bounds[0].x - 4, top: bounds[0].y - 4,
            right: bounds[1].x + 4, bottom: bounds[1].y + 4 });
        }
      }
      return { parts, box, font, names };
    } finally { stage.remove(); }
  }

  function sheets(art, format, orientation, readable) {
    const plan = window.FTPrintPlan.plan(art.box, format, orientation, readable, art.font);
    for (const page of plan.pages) {
      page.parts = art.parts.filter(b => b.right > page.x && b.left < page.x + page.width
        && b.bottom > page.y && b.top < page.y + page.height);
    }
    plan.pages = plan.pages.filter(page => page.parts.length);
    return plan;
  }

  function sheet(plan, index, prefix) {
    const tile = plan.pages[index];
    const page = document.createElement("div");
    page.className = "paper-sheet";
    page.style.aspectRatio = plan.width + "/" + plan.height;
    const drawing = svg();
    drawing.setAttribute("class", "gen-ink");
    drawing.setAttribute("viewBox", [tile.x, tile.y, tile.width, tile.height].join(" "));
    drawing.style.cssText = `left:${1000/plan.width}%;top:${1000/plan.height}%;width:${100-2000/plan.width}%;height:${100-2600/plan.height}%`;
    // Copy only parts touching this tile, including connectors across page edges.
    for (const { el } of tile.parts) drawing.append(el.cloneNode(true));
    for (const mask of drawing.querySelectorAll("clipPath")) {
      mask.id = prefix + index + "-" + mask.id;
      mask.nextElementSibling.setAttribute("clip-path", "url(#" + mask.id + ")");
    }
    const footer = document.createElement("div");
    footer.className = "paper-footer";
    footer.textContent = "RoyalArm GEN" + (plan.pages.length > 1
      ? `   ·   ${tile.row+1} × ${tile.col+1}   ·   ${index+1} / ${plan.pages.length}` : "");
    page.append(drawing, footer);
    return page;
  }

  function print(plan) {
    const output = document.createElement("div");
    output.id = "gen-print-output";
    const style = document.createElement("style");
    style.textContent = `@page { size: ${plan.width}mm ${plan.height}mm; margin: 0; }
      @media print { #gen-print-output .paper-sheet { width:${plan.width}mm; height:${plan.height - 0.2}mm; } }`;
    output.append(style);
    plan.pages.forEach((_, i) => output.append(sheet(plan, i, "sheet-")));
    document.body.append(output);
    const clear = () => { output.remove(); window.removeEventListener("afterprint", clear); };
    window.addEventListener("afterprint", clear);
    try { window.print(); } catch (error) { clear(); throw error; }
  }

  window.FTPrintPanel = function build() {
    const panel = document.createElement("div");
    panel.className = "set-panel hidden";
    panel.dataset.panel = "print";
    let art, plan, page = 0;
    const find = selector => panel.querySelector(selector);
    function show() {
      const preview = find(".paper-preview");
      preview.replaceChildren(sheet(plan, page, "preview-"));
      find("output").textContent = (page + 1) + " / " + plan.pages.length;
      find(".paper-prev").disabled = !page;
      find(".paper-next").disabled = page === plan.pages.length - 1;
      preview.scrollTo(0, 0);
    }
    function refresh() {
      const l = labels[window.FTI18N.getLang()] || labels.hy;
      const values = [...panel.querySelectorAll("select")].map(el => el.value);
      const full = !!find("input")?.checked && !!window.FTLayout.expandedGroup;
      panel.innerHTML = `
        <div class="paper-options">
          <label>${l[1]}<select id="paper-size">${Object.keys(window.FTPrintPlan.sizes).map(s => '<option>' + s + '</option>').join("")}</select></label>
          <label>${l[2]}<select id="paper-direction"><option value="auto">${l[3]}</option><option value="portrait">${l[4]}</option><option value="landscape">${l[5]}</option></select></label>
          <label>${l[15]}<select id="paper-fit"><option value="read">${l[6]}</option><option value="fit">${l[7]}</option></select></label>
        </div>
        <label class="paper-expand"><input type="checkbox"> ${l[8]}</label>
        <div class="paper-info" aria-live="polite"></div>
        <div class="paper-preview" aria-label="${l[12]}"></div>
        <div class="paper-actions">
          <button type="button" class="paper-prev" aria-label="${l[16]}">←</button>
          <output></output>
          <button type="button" class="paper-next" aria-label="${l[17]}">→</button>
          <button type="button" class="paper-zoom" aria-label="${l[12]}" aria-pressed="false">＋</button>
          <button type="button" class="btn primary paper-print">${l[13]}</button>
        </div>`;
      panel.querySelectorAll("select").forEach((el,i) => { if (values[i]) el.value = values[i]; });
      find(".paper-expand").hidden = !window.FTLayout.expandedGroup;
      find("input").checked = full;
      art = artwork(full);
      if (!art) { panel.textContent = l[14]; return; }
      function update() {
        const format = find("#paper-size").value;
        plan = sheets(art, format, find("#paper-direction").value, find("#paper-fit").value === "read");
        page = 0;
        const info = find(".paper-info");
        info.textContent = [format, plan.width + " × " + plan.height + " mm", art.names + " " + l[9],
          plan.pages.length + " " + l[10], "≈ " + plan.points.toFixed(1) + " pt"].join("  ·  ");
        if (plan.points < 9.99) info.append(document.createElement("br"), l[11]);
        show();
      }
      panel.querySelectorAll("select").forEach(el => el.onchange = update);
      find("input").onchange = refresh;
      find(".paper-prev").onclick = () => { page--; show(); };
      find(".paper-next").onclick = () => { page++; show(); };
      find(".paper-zoom").onclick = e => {
        const on = find(".paper-preview").classList.toggle("zoom");
        e.currentTarget.setAttribute("aria-pressed", String(on));
        e.currentTarget.textContent = on ? "−" : "＋";
      };
      find(".paper-print").onclick = () => print(plan);
      update();
    }
    panel._refresh = refresh;
    panel._clear = () => {
      art = plan = null;
      find(".paper-preview")?.replaceChildren();
    };
    return panel;
  };
})();
