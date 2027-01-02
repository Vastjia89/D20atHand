import { Link } from "react-router-dom";

/** Spiegazione per chi non ha mai giocato. Le regole citate sono quelle dello SRD 5.1. */
export default function HowToPlayPage() {
  return (
    <section className="rosterPage textPage">
      <h2 className="pageTitle">Come si gioca</h2>
      <p>Un gioco di ruolo è una storia inventata insieme, parlando. Non c'è un copione: i giocatori dicono che cosa fanno i loro personaggi, e i dadi decidono come va a finire quando l'esito è incerto.</p>

      <h3>Chi c'è al tavolo</h3>
      <dl>
        <dt>Il Dungeon Master (DM)</dt>
        <dd>Descrive il mondo, interpreta chi lo abita, prepara le sfide e applica le regole. Non gioca contro gli altri.</dd>
        <dt>I giocatori</dt>
        <dd>Ognuno guida un solo personaggio giocante (PG), con una scheda che dice che cosa sa fare.</dd>
        <dt>I personaggi non giocanti (PNG)</dt>
        <dd>Tutti gli altri: mercanti, sovrani, alleati, nemici. Li muove il DM.</dd>
      </dl>

      <h3>Come procede il gioco</h3>
      <ol>
        <li><strong>Il DM descrive la scena.</strong> «La porta è chiusa. Dall'altra parte qualcuno parla sottovoce.»</li>
        <li><strong>I giocatori dicono che cosa fanno.</strong> «Mi avvicino e provo ad ascoltare.»</li>
        <li><strong>Il DM racconta che cosa succede.</strong> Se l'esito è incerto, prima chiede un tiro di dado. Poi si ricomincia.</li>
      </ol>

      <h3>Il tiro di dado</h3>
      <p>Si tira un dado a 20 facce e si aggiunge il modificatore scritto sulla scheda. Se il totale è uguale o superiore alla Classe Difficoltà (CD) scelta dal DM, la prova riesce.</p>

      <h3>Chi decide cosa</h3>
      <table>
        <thead><tr><th scope="col">Che cosa</th><th scope="col">Chi decide</th></tr></thead>
        <tbody>
          <tr><td>Pensieri, emozioni e scelte di un PG</td><td>Il suo giocatore</td></tr>
          <tr><td>Il mondo, i PNG e i mostri</td><td>Il DM</td></tr>
          <tr><td>Quando serve un tiro e quanto è difficile</td><td>Il DM</td></tr>
          <tr><td>Come finisce un'azione</td><td>Il DM, con l'aiuto dei dadi</td></tr>
        </tbody>
      </table>

      <h3>Per cominciare bene</h3>
      <ul>
        <li>Puoi provare a fare qualsiasi cosa, ma di' «ci provo», non «ci riesco».</li>
        <li>Usa solo quello che sa il tuo personaggio, non quello che sai tu.</li>
        <li>Non serve recitare: «il mio personaggio prova a convincere la guardia» va benissimo.</li>
        <li>Non si vince contro qualcuno. Anche un piano andato male è una bella storia.</li>
      </ul>
      <p className="formActions"><Link className="btn" to="/roster/crea">Crea un personaggio</Link></p>
    </section>
  );
}
