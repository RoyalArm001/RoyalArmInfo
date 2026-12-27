(() => {
  "use strict";
  const open = document.getElementById("gm-open");
  if (!open) return;
  const desktop = !!document.getElementById("profile-toggle");
  const dialog = document.createElement("dialog");
  dialog.id = "gm-dialog";
  dialog.setAttribute("aria-labelledby", "gm-title");
  dialog.lang = "hy";
  dialog.innerHTML = desktop ? `
    <header class="gm-head">
      <span class="gm-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="26" height="26"><path d="M10 3Q10 12 19 12Q10 12 10 21Q10 12 1 12Q10 12 10 3ZM19 2V8M16 5H22M19 17V21M17 19H21"/></svg>
      </span>
      <div class="gm-brand">
        <h2 id="gm-title">Claude AI <span>/</span> MCP</h2>
        <small>Տոհմածառի տվյալներ · ըստ ընտրված իրավունքի</small>
      </div>
      <div id="gm-global" hidden>
        <button id="gm-toggle" type="button" role="switch" aria-label="MCP մուտք տոհմածառին" aria-checked="false"></button>
      </div>
      <button type="button" id="gm-close" aria-label="Փակել" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
      </button>
    </header>
    <div id="gm-notice" role="status" aria-live="polite"></div>
    <button id="gm-refresh" type="button" hidden>Փորձել կրկին</button>
    <div id="gm-off" hidden>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5zM9 12l2 2 4-4"/></svg>
      <h3>Արտաքին մուտքն անջատված է</h3>
      <p>Միացրեք MCP-ն, որպեսզի Claude Code-ում կամ այլ համատեղելի ծրագրում կարողանաք հարցեր տալ ձեր տոհմածառի մասին։</p>
      <p>Մուտքի համար անհրաժեշտ է նաև բանալի։ Դուք եք որոշում՝ տրամադրել միայն վիճակագրություն, թե նաև անուններ ու ընտանեկան կապեր։</p>
      <button id="gm-enable" type="button" class="gm-primary">Միացնել MCP-ն</button>
    </div>
    <div id="gm-access" hidden>
      <div class="gm-tabs" role="tablist" aria-label="MCP գործիքներ">
        <button type="button" role="tab" id="gm-tab-keys" aria-selected="true" aria-controls="gm-keys">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M13 13a6 6 0 1 1 3 3l-3 3h-3v3H3v-5zM17 7h.1"/></svg>Բանալիներ
        </button>
        <button type="button" role="tab" id="gm-tab-connect" aria-selected="false" aria-controls="gm-connect" tabindex="-1">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 8-5 4 5 4m8-8 5 4-5 4M14 4l-4 16"/></svg>Միացում
        </button>
        <button type="button" role="tab" id="gm-tab-check" aria-selected="false" aria-controls="gm-check" tabindex="-1">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12h5l3-8 4 16 3-8h5"/></svg>Ստուգում
        </button>
      </div>
      <div class="gm-pages">
        <section id="gm-keys" role="tabpanel" aria-labelledby="gm-tab-keys">
          <div class="gm-list">
            <h3>Գործող բանալիներ <span id="gm-count"></span></h3>
            <div id="gm-grants"></div>
            <p class="gm-hint">Բանալին հետ կանչելուց հետո դրանով այլևս հնարավոր չէ տվյալներ ստանալ։ Նախկինում ստացված տվյալները չեն ջնջվում։</p>
          </div>
          <form id="gm-issue" novalidate>
            <h3>Նոր բանալի</h3>
            <label for="gm-label">Բանալու անվանումը</label>
            <input id="gm-label" maxlength="60" required placeholder="Օրինակ՝ Անիի համակարգիչ" autocomplete="off" aria-describedby="gm-label-error">
            <small id="gm-label-error" role="alert"></small>
            <div class="gm-choices">
              <label>Մուտքի իրավունք
                <select id="gm-role">
                  <option value="summary">Վիճակագրություն</option>
                  <option value="reader">Ընթերցող</option>
                  <option value="editor">Խմբագիր</option>
                </select>
              </label>
              <label>Ժամկետ
                <select id="gm-days">
                  <option value="1">1 օր</option><option value="7">7 օր</option><option value="30">30 օր</option>
                </select>
              </label>
            </div>
            <p id="gm-description" aria-live="polite"></p>
            <button type="submit" class="gm-primary">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg>Ստեղծել բանալի
            </button>
            <small>Բանալին տրամադրեք միայն վստահելի անձի։</small>
          </form>
          <div id="gm-secret" class="gm-box" hidden>
            <h3>Պահեք նոր բանալին</h3>
            <p>Այն ցուցադրվում է միայն մեկ անգամ։ Մի ուղարկեք զրույցով և մի պահեք Git-ում։</p>
            <input type="password" id="gm-key" readonly aria-label="Նոր բանալի" autocomplete="off">
            <button type="button" data-copy="gm-key" class="gm-primary">Պատճենել բանալին</button>
            <button id="gm-done" type="button">Պահեցի</button>
          </div>
        </section>
        <section id="gm-connect" role="tabpanel" aria-labelledby="gm-tab-connect" hidden>
          <h3>Միացում Claude Code-ին</h3>
          <ol>
            <li>Ստեղծեք բանալի և այն վերագրեք <code>GEN_MCP_TOKEN</code> միջավայրի փոփոխականին։</li>
            <li>Այս կարգավորումն ավելացրեք ձեր նախագծի <code>.mcp.json</code> ֆայլում։</li>
            <li>Նորից բացեք Claude Code-ը և հարցրեք՝ «Քանի՞ մարդ կա իմ տոհմածառում»։</li>
          </ol>
          <div class="gm-code">
            <div><code>.mcp.json</code><button type="button" data-copy="gm-config">Պատճենել</button></div>
            <pre id="gm-config" tabindex="0"></pre>
          </div>
          <p>Հարցման արդյունքները հասանելի կլինեն ձեր ընտրած ծրագրին։</p>
          <a href="https://code.claude.com/docs/en/mcp" target="_blank" rel="noopener noreferrer">Claude Code-ի ուղեցույց ↗</a>
        </section>
        <section id="gm-check" role="tabpanel" aria-labelledby="gm-tab-check" hidden>
          <h3>Ստուգել բանալին</h3>
          <p>Հարցումն ուղարկվում է միայն GEN-ին։ Ստուգման ընթացքում Claude-ին տվյալներ չեն փոխանցվում։</p>
          <form id="gm-test">
            <input id="gm-probe" type="password" aria-label="Ստուգվող բանալի" placeholder="Տեղադրեք բանալին" autocomplete="off">
            <button class="gm-primary">Ստուգել կապը</button>
          </form>
          <div id="gm-output" role="status" aria-live="polite"></div>
          <div id="gm-reader" hidden>
            <h3>Որոնում տոհմածառում</h3>
            <form id="gm-find" novalidate>
              <input aria-label="Անուն կամ ազգանուն" id="gm-query" maxlength="100" required placeholder="Անուն կամ ազգանուն">
              <button>Փնտրել</button>
            </form>
            <div id="gm-results"></div>
            <output id="gm-relations" aria-live="polite"></output>
          </div>
        </section>
      </div>
    </div>` : `
    <div class="gm-head"><h2 id="gm-title">🤖 Claude AI / MCP</h2>
      <button type="button" id="gm-close" aria-label="Փակել">×</button>
    </div>
    <div class="gm-body">
      <p>Միացրեք Claude Code-ը կամ այլ MCP ծրագիր ձեր պահպանված տոհմածառին՝ ընտրված իրավունքով (միայն վիճակագրություն, ընթերցում կամ խմբագրում)։ Մուտքը հետ կանչելը չի ջնջի նախկինում ստացված տվյալները։</p>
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
              <option value="editor">Խմբագիր</option>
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

  let state, owner, revision = 0, updating = false;
  const tabs = [...dialog.querySelectorAll('[role="tab"]')];
  function page(tab) {
    if (!tab) return;
    for (const item of tabs) {
      item.setAttribute("aria-selected", String(item === tab));
      item.tabIndex = item === tab ? 0 : -1;
      document.getElementById(item.getAttribute("aria-controls")).hidden = item !== tab;
    }
    dialog.querySelector(".gm-pages").scrollTop = 0;
  }
  function labelError(message) {
    if (!desktop) return;
    el("label-error").textContent = message;
    el("label").setAttribute("aria-invalid", String(!!message));
  }
  if (desktop) {
    tabs.forEach((tab, index) => {
      tab.onclick = () => page(tab);
      tab.onkeydown = event => {
        const next = {ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:tabs.length-1}[event.key];
        if (next === undefined) return;
        event.preventDefault();
        const target = tabs[(next + tabs.length) % tabs.length];
        page(target);
        target.focus();
      };
    });
    el("enable").onclick = () => update({action:"toggle",enabled:true});
    el("label").oninput = () => labelError("");
  }
  function expiry(time) {
    const date = new Date(time);
    const pad = n => String(n).padStart(2,"0");
    return [pad(date.getDate()),pad(date.getMonth()+1),date.getFullYear()].join(".") +
      " · " + pad(date.getHours()) + ":" + pad(date.getMinutes());
  }
  const describe = () => {
    const map = {
      summary: "Միայն մարդկանց և կապերի քանակը՝ առանց անունների։",
      reader: "Վիճակագրություն, անուններով և տարեթվերով որոնում, ծնող–երեխա կապեր։",
      editor: "Ամբողջական ընթերցում + ավելացնել, փոխել, կապել, վերականգնելի ջնջել և պատմություն պահել։ Տրամադրեք միայն վստահելի ծրագրին։",
    };
    el("description").textContent = map[el("role").value] || map.summary;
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
    if (desktop) {
      delete el("output").dataset.result;
      el("probe").placeholder = "Տեղադրեք բանալին";
    }
    el("issue").hidden = (state?.grants.length || 0) >= 5;
    labelError("");
    if (desktop) el("grants").inert = false;
  }
  function render(data) {
    const { token, ...status } = data;
    state = status;
    el("global").hidden = false;
    el("access").hidden = !state.enabled;
    if (desktop) {
      el("off").hidden = state.enabled;
      el("count").textContent = state.grants.length + " / 5";
    }
    el("toggle").setAttribute("aria-checked", String(state.enabled));
    el("toggle").textContent = state.enabled ? "Միացված է" : "Անջատված է";
    el("grants").replaceChildren();
    if (!state.grants.length) {
      const empty = document.createElement("p");
      empty.className = "gm-empty";
      empty.textContent = desktop ? "Դեռ բանալի չկա։ Սկսեք նոր բանալի ստեղծելով։" : "Գործող բանալի չկա։";
      el("grants").append(empty);
    }
    for (const grant of state.grants) {
      const row = document.createElement("div");
      row.className = "gm-line";
      const label = document.createElement("div");
      label.textContent = grant.label;
      const info = document.createElement("small");
      const role = grant.role === "editor" ? "Խմբագիր" : grant.role === "reader" ? "Ընթերցող" : "Վիճակագրություն";
      if (desktop) {
        const tag = document.createElement("span");
        tag.className = "gm-role";
        tag.textContent = role;
        label.append(tag);
        info.textContent = "Մինչև " + expiry(grant.expires);
      } else {
        info.textContent = role + " · " + new Date(grant.expires).toLocaleString("hy-AM");
      }
      label.append(info);
      const revoke = document.createElement("button");
      revoke.textContent = "Հետ կանչել";
      revoke.setAttribute("aria-label", "Հետ կանչել «" + grant.label + "» բանալին");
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
      if (desktop) {
        el("grants").inert = true;
        el("probe").placeholder = "Կստուգվի նոր ստեղծված բանալին";
      }
      el("key").value = token;
      el("key").focus();
    }
    el("notice").textContent = data.conflict ? "Ցանկը փոխվել է։ Կրկին փորձեք։" :
      !state.enabled && !desktop ? "Արտաքին ծրագրերը մուտք չունեն։" :
      state.grants.length === 5 && !token ? "Նոր բանալի ստեղծելու համար հետ կանչեք գործողներից մեկը։" : "";
  }
  async function update(action) {
    if (updating) return;
    updating = true;
    const rev = ++revision;
    resetSearch();
    el("notice").textContent = "Ստուգվում է…";
    el("refresh").hidden = true;
    dialog.querySelectorAll("button:not(#gm-close),input,select").forEach(b => b.disabled = true);
    try {
      const res = await fetch(endpoint + "/access", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: {"Content-Type":"application/json"}, signal: AbortSignal.timeout(30000),
        body: JSON.stringify({...action, userId:owner}),
      });
      if (res.status === 401 || res.status === 409) return location.replace("/login");
      if (!res.ok) throw Object.assign(new Error(), {status:res.status});
      const data = await res.json();
      if (rev === revision && dialog.open) {
        render(data);
        if (desktop && action.action === "toggle" && data.enabled) page(tabs[0]);
      }
    } catch (error) {
      if (rev !== revision) return;
      clearSecret();
      el("access").hidden = el("global").hidden = true;
      if (desktop) el("off").hidden = true;
      el("notice").textContent = error.status === 429 ? "Հարցումները շատ են։ Փորձեք մեկ րոպեից։" :
        "Չհաջողվեց ստուգել մուտքերը։ Թարմացրեք ցանկը։";
      el("refresh").hidden = false;
    } finally {
      if (rev === revision) {
        updating = false;
        dialog.querySelectorAll("button,input,select").forEach(b => b.disabled = false);
        if (desktop && !el("secret").hidden) el("key").focus();
      }
    }
  }
  open.onclick = async () => {
    if (!await window.FTGenSync?.ready || dialog.open) return;
    owner = window.FTGenSync.getUserId();
    if (!owner) return location.replace("/login");
    el("global").hidden = el("access").hidden = true;
    if (desktop) el("off").hidden = true;
    page(tabs[0]);
    describe();
    dialog.showModal();
    dialog.scrollTop = 0;
    update({action:"status"});
  };
  el("close").onclick = () => dialog.close();
  dialog.onclose = () => {
    revision++;
    updating = false;
    clearSecret();
    el("issue").reset();
    el("grants").replaceChildren();
    state = owner = null;
    if (desktop) document.getElementById("profile-toggle")?.focus({preventScroll:true});
  };
  el("refresh").onclick = () => update({action:"status"});
  el("done").onclick = () => {
    revision++;
    clearSecret();
    if (desktop) {
      el("notice").textContent = state.grants.length === 5 ? "Նոր բանալի ստեղծելու համար հետ կանչեք գործողներից մեկը։" : "";
      (el("issue").hidden ? tabs[0] : el("label")).focus();
    }
  };
  el("toggle").onclick = () => {
    if (state.enabled && !confirm("Անջատե՞լ կապը և անվավեր դարձնել բոլոր բանալիները։")) return;
    update({action:"toggle", enabled:!state.enabled});
  };
  el("issue").onsubmit = event => {
    event.preventDefault();
    const slot = [1,2,3,4,5].find(n => !state.grants.some(g => g.slot === n));
    const label = el("label").value.trim();
    if (!label) {
      labelError("Գրեք բանալու անվանումը։");
      el("label").focus();
      return;
    }
    if (slot && label) update({action:"issue",slot,label,role:el("role").value,days:Number(el("days").value)});
  };
  for (const button of dialog.querySelectorAll("[data-copy]")) {
    button.onclick = async () => {
      const source = dialog.querySelector("#" + button.dataset.copy);
      if (!source.value && !source.textContent) return;
      try {
        await navigator.clipboard.writeText(source.value || source.textContent);
        const label = button.dataset.original || button.textContent;
        button.dataset.original = label;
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
      if (!name) {
        el("relations").textContent = "Գրեք անուն կամ ազգանուն։";
        el("query").focus();
        return;
      }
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
    if (updating) return;
    const rev = ++revision;
    const token = el("probe").value.trim() || el("key").value;
    resetSearch();
    if (desktop) delete el("output").dataset.result;
    if (!token) {
      el("output").textContent = "Նախ մուտքագրեք կամ ստեղծեք բանալի։";
      el("probe").focus();
      return;
    }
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
      if (rev !== revision) return;
      const summary = await rpc(2,"tools/call",{name:"tree_summary",arguments:{}});
      const info = JSON.parse(summary.content[0].text);
      if (rev !== revision) return;
      if (list.tools.some(t => t.name === "find_people")) enableSearch(rpc);
      if (desktop) {
        const output = el("output");
        output.dataset.result = "success";
        const modeLabel = list.tools.some(t => t.name === "add_person") ? "Խմբագիր" : el("reader").hidden ? "Վիճակագրություն" : "Ընթերցող";
        output.textContent = "Կապը գործում է · " + modeLabel;
        const stats = document.createElement("dl");
        for (const [name, value] of [["Անձինք", info.people], ["Կապեր", info.links], ["Չգտնված ծնողներ", info.missingParents]]) {
          const pair = document.createElement("div");
          const title = document.createElement("dt");
          const count = document.createElement("dd");
          title.textContent = name;
          count.textContent = value;
          pair.append(title, count);
          stats.append(pair);
        }
        output.append(stats);
        return;
      }
      el("output").textContent = "Կապը գործում է։ Մարդիկ՝ " + info.people +
        " · կապեր՝ " + info.links + " · չգտնված ծնողներ՝ " + info.missingParents +
        "։ Գործիքներ՝ " + list.tools.map(t=>t.name).join(", ");
    } catch {
      if (rev === revision) {
        if (desktop) el("output").dataset.result = "error";
        el("output").textContent = "Կապը չհաստատվեց։ Ստուգեք բանալին, ժամկետն ու հասանելիությունը։";
      }
    }
  };
})();
