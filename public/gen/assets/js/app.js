(function(){
  const onReady=(fn)=> (document.readyState!=="loading") ? fn() : document.addEventListener("DOMContentLoaded", fn, {once:true});
  onReady(()=> window.FTApp?.boot?.());
  document.addEventListener("keydown",(e)=>{
  if(e.key==="Escape"){
    openModal("editModal", false);
    openModal("usersModal", false);
    openModal("login", false);
  }
});

})();

