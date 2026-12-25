/* v9.3 mobile drawer menu + toggles (non-breaking) */
(function(){
  const LS = {
    animOff: "ft_mobile_animOff",
    animOn: "ft_ui_animations_v1",
  };

  function readAnimOn(){
    // Prefer the unified key used elsewhere
    const v = localStorage.getItem(LS.animOn);
    if(v === "0") return false;
    if(v === "1") return true;
    // fallback legacy
    return localStorage.getItem(LS.animOff) !== "1";
  }
  function writeAnimOn(on){
    localStorage.setItem(LS.animOn, on ? "1" : "0");
    /* synced via writeAnimOn */ // keep legacy in sync
    document.documentElement.classList.toggle("anim-off", !on);
  }


  // Apply animation state on load
  try{ writeAnimOn(readAnimOn()); }catch(e){}

  const btnOpen = document.querySelector("[data-ft=open-menu]");
  const btnClose = document.querySelector("[data-ft=close-menu]");
  const backdrop = document.querySelector(".ft-mobile-backdrop");
  const drawer = document.querySelector(".ft-mobile-drawer");
  if(!btnOpen || !drawer) return;

  function readBool(key, def){
    const v = localStorage.getItem(key);
    if(v === null) return def;
    return v === "1";
  }
  function setBool(key, val){
    localStorage.setItem(key, val ? "1":"0");
  }

  function openMenu(){ if(!document.body.classList.contains("ft-mobile")) return; document.body.classList.add("ft-mobile-menu-open"); }
  function closeMenu(){ document.body.classList.remove("ft-mobile-menu-open"); }

  btnOpen.addEventListener("click", openMenu);
  if(btnClose) btnClose.addEventListener("click", closeMenu);
  if(backdrop) backdrop.addEventListener("click", closeMenu);

  // toggles
  const swAnim  = document.querySelector("[data-ft=switch-anim]");
  const swClock = document.querySelector("[data-ft=switch-clock]");
  const swTitle = document.querySelector("[data-ft=switch-title]");

  function applyAnim(){
    const animOff = readBool(LS.animOff, false);
    document.body.classList.toggle("ft-anim-off", animOff);
    if(swAnim) swAnim.classList.toggle("is-on", !animOff);
  }

  function initSwitch(sw, getter, setter){
    if(!sw) return;
    const refresh = ()=> sw.classList.toggle("is-on", !!getter());
    refresh();
    sw.addEventListener("click", ()=>{ setter(!getter()); refresh(); });
  }

  // animation: switch shows ON state when animOff=false
  if(swAnim){
    swAnim.addEventListener("click", ()=>{
      const animOff = readBool(LS.animOff, false);
      setBool(LS.animOff, !animOff);
      applyAnim();
    });
  }

  // clock/title use header API
  initSwitch(swClock, ()=> window.FTMobileUI?.getShowClock?.(), (v)=> window.FTMobileUI?.setShowClock?.(v));
  initSwitch(swTitle, ()=> window.FTMobileUI?.getShowTitle?.(), (v)=> window.FTMobileUI?.setShowTitle?.(v));

  applyAnim();
})(); 
