// GEN follows Armenian civil time even if the device uses another timezone.
(() => {
  "use strict";
  const hours = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Yerevan", hour: "numeric", hourCycle: "h23" });
  function light(choice, now = new Date()) {
    if (choice === "dark" || choice === "light") return choice === "light";
    const hour = Number(hours.format(now));
    return hour >= 7 && hour < 19;
  }

  function watch(key, render) {
    let choice;
    function apply() {
      try { choice = localStorage.getItem(key); } catch {}
      if (choice !== "dark" && choice !== "light") choice = "auto";
      render(light(choice), choice);
    }
    apply();
    const refresh = () => { if (!document.hidden && choice === "auto") apply(); };
    setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("storage", e => { if (e.key === key || !e.key) apply(); });
    return {
      get choice() { return choice; },
      set(value) {
        choice = value;
        try { localStorage.setItem(key, value); } catch {}
        apply();
      },
    };
  }
  window.FTDaylight = { light, watch };
})();
