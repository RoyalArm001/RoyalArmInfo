// assets/js/ui/modal.behavior.js
// Close modals by clicking outside (backdrop) + ESC.
// Safe: only toggles .hidden on elements with class .modal.
(function(){
  function closeModal(modal){
    if(!modal) return;
    modal.classList.add('hidden');
  }

  function init(){
    const modals = Array.from(document.querySelectorAll('.modal'));
    // Backdrop click (works even if modal has inner overlay wrappers)
    for(const m of modals){
      const isInsideCard = (target)=> !!target.closest?.('.modal-card, .modalCard, .dialog, .panel, .set-box');

      m.addEventListener('click', (e)=>{
        if(!isInsideCard(e.target)) closeModal(m);
      });
      m.addEventListener('touchstart', (e)=>{
        if(!isInsideCard(e.target)) closeModal(m);
      }, {passive:true});
    }

    // ESC closes top-most visible modal
    document.addEventListener('keydown', (e)=>{
      if(e.key !== 'Escape') return;
      const open = modals.filter(x => !x.classList.contains('hidden'));
      const top = open[open.length - 1];
      if(top) closeModal(top);
    });

    // Also ensure common cancel buttons close their modal
    const pairs = [
      ['login-cancel','login'],
      ['m-cancel','editModal'],
    ];
    for(const [btnId, modalId] of pairs){
      const b = document.getElementById(btnId);
      const m = document.getElementById(modalId);
      if(b && m){
        b.addEventListener('click', ()=>closeModal(m));
      }
    }
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  }else{
    init();
  }
})();
