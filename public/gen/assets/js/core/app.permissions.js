(function () {
  function canEdit(sess, person) {
    if (!sess) return false;
    if (sess.role === "admin" || sess.role === "user") return true;
    if (!person?.clan) return false;
    const a = sess.allowedClans || [];
    return a.includes("*") || a.includes(person.clan);
  }
  window.FTAppPerm = { canEdit };
})();
