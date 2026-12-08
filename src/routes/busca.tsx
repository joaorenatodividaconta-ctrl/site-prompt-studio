import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { articlesQuery, CATEGORIES } from "@/lib/wiki";
import { ArticleCard } from "@/components/wiki/ArticleCard";
import { pageHead } from "@/lib/seo";

type S = { q?: string; cat?: string };
export const Route = createFileRoute("/busca")({
  validateSearch: (s: Record<string, unknown>): S => {
    const out: S = {};
    if (typeof s["q"] === "string" && s["q"]) out.q = s["q"];
    if (typeof s["cat"] === "string" && s["cat"]) out.cat = s["cat"];
    return out;
  },
  head: () => pageHead("Busca", "Busque artigos de Blox Fruits por nome e categoria."),
  loader: ({ context }) => context.queryClient.ensureQueryData(articlesQuery()),
  component: SearchPage,
});

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function SearchPage() {
  const { q = "", cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(articlesQuery());
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  const catName = CATEGORIES.find((c) => c.slug === cat)?.name;
  const results = data.filter((a) => (!catName || a.category === catName) &&
    (!q || norm(`${a.title} ${a.summary} ${a.content}`).includes(norm(q))));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl text-primary">Buscar na wiki</h1>
      <form className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); void navigate({ to: ".", search: (p) => { const n = { ...p }; if (text) n.q = text; else delete n.q; return n; } }); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Termo de busca" placeholder="Digite o que procura..."
          className="min-w-0 flex-1 rounded-md border border-input bg-card px-4 py-3 text-lg text-foreground outline-hidden focus:border-primary" />
        <button className="rounded-md bg-primary px-5 font-display font-semibold text-primary-foreground">Buscar</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="." search={(p) => { const n = { ...p }; delete n.cat; return n; }} className={`rounded-full border px-3 py-1 text-sm ${!cat ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>Todas</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} to="." search={(p) => ({ ...p, cat: c.slug })} className={`rounded-full border px-3 py-1 text-sm ${cat === c.slug ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>{c.name}</Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{results.length} resultado(s)</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{results.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
    </div>
  );
}
