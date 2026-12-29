(function () {
  function canEdit(sess, person) {
    if (!sess || window.FTLayout?.getMode?.() === "radial") return false;
    if (sess.role === "viewer" || sess.shareMode === "view" || sess.accessRole === "view") return false;
    const allowed = Array.isArray(sess.allowedClans) ? sess.allowedClans : [];
    const scoped = Boolean(sess.scopeClan) && !allowed.includes("*");
    if (!scoped && (sess.role === "admin" || sess.role === "user")) return true;
    if (!person?.clan) return false;
    return allowed.includes("*") || allowed.includes(person.clan);
  }
  window.FTAppPerm = { canEdit };
})();
