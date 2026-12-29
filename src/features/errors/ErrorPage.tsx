import { Link } from "react-router-dom";

/** Mostrata quando una pagina va in errore: evita lo schermo bianco. */
export function ErrorPage() {
  return (
    <main className="messagePage">
      <h1>Qualcosa è andato storto</h1>
      <p>I dati salvati nel browser non sono stati toccati. Prova a ricaricare la pagina.</p>
      <div className="messageActions">
        <button className="btn" onClick={() => window.location.reload()}>Ricarica</button>
        <Link className="btn" to="/" reloadDocument>Torna alla home</Link>
      </div>
    </main>
  );
}

export function NotFoundPage() {
  return (
    <section className="messagePage">
      <h1>Pagina non trovata</h1>
      <p>Questo indirizzo non esiste.</p>
      <Link className="btn" to="/">Torna alla home</Link>
    </section>
  );
}
