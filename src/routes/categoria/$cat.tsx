import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { articlesQuery, categoryBySlug } from "@/lib/wiki";
import { ArticleCard } from "@/components/wiki/ArticleCard";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/categoria/$cat")({
  loader: async ({ context, params }) => {
    const cat = categoryBySlug(params.cat);
    if (!cat) throw notFound();
    await context.queryClient.ensureQueryData(articlesQuery());
    return { name: cat.name, blurb: cat.blurb };
  },
  head: ({ loaderData }) => pageHead(loaderData?.name ?? "Categoria", `Artigos de ${loaderData?.name ?? "Blox Fruits"} na Wiki Fruits.`),
  component: CategoryPage,
  notFoundComponent: () => <p className="p-10 text-center">Categoria não encontrada.</p>,
  errorComponent: () => <p className="p-10 text-center">Não foi possível carregar a categoria.</p>,
});

function CategoryPage() {
  const { name, blurb } = Route.useLoaderData();
  const { data } = useSuspenseQuery(articlesQuery());
  const list = data.filter((a) => a.category === name).sort((a, b) => a.title.localeCompare(b.title));
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl text-primary">{name}</h1>
      <p className="mt-2 text-muted-foreground">{blurb}</p>
      {list.length === 0 ? <p className="mt-10 text-muted-foreground">Ainda não há artigos aqui. Seja o primeiro a escrever!</p> : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
      )}
    </div>
  );
}
