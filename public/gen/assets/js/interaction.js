(function(){
  window.FT = window.FT || {};

  window.FT.attachPanZoom = function(container, viewport){
    let scale=1, tx=0, ty=0;
    let hadSaved = false;
    // Persist pan/zoom so adding/editing people does not jump back to center
    const key = "FT_PZ_STATE_V1";
    try{
      const raw = sessionStorage.getItem(key);
      if(raw){
        hadSaved = true;
        const st = JSON.parse(raw);
        if(st && isFinite(st.scale) && isFinite(st.tx) && isFinite(st.ty)){
          scale = st.scale; tx = st.tx; ty = st.ty;
        }
      }
    }catch(e){}
    let dragging=false, last={x:0,y:0};

    function apply(){
      viewport.setAttribute("transform", `translate(${tx},${ty}) scale(${scale})`);
      try{ sessionStorage.setItem(key, JSON.stringify({scale,tx,ty})); }catch(e){}
    }

    function centerToContent(){
      try{
        const bb = viewport.getBBox();
        if(!bb || !isFinite(bb.width) || bb.width<=0) return;
        const cw=container.clientWidth, ch=container.clientHeight;
        tx = (cw/2) - (bb.x + bb.width/2) * scale;
        ty = (ch/2) - (bb.y + bb.height/2) * scale;
        apply();
      }catch(e){}
    }

    function autoFitBottom(opts){
      opts = opts || {};
      const padX = Number.isFinite(opts.padX) ? opts.padX : 16;
      const padTop = Number.isFinite(opts.padTop) ? opts.padTop : 24;
      const padBottom = Number.isFinite(opts.padBottom) ? opts.padBottom : 110;
      const onlyZoomOut = (opts.onlyZoomOut !== false);

      try{
        const bb = viewport.getBBox();
        if(!bb || !isFinite(bb.width) || !isFinite(bb.height) || bb.width<=0 || bb.height<=0) return;

        const cw = container.clientWidth;
        const ch = container.clientHeight;
        const availW = Math.max(50, cw - (padX*2));
        const availH = Math.max(50, ch - padTop - padBottom);

        let fitScale = Math.min(availW / bb.width, availH / bb.height);
        if(!isFinite(fitScale) || fitScale<=0) return;

        fitScale = Math.max(0.18, Math.min(2.8, fitScale));

        let targetScale = (hadSaved ? scale : Math.min(scale, 1));
        if(fitScale < targetScale) targetScale = fitScale;

        if(onlyZoomOut && targetScale > scale) targetScale = scale;

        const sh = (window.FT_TREE_SHIFT && isFinite(window.FT_TREE_SHIFT.x) && isFinite(window.FT_TREE_SHIFT.y))
          ? window.FT_TREE_SHIFT
          : { x: (bb.x + bb.width/2), y: (bb.y + bb.height) };

        scale = targetScale;

        const anchorX = cw/2;
        const anchorY = ch - padBottom;

        tx = anchorX - (sh.x * scale);
        ty = anchorY - (sh.y * scale);

        apply();
      }catch(e){}
    }


    function reset(){
      scale=1;
      centerToContent();
    }

    function zoomAt(factor, cx, cy){
      const old=scale;
      scale=Math.max(0.2, Math.min(2.8, scale*factor));
      const k=scale/old;
      tx = cx - (cx - tx) * k;
      ty = cy - (cy - ty) * k;
      apply();
    }

    container.addEventListener("wheel",(e)=>{
      e.preventDefault();
      const rect=container.getBoundingClientRect();
      zoomAt(e.deltaY<0?1.12:0.90, e.clientX-rect.left, e.clientY-rect.top);
    },{passive:false});

    container.addEventListener("mousedown",(e)=>{
      dragging=true;
      last={x:e.clientX,y:e.clientY};
    });
    window.addEventListener("mouseup",()=>dragging=false);
    window.addEventListener("mousemove",(e)=>{
      if(!dragging) return;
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

    apply();
    return { reset, centerToContent, autoFitBottom, zoomIn(){zoomAt(1.15, container.clientWidth/2, container.clientHeight/2);}, zoomOut(){zoomAt(0.87, container.clientWidth/2, container.clientHeight/2);} };
  };
})();