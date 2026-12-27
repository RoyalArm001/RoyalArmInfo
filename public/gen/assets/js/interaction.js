(function(){
  window.FT = window.FT || {};

  window.FT.attachPanZoom = function(container, viewport){
    const key = "FT_PZ_STATE_V1";
    const toggle = document.getElementById("tree-view-toggle");
    let scale = 1, tx = 0, ty = 0, fit = 1;
    let mode = "read", dragging = false, last = {x:0,y:0};
    const isOverview = () => scale < .72;
    function apply(){
      viewport.setAttribute("transform", `translate(${tx},${ty}) scale(${scale})`);
      viewport.classList.toggle("tree-overview", isOverview());
      if (toggle) {
        toggle.hidden = fit >= .92 && mode !== "manual";
        const action = mode === "fit" ? "treeReadable" : "backToFullTree";
        toggle.querySelector("span").textContent = window.FTI18N.t(action);
        toggle.querySelector("output").textContent = Math.max(1,Math.round(scale*100)) + "%";
        toggle.classList.toggle("is-fit",mode === "fit");
      }
      try { sessionStorage.setItem(key, JSON.stringify({scale,tx,ty,mode})); } catch {}
    }

    function focus(pt){
      if(!pt) return;
      mode = "manual";
      scale = Math.max(1,scale);
      tx = container.clientWidth*.42 - pt.x*scale;
      ty = container.clientHeight*.5 - pt.y*scale;
      apply();
    }

    function layout(nextMode = mode) {
      // Measure the same full-size geometry when switching back from the overview.
      viewport.classList.remove("tree-overview");
      const bb = viewport.getBBox();
      const w = container.clientWidth, h = container.clientHeight;
      if (!bb.width || !bb.height || !w || !h) return;
      mode = nextMode;
      const header = document.getElementById("title-banner")?.getBoundingClientRect();
      const legend = document.getElementById("legend")?.getBoundingClientRect();
      const left = Math.max(24, (legend?.right || 0) + 20, (header?.right || 0) + 16);
      const right = 90, top = 32, bottom = 90;
      const available = Math.max(1, w-left-right);
      const sideFit = Math.min(available/bb.width, (h-top-bottom)/bb.height);
      // Wide trees have more room above the legend than beside it.
      const rowTop = Math.max(86, (header?.bottom || 0)+18);
      const rowBottom = Math.min(h-bottom, legend?.height ? legend.top-16 : h-bottom);
      const rowFit = Math.min((w-56)/bb.width, (rowBottom-rowTop)/bb.height);
      const above = rowFit > sideFit;
      fit = Math.max(.001, Math.min(1.12,Math.max(sideFit,rowFit)));
      const centerX = above ? w/2 : left+available/2;
      const centerY = above ? (rowTop+rowBottom)/2 : (h+top-bottom)/2;
      if (mode === "read") {
        scale = Math.max(.92,Math.min(1.08,fit));
        const root = window.FT_TREE_SHIFT;
        if (bb.height * scale > h - top - bottom) {
          const rows = Math.max(1, Math.floor((h - bottom) / (root.rowHeight * .92)));
          scale = Math.min(1.16, (h - bottom) / (rows * root.rowHeight));
          scale = Math.max(.92, scale);
        }
        const wide = bb.width*scale > (above ? w-56 : available);
        const x = wide ? root.x : bb.x+bb.width/2;
        tx = (wide || above ? w/2 : Math.max(w/2, left+bb.width*scale/2)) - x*scale;
        if (bb.height*scale > h-top-bottom) {
          ty = h-bottom - (bb.y+bb.height)*scale;
        } else {
          ty = (fit >= .92 ? centerY : (h+top-bottom)/2) - (bb.y+bb.height/2)*scale;
        }
      } else if (mode === "fit") {
        scale = fit;
        tx = centerX - (bb.x+bb.width/2)*scale;
        ty = centerY - (bb.y+bb.height/2)*scale;
      }
      apply();
    }

    function reset(){ layout("read"); }
    function autoFitBottom(){ layout("fit"); }
    toggle?.addEventListener("click",()=>layout(mode === "fit" ? "read" : "fit"));
    window.addEventListener("resize",()=>layout());
    function zoomAt(factor, cx, cy){
      mode = "manual";
      const old = scale;
      scale = Math.max(Math.min(fit,.2), Math.min(2.8, scale*factor));
      const k = scale/old;
      tx = cx - (cx - tx) * k;
      ty = cy - (cy - ty) * k;
      apply();
    }

    container.addEventListener("wheel",(e)=>{
      e.preventDefault();
      const rect=container.getBoundingClientRect();
      zoomAt(e.deltaY<0?1.12:0.90, e.clientX-rect.left, e.clientY-rect.top);
    },{passive:false});

    let moved = false;
    container.addEventListener("mousedown",(e)=>{
      if(e.button !== 0) return;
      moved=false;
      dragging=true;
      last={x:e.clientX,y:e.clientY};
    });
    container.addEventListener("click",e=>{
      if(moved && e.detail) e.stopPropagation();
      moved=false;
    },true);
    window.addEventListener("mouseup",()=>dragging=false);
    window.addEventListener("mousemove",(e)=>{
      if(!dragging) return;
      if(!moved && Math.hypot(e.clientX-last.x,e.clientY-last.y)<4) return;
      moved=true;
      mode = 'manual';
      tx += (e.clientX-last.x);
      ty += (e.clientY-last.y);
      last={x:e.clientX,y:e.clientY};
      apply();
    });

    /*__TOUCH_PANZOOM__*/
    // Touch: 1 finger pan, 2 finger pinch zoom
    let tLast = null;
    let pLast = null;
    function tDist(a,b){
      const dx=a.clientX-b.clientX, dy=a.clientY-b.clientY;
      return Math.sqrt(dx*dx+dy*dy);
    }
    function tMid(a,b){
      return { x:(a.clientX+b.clientX)/2, y:(a.clientY+b.clientY)/2 };
    }
    container.addEventListener("touchstart",(e)=>{
      if(e.touches.length===1){
        tLast = { x:e.touches[0].clientX, y:e.touches[0].clientY };
        pLast = null;
      } else if(e.touches.length===2){
        const a=e.touches[0], b=e.touches[1];
        pLast = { dist:tDist(a,b), mid:tMid(a,b) };
        tLast = null;
      }
    }, {passive:true});

    container.addEventListener("touchmove",(e)=>{
      if(e.touches.length===1 && tLast){
        e.preventDefault();
        const t=e.touches[0];
        mode = 'manual';
        tx += (t.clientX - tLast.x);
        ty += (t.clientY - tLast.y);
        tLast = { x:t.clientX, y:t.clientY };
        apply();
      }
      if(e.touches.length===2 && pLast){
        e.preventDefault();
        const a=e.touches[0], b=e.touches[1];
        const distNow = tDist(a,b);
        if(distNow>0){
          const factor = distNow / pLast.dist;
          const rect=container.getBoundingClientRect();
          const m = tMid(a,b);
          zoomAt(factor, m.x-rect.left, m.y-rect.top);
          pLast = { dist:distNow, mid:m };
        }
      }
    }, {passive:false});

    container.addEventListener("touchend",()=>{ tLast=null; pLast=null; }, {passive:true});

    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved?.mode === "manual" && [saved.scale,saved.tx,saved.ty].every(Number.isFinite) && saved.scale>0) {
        ({scale,tx,ty,mode}=saved);
      }
    } catch {}
    return { reset, centerToContent:reset, autoFitBottom, layout, focus, isOverview, zoomIn(){zoomAt(1.15, container.clientWidth/2, container.clientHeight/2);}, zoomOut(){zoomAt(0.87, container.clientWidth/2, container.clientHeight/2);} };
  };
})();
