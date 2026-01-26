type Props = {
  data: unknown;
  maxDepth?: number;
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function formatPrimitive(v: unknown): string {
  if (v === null) return "null";
  if (typeof v === "string") return `"${v}"`;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return String(v);
}

export default function JsonViewer({ data, maxDepth = 4 }: Props) {
  return (
    <pre
      style={{
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
        padding: 12,
        borderRadius: 12,
        background: "#0b0b0b",
        color: "#eaeaea",
        fontSize: 12,
        lineHeight: 1.4,
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      {renderValue(data, 0, maxDepth)}
    </pre>
  );
}

function renderValue(value: unknown, depth: number, maxDepth: number): string {
  if (depth > maxDepth) return "…";

  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return formatPrimitive(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const inner = value
      .slice(0, 50)
      .map((v) => `${"  ".repeat(depth + 1)}- ${renderValue(v, depth + 1, maxDepth)}`)
      .join("\n");
    const more = value.length > 50 ? `\n${"  ".repeat(depth + 1)}… (+${value.length - 50} more)` : "";
    return `[\n${inner}${more}\n${"  ".repeat(depth)}]`;
  }

  if (isPlainObject(value)) {
    const keys = Object.keys(value);
    if (keys.length === 0) return "{}";

    const shownKeys = keys.slice(0, 80);
    const inner = shownKeys
      .map((k) => {
        const v = value[k];
        return `${"  ".repeat(depth + 1)}${k}: ${renderValue(v, depth + 1, maxDepth)}`;
      })
      .join("\n");

    const more = keys.length > 80 ? `\n${"  ".repeat(depth + 1)}… (+${keys.length - 80} more keys)` : "";
    return `{\n${inner}${more}\n${"  ".repeat(depth)}}`;
  }

  return formatPrimitive(value);
}
