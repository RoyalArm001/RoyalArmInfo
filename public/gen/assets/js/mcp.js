(() => {
  "use strict";
  const open = document.getElementById("gm-open");
  if (!open) return;
  const dialog = document.createElement("dialog");
  dialog.id = "gm-dialog";
  dialog.setAttribute("aria-labelledby", "gm-title");
  dialog.innerHTML = `
    <div class="gm-head"><h2 id="gm-title">🤖 Claude AI / MCP</h2>
      <button type="button" id="gm-close" aria-label="Փակել">×</button>
    </div>
    <div class="gm-body">
      <p>Միացրեք Claude Code-ը կամ այլ MCP ծրագիր ձեր պահպանված տոհմածառին։ Կապը միայն կարդալու համար է։ Մուտքը հետ կանչելը չի ջնջի նախկինում ստացված տվյալները։</p>
      <div id="gm-notice" role="status" aria-live="polite"></div>
      <button id="gm-refresh" type="button" hidden>Փորձել կրկին</button>
      <div class="gm-line" id="gm-global" hidden>
        <strong>Մուտք իմ տոհմածառին</strong>
        <button id="gm-toggle" type="button" role="switch" aria-checked="false"></button>
      </div>
      <section id="gm-access" hidden>
        <h3>Մուտքի բանալիներ</h3>
        <div id="gm-grants"></div>
        <form id="gm-issue">
          <label>Իմ կամ աշխատակցի անունը
            <input id="gm-label" maxlength="60" required placeholder="Օրինակ՝ Անի" autocomplete="off">
          </label>
          <div class="gm-choices">
            <label>Դեր<select id="gm-role">
              <option value="summary">Վիճակագրություն</option>
              <option value="reader">Ընթերցող</option>
            </select></label>
            <label>Ժամկետ<select id="gm-days">
              <option value="1">1 օր</option><option value="7">7 օր</option><option value="30">30 օր</option>
            </select></label>
          </div>
          <p id="gm-description"></p>
          <p>Բանալին ստացողը կունենա ընտրված իրավունքները։ Անունը միայն ձեր ցուցակի համար է։ Տվեք միայն վստահելի անձի։</p>
          <button class="gm-primary">Ստեղծել բանալի</button>
        </form>
        <div id="gm-secret" hidden>
          <strong>Պահեք բանալին հիմա</strong>
          <p>Փակելուց հետո այն այլևս չի ցուցադրվի։ Մի տեղադրեք բանալին զրույցում կամ Git-ում։</p>
          <div class="gm-line"><input type="password" id="gm-key" readonly aria-label="Բանալի" autocomplete="off">
            <button type="button" data-copy="gm-key">Պատճենել</button></div>
          <button id="gm-done" type="button">Պահեցի</button>
        </div>
        <h3>MCP ստուդիա</h3>
        <p>Claude Code-ի համար սահմանեք GEN_MCP_TOKEN միջավայրի փոփոխականը ձեր բանալիով։ Ձեր անձնական նախագծի .mcp.json ֆայլի մեջ ավելացրեք այս կարգավորումը և նորից բացեք Claude Code-ը։</p>
        <pre id="gm-config"></pre>
        <button type="button" data-copy="gm-config">Պատճենել կարգավորումը</button>
        <a href="https://code.claude.com/docs/en/mcp" target="_blank" rel="noopener noreferrer">Միացման ուղեցույց ↗</a>
        <p>Օրինակ՝ «Քանի՞ մարդ կա իմ տոհմածառում»։ Հարցման արդյունքները հասանելի կլինեն ձեր ընտրած ծրագրին։</p>
        <h3>Ախտորոշում</h3>
        <p>Ստուգեք հասանելի գործիքներն ու վիճակագրությունը հենց GEN-ում՝ առանց Claude-ին տվյալ ուղարկելու։</p>
        <form id="gm-test">
          <input id="gm-probe" type="password" aria-label="Ստուգվող բանալի" placeholder="Մուտքագրեք ձեր բանալին" autocomplete="off">
          <button>Ստուգել կապը</button>
        </form>
        <output id="gm-output" aria-live="polite"></output>
        <div id="gm-reader" hidden>
          <h3>Փորձարկել ընթերցողի գործիքները</h3>
          <form id="gm-find">
            <input aria-label="Անուն կամ ազգանուն" id="gm-query" maxlength="100" required placeholder="Անուն կամ ազգանուն">
            <button>Փնտրել</button>
          </form>
          <div id="gm-results"></div>
          <output id="gm-relations" aria-live="polite"></output>
        </div>
      </section>
    </div>`;
  document.body.append(dialog);
  const el = id => dialog.querySelector("#gm-" + id);
  const endpoint = location.origin + "/api/gen/mcp";
  el("config").textContent = JSON.stringify({mcpServers: {gen: {
    type: "http", url: endpoint, headers: {Authorization: "Bearer ${GEN_MCP_TOKEN}"}
  }}}, null, 2);

  let state, owner, revision = 0;
  const describe = () => {
    el("description").textContent = el("role").value === "summary"
      ? "Միայն մարդկանց և կապերի քանակը՝ առանց անունների։"
      : "Վիճակագրություն, անուններով որոնում և ծնող–երեխա կապեր։";
  };
  el("role").onchange = describe;
  let lookup = 0;
  function resetSearch() {
    lookup++;
    el("reader").hidden = true;
    el("query").value = "";
    el("results").replaceChildren();
    el("relations").textContent = "";
    el("find").onsubmit = null;
  }
  function clearSecret() {
    resetSearch();
    el("secret").hidden = true;
    el("key").value = el("probe").value = el("output").textContent = "";
    el("issue").hidden = (state?.grants.length || 0) >= 5;
  }
  function render(data) {
    const { token, ...status } = data;
    state = status;
    el("global").hidden = false;
    el("access").hidden = !state.enabled;
    el("toggle").setAttribute("aria-checked", String(state.enabled));
    el("toggle").textContent = state.enabled ? "Միացված է" : "Անջատված է";
    el("grants").replaceChildren();
    if (!state.grants.length) el("grants").textContent = "Գործող բանալի չկա։";
    for (const grant of state.grants) {
      const row = document.createElement("div");
      row.className = "gm-line";
      const label = document.createElement("div");
      label.textContent = grant.label;
      const info = document.createElement("small");
      info.textContent = (grant.role === "summary" ? "Վիճակագրություն" : "Ընթերցող") + " · " +
        new Date(grant.expires).toLocaleString("hy-AM");
      label.append(info);
      const revoke = document.createElement("button");
      revoke.textContent = "Հետ կանչել";
      revoke.onclick = () => {
        if (confirm("Հետ կանչե՞լ «" + grant.label + "» բանալին։")) update({action:"revoke", slot:grant.slot});
      };
      row.append(label, revoke);
      el("grants").append(row);
    }
    clearSecret();
    if (token) {
      el("issue").reset();
      describe();
      el("issue").hidden = true;
      el("secret").hidden = false;
      el("key").value = token;
      el("key").focus();
    }
    el("notice").textContent = data.conflict ? "Ցանկը փոխվել է։ Կրկին փորձեք։" :
      !state.enabled ? "Արտաքին ծրագրերը մուտք չունեն։" :
      state.grants.length === 5 ? "Ստեղծվել է 5 բանալի։ Նորի համար հետ կանչեք գործողներից մեկը։" : "";
  }
  async function update(action) {
    const rev = ++revision;
    el("notice").textContent = "Ստուգվում է…";
    el("refresh").hidden = true;
    dialog.querySelectorAll("button:not(#gm-close)").forEach(b => b.disabled = true);
    try {
      const res = await fetch(endpoint + "/access", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: {"Content-Type":"application/json"}, signal: AbortSignal.timeout(30000),
        body: JSON.stringify({...action, userId:owner}),
      });
      if (res.status === 401 || res.status === 409) return location.replace("/login");
      if (!res.ok) throw Error();
      const data = await res.json();
      if (rev === revision && dialog.open) render(data);
    } catch {
      if (rev !== revision) return;
      clearSecret();
      el("access").hidden = el("global").hidden = true;
      el("notice").textContent = "Չհաջողվեց ստուգել մուտքերը։ Թարմացրեք ցանկը։";
      el("refresh").hidden = false;
    } finally {
      if (rev === revision) dialog.querySelectorAll("button").forEach(b => b.disabled = false);
    }
  }
  open.onclick = async () => {
    if (!await window.FTGenSync?.ready || dialog.open) return;
    owner = window.FTGenSync.getUserId();
    if (!owner) return location.replace("/login");
    el("global").hidden = el("access").hidden = true;
    describe();
    dialog.showModal();
    dialog.scrollTop = 0;
    update({action:"status"});
  };
  el("close").onclick = () => dialog.close();
  dialog.onclose = () => {
    revision++;
    clearSecret();
    el("issue").reset();
    el("grants").replaceChildren();
    state = owner = null;
  };
  el("refresh").onclick = () => update({action:"status"});
  el("done").onclick = () => { revision++; clearSecret(); };
  el("toggle").onclick = () => {
    if (state.enabled && !confirm("Անջատե՞լ կապը և անվավեր դարձնել բոլոր բանալիները։")) return;
    update({action:"toggle", enabled:!state.enabled});
  };
  el("issue").onsubmit = event => {
    event.preventDefault();
    const slot = [1,2,3,4,5].find(n => !state.grants.some(g => g.slot === n));
    const label = el("label").value.trim();
    if (slot && label) update({action:"issue",slot,label,role:el("role").value,days:Number(el("days").value)});
  };
  for (const button of dialog.querySelectorAll("[data-copy]")) {
    button.onclick = async () => {
      const source = dialog.querySelector("#" + button.dataset.copy);
      try {
        await navigator.clipboard.writeText(source.value || source.textContent);
        const label = button.textContent;
        button.textContent = "Պատճենված է";
        setTimeout(() => button.textContent = label, 1400);
      } catch {
        if (source.select) source.select();
        else window.getSelection().selectAllChildren(source);
        el("notice").textContent = "Պատճենեք ընտրված տեքստը ձեռքով։";
      }
    };
  }
  function enableSearch(rpc) {
    el("reader").hidden = false;
    const display = person => person.name + " (" + person.id + ")";
    async function run(name, args, show) {
      const current = ++lookup;
      el("relations").textContent = "Բեռնվում է…";
      try {
        const result = await rpc(current + 3, "tools/call", {name, arguments:args});
        if (current !== lookup) return;
        el("relations").textContent = "";
        show(JSON.parse(result.content[0].text));
      } catch {
        if (current === lookup) el("relations").textContent = "Հարցումը չհաջողվեց։ Ստուգեք կապը։";
      }
    }
    el("find").onsubmit = event => {
      event.preventDefault();
      const name = el("query").value.trim();
      if (!name) return;
      el("results").replaceChildren();
      run("find_people", {name}, matches => {
        if (!matches.length) el("relations").textContent = "Արդյունք չկա։";
        for (const person of matches) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = display(person);
          button.onclick = () => run("family_links", {id:person.id}, links => {
            if (!links.member) return el("relations").textContent = "Տվյալները փոխվել են։ Կրկին փնտրեք։";
            el("relations").textContent = display(links.member) + "\\nԾնող՝ " +
              (links.parent ? display(links.parent) : "նշված չէ") + "\\nԵրեխաներ՝ " + links.totalChildren +
              "\\n" + links.children.map(display).join(", ") + (links.totalChildren > 50 ? "…" : "");
          });
          el("results").append(button);
        }
      });
    };
  }
  el("test").onsubmit = async event => {
    event.preventDefault();
    const rev = ++revision;
    const token = el("probe").value.trim() || el("key").value;
    if (!token) return el("output").textContent = "Նախ մուտքագրեք կամ ստեղծեք բանալի։";
    resetSearch();
    el("probe").value = "";
    el("output").textContent = "Ստուգվում է…";
    async function rpc(id, method, params) {
      const r = await fetch(endpoint, {
        method:"POST", credentials:"omit", redirect:"error", signal:AbortSignal.timeout(20000),
        headers: { Authorization:"Bearer " + token, "Content-Type":"application/json", Accept:"application/json, text/event-stream" },
        body:JSON.stringify({jsonrpc:"2.0",id,method,params}),
      });
      if (!r.ok) throw Error();
      const { result } = await r.json();
      if (!result || result.isError) throw Error();
      return result;
    }
    try {
      const list = await rpc(1,"tools/list",{});
      const summary = await rpc(2,"tools/call",{name:"tree_summary",arguments:{}});
      const info = JSON.parse(summary.content[0].text);
      if (rev !== revision) return;
      if (list.tools.some(t => t.name === "find_people")) enableSearch(rpc);
      el("output").textContent = "Կապը գործում է։ Մարդիկ՝ " + info.people +
        " · կապեր՝ " + info.links + " · չգտնված ծնողներ՝ " + info.missingParents +
        "։ Գործիքներ՝ " + list.tools.map(t=>t.name).join(", ");
    } catch {
      if (rev === revision) el("output").textContent = "Կապը չհաստատվեց։ Ստուգեք բանալին, ժամկետն ու հասանելիությունը։";
    }
  };
})();
