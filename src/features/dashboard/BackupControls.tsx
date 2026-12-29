import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { parseBackup } from "../../shared/persistence/backup";
import { persistenceService } from "../../shared/persistence/persistence.service";

export function BackupControls() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const download = async () => {
    setError("");
    try {
      const backup = await persistenceService.exportBackup();
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `d20-at-hand-${backup.createdAt.slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      console.error(e);
      setError("Impossibile creare la copia.");
    }
  };

  const restore = async (file: File) => {
    setError("");
    try {
      const backup = parseBackup(await file.text());
      const question = `Ripristinare la copia (${backup.roster.length} personaggi, ${backup.customMonsters.length} mostri tuoi)? I dati attuali verranno sostituiti.`;
      if (!window.confirm(question)) return;
      await persistenceService.importBackup(backup);
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ripristino non riuscito.");
    }
  };

  return (
    <div className="backupControls">
      <button className="syncButton" onClick={download}>
        <Download size={16} /> Scarica una copia
      </button>
      <button className="syncButton" onClick={() => fileInput.current?.click()}>
        <Upload size={16} /> Ripristina una copia
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // permette di riscegliere lo stesso file
          if (file) restore(file);
        }}
      />
      {error && <p className="builderError" role="alert">{error}</p>}
    </div>
  );
}
