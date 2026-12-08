import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { History, PenLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { articleQuery, articlesQuery, commentsQuery, parseSections, formatDate, categorySlug } from "@/lib/wiki";
import { articleImage } from "@/lib/images";
import { WikiText } from "@/components/wiki/WikiText";
import { ArticleCard } from "@/components/wiki/ArticleCard";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/artigo/$slug")({
  loader: async ({ context, params }) => {
    const [a] = await Promise.all([
      context.queryClient.ensureQueryData(articleQuery(params.slug)),
      context.queryClient.ensureQueryData(articlesQuery()),
    ]);
    if (!a) throw notFound();
    return { title: a.title, summary: a.summary };
  },
  head: ({ loaderData }) => loaderData ? pageHead(loaderData.title, loaderData.summary) : { meta: [{ title: "Artigo · Wiki Fruits" }, { name: "robots", content: "noindex" }] },
  component: ArticlePage,
  notFoundComponent: NotFound,
  errorComponent: () => <p className="p-10 text-center">Não foi possível carregar o artigo.</p>,
});

function NotFound() {
  const { slug } = Route.useParams();
  return (
    <div className="mx-auto max-w-xl p-10 text-center">
      <h1 className="font-display text-3xl text-primary">Artigo não encontrado</h1>
      <p className="mt-2 text-muted-foreground">Ainda não existe um artigo "{slug}".</p>
      <Link to="/novo" className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-primary-foreground">Criar artigo</Link>
    </div>
  );
}

function ArticlePage() {
  const { slug } = Route.useParams();
  const { data: a } = useSuspenseQuery(articleQuery(slug));
  const { data: all } = useSuspenseQuery(articlesQuery());
  if (!a) return <NotFound />;
  const sections = parseSections(a.content);
  const img = articleImage(a);
  const linked = new Set([...a.content.matchAll(/\[\[([a-z0-9-]+)/g)].map((m) => m[1]));
  const related = all.filter((x) => x.id !== a.id && (linked.has(x.slug) || x.category === a.category)).slice(0, 3);
  const info = Object.entries(a.infobox).filter(([, v]) => v);

  return (
    <article className="mx-auto max-w-6xl px-4 py-8">
      <nav className="text-sm text-muted-foreground">
        <Link to="/" className="hover:text-primary">Início</Link> ›{" "}
        <Link to="/categoria/$cat" params={{ cat: categorySlug(a.category) }} className="hover:text-primary">{a.category}</Link>
      </nav>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-3 border-b border-border pb-4 sm:flex sm:items-end sm:justify-between">
        <h1 className="min-w-0 font-display text-4xl text-foreground sm:text-5xl">{a.title}</h1>
        <div className="flex shrink-0 gap-2">
          <Link to="/editar/$slug" params={{ slug }} className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-2 text-sm hover:border-primary"><PenLine className="h-4 w-4" />Editar</Link>
          <Link to="/historico/$slug" params={{ slug }} className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-2 text-sm hover:border-primary"><History className="h-4 w-4" />Histórico</Link>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-8">
          <p className="text-lg italic text-foreground/85">{a.summary}</p>
          {sections.length > 1 && (
            <nav aria-label="Índice" className="inline-block rounded-md border border-border bg-card p-4">
              <p className="font-display text-sm text-primary">Índice</p>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                {sections.filter((s) => s.title).map((s) => <li key={s.id}><a href={`#${s.id}`} className="wiki-link">{s.title}</a></li>)}
              </ol>
            </nav>
          )}
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-28">
              {s.title && <h2 className="mb-3 border-b border-border pb-1 font-display text-2xl text-primary">{s.title}</h2>}
              <WikiText body={s.body} />
            </section>
          ))}
          <p className="text-xs text-muted-foreground">Última atualização: {formatDate(a.updated_at)}</p>
        </div>

        <aside className="order-first lg:order-none">
          <div className="overflow-hidden rounded-lg border-2 border-primary/50 bg-card shadow-ornate lg:sticky lg:top-28">
            <p className="bg-secondary px-4 py-2 text-center font-display text-lg text-secondary-foreground">{a.title}</p>
            {img && <img src={img} alt={a.title} className="aspect-[4/3] w-full object-cover" />}
            <dl className="divide-y divide-border text-sm">
              {info.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 px-4 py-2">
                  <dt className="font-display text-primary">{k}</dt><dd className="text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 font-display text-2xl text-primary">Artigos relacionados</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((r) => <ArticleCard key={r.id} article={r} />)}</div>
        </section>
      )}
      <Comments articleId={a.id} />
    </article>
  );
}

function Comments({ articleId }: { articleId: string }) {
  const { user, isMod } = useAuth();
  const qc = useQueryClient();
  const { data = [] } = useQuery(commentsQuery(articleId));
  const [body, setBody] = useState("");
  const add = useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = await supabase.from("comments").insert({ article_id: articleId, author_id: user.id, body: body.trim() });
      if (error) throw error;
    },
    onSuccess: () => { setBody(""); void qc.invalidateQueries({ queryKey: ["comments", articleId] }); },
    onError: () => toast.error("Não foi possível enviar o comentário."),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("comments").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["comments", articleId] }),
  });
  return (
    <section className="mt-14 max-w-3xl">
      <h2 className="mb-4 font-display text-2xl text-primary">Comentários ({data.length})</h2>
      <ul className="space-y-3">
        {data.map((c) => (
          <li key={c.id} className="rounded-md border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-display text-primary">{c.author_name}</span>
              <span className="flex items-center gap-2 text-muted-foreground">{formatDate(c.created_at)}
                {(user?.id === c.author_id || isMod) && <button aria-label="Apagar comentário" onClick={() => del.mutate(c.id)} className="hover:text-destructive"><Trash2 className="h-4 w-4" /></button>}
              </span>
            </div>
            <p className="mt-2 whitespace-pre-wrap">{c.body}</p>
          </li>
        ))}
      </ul>
      {user ? (
        <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); if (body.trim()) add.mutate(); }}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={3} aria-label="Seu comentário" placeholder="Escreva um comentário..."
            className="w-full rounded-md border border-input bg-card p-3 text-foreground outline-hidden focus:border-primary" />
          <button disabled={add.isPending} className="rounded-md bg-primary px-4 py-2 font-display text-primary-foreground">Comentar</button>
        </form>
      ) : (
        <p className="mt-4 text-muted-foreground"><Link to="/entrar" className="wiki-link">Entre</Link> para comentar.</p>
      )}
    </section>
  );
}
