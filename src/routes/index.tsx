import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { articlesQuery, CATEGORIES, categorySlug } from "@/lib/wiki";
import { articleImage } from "@/lib/images";
import { ArticleCard } from "@/components/wiki/ArticleCard";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => pageHead("Início", "A enciclopédia feita por fãs de Blox Fruits: frutas, chefes, ilhas, espadas e facções."),
  loader: ({ context }) => context.queryClient.ensureQueryData(articlesQuery()),
  component: Index,
});

function Index() {
  const { data: articles } = useSuspenseQuery(articlesQuery());
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const featured = articles.find((a) => a.featured) ?? articles[0];
  const recent = articles.slice(0, 6);
  return (
    <div>
      <section className="relative overflow-hidden">
        <img src={hero} alt="Galeão pirata navegando rumo a um castelo no mar" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 bg-hero-fade" />
        <div className="relative mx-auto max-w-4xl px-4 py-24 text-center sm:py-32">
          <p className="font-display text-sm uppercase tracking-[0.3em] text-primary">A enciclopédia dos mares</p>
          <h1 className="mt-3 font-display text-4xl font-bold text-foreground sm:text-6xl">Wiki Fruits</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-foreground/85">Tudo sobre Blox Fruits, escrito por quem navega pelos três mares.</p>
          <form className="relative mx-auto mt-8 max-w-xl" onSubmit={(e) => { e.preventDefault(); void navigate({ to: "/busca", search: q ? { q } : {} }); }}>
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar artigos" placeholder="Buscar frutas, chefes, ilhas..."
              className="w-full rounded-lg border-2 border-primary/60 bg-card/95 py-4 pl-12 pr-28 text-lg text-foreground shadow-ornate outline-hidden focus:border-primary" />
            <button className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-primary px-4 py-2 font-display font-semibold text-primary-foreground">Buscar</button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 pt-10">
        {featured && (
          <section>
            <h2 className="mb-4 font-display text-2xl text-primary">⚔ Artigo do dia</h2>
            <Link to="/artigo/$slug" params={{ slug: featured.slug }} className="grid overflow-hidden rounded-lg border border-border bg-card shadow-ornate md:grid-cols-2">
              {articleImage(featured) && <img src={articleImage(featured) ?? ""} alt={featured.title} className="h-64 w-full object-cover md:h-full" />}
              <div className="p-6 sm:p-8">
                <p className="font-display text-xs uppercase tracking-widest text-primary">{featured.category}</p>
                <h3 className="mt-2 font-display text-3xl text-foreground">{featured.title}</h3>
                <p className="mt-3 text-foreground/85">{featured.summary}</p>
                <span className="mt-6 inline-block font-display text-primary">Ler artigo →</span>
              </div>
            </Link>
          </section>
        )}

        <section>
          <h2 className="mb-4 font-display text-2xl text-primary">Categorias</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORIES.map((c) => (
              <Link key={c.slug} to="/categoria/$cat" params={{ cat: c.slug }} className="rounded-lg border border-border bg-card p-4 text-center transition-colors hover:border-primary">
                <p className="font-display text-lg text-foreground">{c.name}</p>
                <p className="text-sm text-muted-foreground">{c.blurb}</p>
                <p className="mt-1 text-xs text-primary">{articles.filter((a) => categorySlug(a.category) === c.slug).length} artigos</p>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 font-display text-2xl text-primary">Atualizados recentemente</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((a) => <ArticleCard key={a.id} article={a} />)}
          </div>
        </section>
      </div>
    </div>
  );
}
