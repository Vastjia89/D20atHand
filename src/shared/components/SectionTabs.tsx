import { NavLink } from "react-router-dom";

/** Le pagine di una stessa sezione, in cima a ognuna di esse. */
export function SectionTabs({ label, pages }: { label: string; pages: { to: string; label: string }[] }) {
  return (
    <nav className="campaignTabs" aria-label={label}>
      {pages.map((p) => <NavLink key={p.to} to={p.to}>{p.label}</NavLink>)}
    </nav>
  );
}
