import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { MonsterDetailContent } from "./components/MonsterDetailContent";

export default function MonsterDetailPage() {
  const { index } = useParams();

  if (!index) return <div className="errorState">Identificativo non valido.</div>;

  return (
    <section className="detailSection">
      <div className="backNav">
        <Link to="/monsters" className="backLink">
          <ArrowLeft size={16} /> Torna ai mostri
        </Link>
      </div>

      <MonsterDetailContent index={index} />
    </section>
  );
}
