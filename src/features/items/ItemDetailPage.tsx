import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ItemDetailContent } from "./components/ItemDetailContent";
import { ITEM_TAB_LABELS, isItemsTab } from "./itemTabs";

export default function ItemDetailPage() {
  const { tab, index } = useParams();

  if (!index || !isItemsTab(tab)) {
    return <div className="errorState">Identificativo non valido.</div>;
  }

  return (
    <section className="detailSection">
      <div className="backNav">
        <Link to={`/items?tab=${tab}`} className="backLink">
          <ArrowLeft size={16} /> Torna a {ITEM_TAB_LABELS[tab]}
        </Link>
      </div>

      <ItemDetailContent tab={tab} index={index} />
    </section>
  );
}
