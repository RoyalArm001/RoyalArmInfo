/* assets/js/ui/title.clock.ui.js
   Desktop clock under "Տոհմածառ" title (independent from mobile design)
*/
(function(){
  const LS = { showClock: "ft_mobile_showClock" }; // reuse existing preference key
  const el = document.getElementById("title-clock");
  if(!el) return;

  function readBool(key, def){
    const v = localStorage.getItem(key);
    if(v === null) return def;
    return v === "1";
  }

  function fmtTime(d){
    const hh = String(d.getHours()).padStart(2,"0");
    const mn = String(d.getMinutes()).padStart(2,"0");
    return `${hh}:${mn}`;
  }

  function applyVis(){
    const show = readBool(LS.showClock, true);
    el.style.display = show ? "" : "none";
  }

  function tick(){
    el.textContent = fmtTime(new Date());
  }

  // expose controls for Settings
  window.FTDesktopUI = window.FTDesktopUI || {};
  window.FTDesktopUI.setShowClock = (on)=>{ localStorage.setItem(LS.showClock, on ? "1":"0"); applyVis(); };
  window.FTDesktopUI.getShowClock = ()=> readBool(LS.showClock, true);

  applyVis();
  tick();
  setInterval(tick, 1000);

  // keep in sync if preference changes elsewhere
  window.addEventListener("storage", (e)=>{ if(e && e.key === LS.showClock) applyVis(); });
})();
