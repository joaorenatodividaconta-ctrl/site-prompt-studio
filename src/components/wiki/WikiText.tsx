import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

function inline(text: string, key: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) {
      parts.push(
        <Link key={`${key}-${i++}`} to="/artigo/$slug" params={{ slug: m[1] }} className="wiki-link">
          {m[2] ?? m[1]}
        </Link>,
      );
    } else if (m[3]) {
      parts.push(<strong key={`${key}-${i++}`} className="text-foreground">{m[3]}</strong>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

export function WikiText({ body }: { body: string }) {
  const blocks: ReactNode[] = [];
  const lines = body.split("\n");
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const k = `l${blocks.length}`;
    const items = list.items.map((it, j) => <li key={j}>{inline(it, `${k}-${j}`)}</li>);
    blocks.push(
      list.ordered ? (
        <ol key={k} className="ml-6 list-decimal space-y-1">{items}</ol>
      ) : (
        <ul key={k} className="ml-6 list-disc space-y-1 marker:text-primary">{items}</ul>
      ),
    );
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    const ul = /^[-*]\s+(.*)$/.exec(line);
    const ol = /^\d+\.\s+(.*)$/.exec(line);
    if (ul && ul[1] !== undefined) {
      if (!list || list.ordered) { flush(); list = { ordered: false, items: [] }; }
      list.items.push(ul[1]);
    } else if (ol && ol[1] !== undefined) {
      if (!list || !list.ordered) { flush(); list = { ordered: true, items: [] }; }
      list.items.push(ol[1]);
    } else {
      flush();
      if (line) blocks.push(<p key={`p${blocks.length}`}>{inline(line, `p${blocks.length}`)}</p>);
    }
  }
  flush();
  return <div className="space-y-3 leading-relaxed text-foreground/90">{blocks}</div>;
}
