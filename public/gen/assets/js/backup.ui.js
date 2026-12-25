/* assets/js/backup.ui.js */
import { storage } from "./core/storage.local.js";

export function bindBackupUI() {
  const btnExport = document.getElementById("btnExport");
  const fileImport = document.getElementById("fileImport");
  const btnImport = document.getElementById("btnImport"); // optional

  if (btnExport) {
    btnExport.addEventListener("click", () => {
      storage.exportBackup();
    });
  }

  const runImport = async () => {
    const file = fileImport?.files?.[0];
    if (!file) return alert("Ընտրիր backup .json ֆայլը");
    try {
      const r = await storage.importBackupFromFile(file, { keepSession: false });
      alert(`Import OK: մարդիկ=${r.counts.people}, ազգեր=${r.counts.branches}, users=${r.counts.users}`);
      location.reload();
    } catch (e) {
      alert(`Import error: ${e.message || e}`);
    } finally {
      if (fileImport) fileImport.value = "";
    }
  };

  if (fileImport && !btnImport) {
    // import անմիջապես file ընտրելուց
    fileImport.addEventListener("change", runImport);
  }

  if (btnImport) {
    btnImport.addEventListener("click", runImport);
  }
}