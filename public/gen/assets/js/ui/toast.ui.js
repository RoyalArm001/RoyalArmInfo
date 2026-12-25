(function(){
  function show(msg){
    const t=document.getElementById("toast");
    if(!t) return alert(msg);
    t.textContent=msg;
    t.classList.remove("hidden");
    clearTimeout(show._t);
    show._t=setTimeout(()=>t.classList.add("hidden"),1600);
  }
  window.FTAppUI = window.FTAppUI || {};
  window.FTAppUI.toast = { show };
})();