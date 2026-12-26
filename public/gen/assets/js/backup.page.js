(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const button = get("btn-restore");
  const note = get("restore-note");
  get("btn-back").onclick = () => location.replace("/gen/mobile.html");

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
      if (backup?.meta?.version !== 1 ||
          (app && !["tohmatsar", "tohmatsar-local", "tohmatsar-pwa"].includes(app)) ||
          !Array.isArray(people) || !people.length ||
          !people.every(p => p?.id != null && typeof p.name === "string") ||
          !Array.isArray(branches) || !branches.every(b => b && typeof b === "object")) {
        note.textContent = "Տոհմածառի պահուստային ֆայլը վավեր չէ։";
        return;
      }
      const { user } = await window.FTUsers.me();
      if (!user) return location.replace("/login");
      // Restore only the authenticated owner's tree, never users, credentials or preferences.
      if (!confirm("Փոխարինե՞լ " + user.username + " հաշվի տոհմածառը։ Ֆայլում կա " + people.length + " անձ։")) return;
      await window.FTUsers.saveTree(people, branches, user.id);
      location.replace("/gen/mobile.html");
    } catch (err) {
      if (err.status === 401 || err.status === 409) return location.replace("/login");
      note.textContent = "Չհաջողվեց վերականգնել տոհմածառը։ Ստուգեք ֆայլը և կապը։";
    } finally {
      button.disabled = false;
    }
  };
})();
