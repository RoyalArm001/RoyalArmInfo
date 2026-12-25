/* assets/js/mobile.treeonly.js
   Adds <html class="is-mobile"> when on phone-sized screens or touch devices.
   Also blocks opening login/settings buttons on mobile (tree-only mode).
*/

(function(){
  function isMobile(){
    try{
      return (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) ||
             (navigator.maxTouchPoints && navigator.maxTouchPoints > 0 && window.innerWidth <= 900);
    }catch(e){
      return window.innerWidth <= 900;
    }
  }

  function apply(){
    if(!isMobile()) return;
    document.documentElement.classList.add('is-mobile');

    // Safety: prevent opening login/settings on mobile
    ['btn-login','btn-users','btn-logout'].forEach(function(id){
      var el = document.getElementById(id);
      if(!el) return;
      el.style.display = 'none';
      el.addEventListener('click', function(ev){
        ev.preventDefault();
        ev.stopPropagation();
      }, true);
    });
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', apply);
  }else{
    apply();
  }
})();
