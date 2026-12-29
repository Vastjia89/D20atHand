import type { SrdBlock } from "../srd/types";

/** Interpreta solo <b> e <i>; tutto il resto resta testo semplice. */
function inline(text: string) {
  return text.split(/(<b>.*?<\/b>|<i>.*?<\/i>)/g).map((part, i) => {
    const match = /^<([bi])>(.*)<\/\1>$/.exec(part);
    if (!match) return part;
    return match[1] === "b" ? <strong key={i}>{match[2]}</strong> : <em key={i}>{match[2]}</em>;
  });
}

export function SrdText({ blocks }: { blocks: SrdBlock[] }) {
  return (
    <div className="srdText">
      {blocks.map((block, i) => {
        if (typeof block === "string") return <p key={i}>{inline(block)}</p>;
        if ("heading" in block) return <h4 key={i}>{block.heading}</h4>;
        if ("list" in block) {
          return <ul key={i}>{block.list.map((item, j) => <li key={j}>{inline(item)}</li>)}</ul>;
        }
        return (
          <div key={i} className="srdTable">
            <table>
              <thead><tr>{block.head.map((cell, j) => <th key={j}>{cell}</th>)}</tr></thead>
              <tbody>
                {block.rows.map((row, j) => (
                  <tr key={j}>{row.map((cell, k) => <td key={k}>{inline(cell)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
