(function(){
  try{
    const isTouch = (navigator.maxTouchPoints||0) > 0 || ('ontouchstart' in window);
    const isSmall = window.matchMedia && window.matchMedia("(max-width: 820px)").matches;
    if(isTouch && isSmall) document.body.classList.add("ft-mobile");
  }catch(e){}
})();

/* v9.3 mobile header clock/date (non-breaking) */
(function(){
  const LS = {
    showClock: "ft_mobile_showClock",
    showTitle: "ft_mobile_showTitle",
  };

  const bar = document.querySelector(".ft-mobile-bar");
  if(!bar) return;

  const elClock = bar.querySelector("[data-ft=clock]");
  const elDate  = bar.querySelector("[data-ft=date]");
  const elTitle = bar.querySelector("[data-ft=title]");
  const elSubClock = bar.querySelector("[data-ft=subclock]");

  function fmtDate(d){
    // Armenian style: Օր.Ամիս.Տարի
    const dd = String(d.getDate()).padStart(2,"0");
    const mm = String(d.getMonth()+1).padStart(2,"0");
    const yyyy = d.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  }
  function fmtTime(d){
    const hh = String(d.getHours()).padStart(2,"0");
    const mn = String(d.getMinutes()).padStart(2,"0");
    return `${hh}:${mn}`;
  }

  function readBool(key, def){
    const v = localStorage.getItem(key);
    if(v === null) return def;
    return v === "1";
  }

  function applyVis(){
    const showClock = readBool(LS.showClock, true);
    const showTitle = readBool(LS.showTitle, true);
    bar.classList.toggle("ft-hide-clock", !showClock);
    bar.classList.toggle("ft-hide-title", !showTitle);

    if(elClock) elClock.style.display = showClock ? "" : "none";
    if(elDate)  elDate.style.display  = showClock ? "" : "none";
    if(elTitle) elTitle.style.display = showTitle ? "" : "none";
    if(elSubClock) elSubClock.style.display = (showClock && showTitle) ? "" : "none";
  }

  function tick(){
    const d = new Date();
    if(elClock) elClock.textContent = fmtTime(d);
    if(elDate)  elDate.textContent  = fmtDate(d);
    if(elSubClock) elSubClock.textContent = fmtTime(d);
  }

  applyVis();
  tick();
  setInterval(tick, 1000 * 15);

  // expose minimal API for menu toggles
  window.FTMobileUI = window.FTMobileUI || {};
  window.FTMobileUI.setShowClock = (on)=>{ localStorage.setItem(LS.showClock, on ? "1":"0"); applyVis(); };
  window.FTMobileUI.setShowTitle = (on)=>{ localStorage.setItem(LS.showTitle, on ? "1":"0"); applyVis(); };
  window.FTMobileUI.getShowClock = ()=> readBool(LS.showClock, true);
  window.FTMobileUI.getShowTitle = ()=> readBool(LS.showTitle, true);
})(); 
