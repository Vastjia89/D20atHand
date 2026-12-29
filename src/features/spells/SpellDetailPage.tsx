import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SpellDetailContent } from "./components/SpellDetailContent";

export default function SpellDetailPage() {
  const { index } = useParams();

  if (!index) return <div className="errorState">Identificativo non valido.</div>;

  return (
    <section className="detailSection">
      <div className="backNav">
        <Link to="/spells" className="backLink">
          <ArrowLeft size={16} /> Torna agli incantesimi
        </Link>
      </div>

      <SpellDetailContent index={index} />
    </section>
  );
}


