/* assets/js/mobile.center.js
   Adds a small floating SVG "Center" button on mobile.
   Tap -> center the tree (uses FTApp.pz.centerToContent or reset-view).
*/

(function(){
  function isMobile(){
    return document.documentElement.classList.contains('is-mobile');
  }

  function center(){
    try{
      if(window.FTApp && window.FTApp.pz && typeof window.FTApp.pz.centerToContent === 'function'){
        window.FTApp.pz.centerToContent();
        return;
      }
      if(window.FTApp && window.FTApp.pz && typeof window.FTApp.pz.reset === 'function'){
        window.FTApp.pz.reset();
        return;
      }
    }catch(e){}

    // fallback: trigger existing reset button
    var btn = document.getElementById('reset-view');
    if(btn) btn.click();
  }

  function addFab(){
    if(!isMobile()) return;
    if(document.querySelector('.tree-fab')) return;

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tree-fab';
    b.setAttribute('aria-label','Center tree');
    b.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="rgba(255,255,255,.92)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8Z" stroke="rgba(34,211,238,.95)" stroke-width="2"/>' +
      '</svg>';
    b.addEventListener('click', function(ev){
      ev.preventDefault();
      ev.stopPropagation();
      center();
    });

    document.body.appendChild(b);
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', addFab);
  }else{
    addFab();
  }
})();
