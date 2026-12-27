(() => {
  "use strict";
  const get = (id) => document.getElementById(id);
  const btnExport = get("btn-export");
  const exportNote = get("export-note");
  const button = get("btn-restore");
  const note = get("restore-note");

  function homeUrl() {
    if (new URLSearchParams(location.search).get("view") === "mobile") return "/gen/mobile.html";
    return location.pathname.startsWith("/gen/") ? "/gen/index.html" : "/";
  }

  get("btn-back").onclick = () => location.replace(homeUrl());

  if (btnExport) {
    btnExport.onclick = async () => {
      btnExport.disabled = true;
      exportNote.textContent = "";
      try {
        const res = await window.FTUsers.exportBackup();
        const backup = res.backup;
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        const ts = new Date().toISOString().replace(/[:.]/g, "-");
        a.href = URL.createObjectURL(blob);
        a.download = `royalarm-gen-backup-${ts}.json`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        exportNote.textContent = `Ներբեռնվեց ✅ (${backup.data.people.length} անձ, ${backup.data.branches.length} ճյուղ)`;
      } catch (err) {
        if (err.status === 401) return location.replace("/login");
        exportNote.textContent = err.message || "Չհաջողվեց արտահանել պահուստային ֆայլը։";
      } finally {
        btnExport.disabled = false;
      }
    };
  }

  button.onclick = async () => {
    const file = get("backup-file").files[0];
    if (!file) {
      note.textContent = "Ընտրեք պահուստային ֆայլը։";
      return;
    }
    button.disabled = true;
    note.textContent = "";
    try {
      const backup = JSON.parse(await file.text());
      const { people, branches = [] } = backup?.data || {};
      const app = backup?.meta?.app;
      const ver = backup?.meta?.version;
      if (
        (ver !== 1 && ver !== 2) ||
        (app && !["royalarm-gen", "tohmatsar", "tohmatsar-local", "tohmatsar-pwa"].includes(app)) ||
        !Array.isArray(people) || !people.length ||
        !people.every((p) => p?.id != null && typeof p.name === "string") ||
        !Array.isArray(branches) || !branches.every((b) => b && typeof b === "object")
      ) {
        note.textContent = "Տոհմածառի պահուստային ֆայլը վավեր չէ։";
        return;
      }
      const { user } = await window.FTUsers.me();
      if (!user) return location.replace("/login");
      if (!confirm("Փոխարինե՞լ " + user.username + " հաշվի տոհմածառը։ Ֆայլում կա " + people.length + " անձ։")) return;
      const restored = await window.FTUsers.restoreBackup(backup);
      note.textContent = `Վերականգնվեց ✅ (${restored.restored} անձ)։ Վերադարձ…`;
      setTimeout(() => location.replace(homeUrl()), 400);
    } catch (err) {
      if (err.status === 401 || err.status === 409) return location.replace("/login");
      note.textContent = err.message || "Չհաջողվեց վերականգնել տոհմածառը։ Ստուգեք ֆայլը և կապը։";
    } finally {
      button.disabled = false;
    }
  };
})();
