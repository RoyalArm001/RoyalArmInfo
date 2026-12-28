// assets/js/bg.preset.js
// Applies selected background animation preset (bg-1..bg-4) across all pages.
(function(){
  const KEY = "ft_bg_preset_v1"; // values: 1|2|3|4
  function apply(){
    const v = String(localStorage.getItem(KEY) || "1");
    const html = document.documentElement;
    html.classList.toggle("anim-off", localStorage.getItem("ft_anim_on") === "0");
    html.classList.remove("bg-1","bg-2","bg-3","bg-4");
    html.classList.add(v==="2"?"bg-2":v==="3"?"bg-3":v==="4"?"bg-4":"bg-1");
  }
  window.addEventListener("storage", (e)=>{ if(e.key===KEY || e.key==="ft_anim_on") apply(); });
  if(document.readyState==="loading"){
    document.addEventListener("DOMContentLoaded", apply);
  }else{
    apply();
  }
  // expose helper for settings UI
  window.FT_applyBgPreset = apply;
})();
