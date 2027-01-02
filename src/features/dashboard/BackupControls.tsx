import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { parseBackup } from "../../shared/persistence/backup";
import { downloadBackup } from "../../shared/persistence/downloadBackup";
import { persistenceService } from "../../shared/persistence/persistence.service";

const LAST_COPY_KEY = "d20-at-hand:last-copy";

export function BackupControls() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const { npcMerge } = useApp().state.campaign;
  const [lastCopy, setLastCopy] = useState(() => localStorage.getItem(LAST_COPY_KEY));

  const download = async () => {
    setError("");
    try {
      const backup = await persistenceService.exportBackup();
      downloadBackup(backup);
      localStorage.setItem(LAST_COPY_KEY, backup.createdAt);
      setLastCopy(backup.createdAt);
    } catch (e) {
      console.error(e);
      setError("Impossibile creare la copia.");
    }
  };

  const downloadNpcCopy = async () => {
    setError("");
    try {
      const copy = await persistenceService.getNpcCopy();
      if (!copy) throw new Error("Copia non trovata.");
      downloadBackup(copy, "prima-dei-png-");
    } catch (e) {
      console.error(e);
      setError("La copia di prima dell'unione non si trova su questo dispositivo.");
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
      {typeof npcMerge === "object" && (
        <button className="syncButton" onClick={downloadNpcCopy}><Download size={16} /> Copia di prima dell'unione dei PNG</button>
      )}
      <small role="status">{lastCopy ? `Ultima copia: ${new Date(lastCopy).toLocaleDateString("it-IT")}` : "Nessuna copia scaricata da qui"}</small>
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
