import { Thumb } from "../../shared/components/Thumb";
import type { Person } from "./bonds";

/** Il ritratto, o l'iniziale se non ce n'è uno. */
export function PersonFace({ person }: { person: Person }) {
  return <span className="personFace" aria-hidden="true">{person.name.trim().charAt(0).toUpperCase()}<Thumb imageKey={person.imageKey} size={48} /></span>;
}
