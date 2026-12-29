import type { LucideIcon } from "lucide-react";
import type { SrdBlock } from "../srd/types";
import { SrdText } from "./SrdText";

interface SrdSectionProps {
  title: string;
  Icon: LucideIcon;
  blocks?: SrdBlock[];
}

export function SrdSection({ title, Icon, blocks }: SrdSectionProps) {
  if (!blocks?.length) return null;
  return (
    <article className="detailDescription">
      <div className="articleHeader">
        <Icon size={20} />
        <h3>{title}</h3>
      </div>
      <div className="articleContent">
        <SrdText blocks={blocks} />
      </div>
    </article>
  );
}
