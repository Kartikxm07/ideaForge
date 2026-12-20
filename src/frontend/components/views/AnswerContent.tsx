import { Fragment, type ReactNode } from "react";

// Model text stays escaped; no HTML or scripts from a response are executed.
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map(cell => cell.trim());

export function AnswerContent({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.includes("|") && /^\|?\s*:?-{3,}/.test(lines[i + 1]?.trim() || "")) {
      const header = cells(line); i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|")) { rows.push(cells(lines[i])); i++; }
      i--;
      blocks.push(<div className="answer-table-wrap" key={i}><table><thead><tr>{header.map((cell, j) => <th key={j}>{inline(cell)}</th>)}</tr></thead><tbody>{rows.map((row, j) => <tr key={j}>{row.map((cell, k) => <td key={k}>{inline(cell)}</td>)}</tr>)}</tbody></table></div>);
    } else if (/^#{1,6}\s/.test(line)) {
      blocks.push(<h3 key={i}>{inline(line.replace(/^#{1,6}\s+/, ""))}</h3>);
    } else if (/^[-*]\s|^\d+[.)]\s/.test(line)) {
      const ordered = /^\d/.test(line); const items: string[] = [];
      while (i < lines.length && /^\s*(?:[-*]\s|\d+[.)]\s)/.test(lines[i])) { items.push(lines[i].replace(/^\s*(?:[-*]\s|\d+[.)]\s)/, "")); i++; }
      i--;
      blocks.push(ordered ? <ol key={i}>{items.map((item, j) => <li key={j}>{inline(item)}</li>)}</ol> : <ul key={i}>{items.map((item, j) => <li key={j}>{inline(item)}</li>)}</ul>);
    } else if (/^[-*_]{3,}$/.test(line)) { blocks.push(<hr key={i} />); }
    else { blocks.push(<p key={i}>{inline(line)}</p>); }
  }
  return <div className="answer-content">{blocks}</div>;
}
