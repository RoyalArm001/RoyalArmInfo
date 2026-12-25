(function(){
  const $=(s)=>document.querySelector(s);

  function boot(){
    const container=$("#tree-container");
    const viewport=$("#tree-viewport");
    const group=$("#tree-group");
    if(!container || !viewport || !group) return alert("Missing tree DOM ids");

    const pz = window.FT.attachPanZoom(container, viewport);

    // Center only on first load. After adding/editing people, keep the current view (user can press reset manually).
    let didInitialCenter = false;
    // expose for mobile center button and debugging (safe)
    window.FTApp = window.FTApp || {};
    window.FTApp.pz = pz;

    $("#zoom-in")?.addEventListener("click", ()=>pz.zoomIn());
    $("#zoom-out")?.addEventListener("click", ()=>pz.zoomOut());
    $("#reset-view")?.addEventListener("click", ()=>pz.reset());

    window.FTApp.redraw = function(){
      const people = window.FTAppState.getPeople();
      const branches = window.FTAppState.getBranches();
      window.FTAppUI.legend.rebuild(people);

      window.FT.renderTree(group, people, branches, {
        canQuickEdit: (p)=> window.FTAppPerm.canEdit(window.FTAppState.getSession(), p),

        onSelect: (p)=> {
  const canQuick = window.FTAppPerm.canEdit(window.FTAppState.getSession(), p);
  window.FTAppUI.panel.open(p, people, canQuick);
},

        onQuickAdd: (p)=> window.FTAppModal.person.openAddChild(p),
        onQuickDelete: (p)=> window.FTAppModal.person.askDelete(p),

        onInfo: (p, anchor)=> window.FTAppUI.panel.bubble(p, anchor) // guest info
      });
      // If tree grows beyond viewport, automatically zoom out to keep it visible (mobile-first)
      setTimeout(()=>pz.autoFitBottom({onlyZoomOut:true}),0);
      if(!didInitialCenter){
        setTimeout(()=>pz.autoFitBottom({onlyZoomOut:true}),0);
        didInitialCenter = true;
      }
};

    // առաջին render
    window.FTApp.redraw();

    // session կամ settings փոխվելուց refresh
    window.addEventListener("ft:session", ()=>window.FTApp.redraw());
  }

  window.FTApp = window.FTApp || {};
  window.FTApp.boot = boot;
})();