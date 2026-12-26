document.addEventListener("DOMContentLoaded", async () => {
  if (await window.FTGenSync.ready) window.FTApp.boot();
});
