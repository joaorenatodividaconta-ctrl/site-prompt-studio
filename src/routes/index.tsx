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

        <section className="rounded-lg border border-border bg-card p-6 shadow-ornate sm:p-8">
          <p className="font-display text-xs uppercase tracking-[0.2em] text-primary">Guia para começar</p>
          <h2 className="mt-2 font-display text-2xl text-foreground sm:text-3xl">Explore o mundo de Blox Fruits</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-foreground/85">
            Blox Fruits é uma aventura de ação e exploração no Roblox. Navegue entre ilhas, enfrente inimigos e chefes,
            complete missões e desenvolva seu personagem. Você pode lutar com estilos de combate, espadas, armas e as
            habilidades especiais das frutas.
          </p>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <article className="rounded-md border border-border/70 p-4">
              <h3 className="font-display text-lg text-primary">Avance pelos mares</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                A jornada é dividida em três mares, cada um com ilhas, missões e desafios próprios. Siga as missões
                adequadas ao seu nível e converse com NPCs para descobrir como continuar sua viagem.
              </p>
            </article>
            <article className="rounded-md border border-border/70 p-4">
              <h3 className="font-display text-lg text-primary">Escolha como lutar</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                Frutas concedem habilidades, enquanto estilos de combate, espadas e armas oferecem outras formas de
                enfrentar os adversários. Distribua seus pontos de atributo pensando no tipo de personagem que quer montar.
              </p>
            </article>
            <article className="rounded-md border border-border/70 p-4">
              <h3 className="font-display text-lg text-primary">Prepare sua próxima meta</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                Ganhe experiência e dinheiro com missões e batalhas, equipe itens que combinem com sua estratégia e
                enfrente chefes quando estiver preparado. Mais adiante, raids e outras atividades ampliam os desafios.
              </p>
            </article>
          </div>
          <p className="mt-5 text-sm text-muted-foreground">
            Dica: os requisitos e recompensas podem mudar com as atualizações do jogo. Consulte os artigos da wiki para
            encontrar informações específicas sobre frutas, personagens, locais, itens e mecânicas.
          </p>
        </section>

        <section>
          <p className="font-display text-xs uppercase tracking-[0.2em] text-primary">Informações principais</p>
          <h2 className="mt-2 mb-5 font-display text-2xl text-foreground sm:text-3xl">Níveis, maestria, raças e chefes</h2>
          <div className="grid gap-5 lg:grid-cols-3">
            <article className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-display text-xl text-primary">Nível e maestria</h3>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/85">
                <li><strong className="text-foreground">Nível máximo:</strong> 3.000. O limite normal é 2.800; os níveis restantes são liberados ao descobrir segredos nas ilhas do Primeiro Mar.</li>
                <li><strong className="text-foreground">Maestria máxima:</strong> 600 para frutas, espadas, armas e estilos de combate.</li>
                <li>A maestria aumenta ao derrotar inimigos usando o item correspondente e libera golpes em certos níveis.</li>
                <li>Os pontos de atributo são distribuídos entre combate corpo a corpo, defesa, espada, arma e fruta.</li>
              </ul>
            </article>
            <article className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-display text-xl text-primary">Raças</h3>
              <p className="mt-3 text-sm leading-relaxed text-foreground/85">
                As raças dão características e habilidades próprias. As opções são <strong className="text-foreground">Humano, Tubarão, Anjo, Coelho, Ghoul, Ciborgue e Draco</strong>.
                A maioria pode evoluir pelas versões V2, V3 e V4; os requisitos dependem da raça e do progresso da conta.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-foreground/85">
                Escolha conforme seu estilo: algumas ajudam na mobilidade, outras na sobrevivência ou no combate. Não existe uma única melhor para todas as situações.
              </p>
            </article>
            <article className="rounded-lg border border-border bg-card p-5">
              <h3 className="font-display text-xl text-primary">Chefes para conhecer</h3>
              <p className="mt-3 text-sm leading-relaxed text-foreground/85">
                Chefes aparecem em ilhas específicas e podem dar experiência, dinheiro e itens. Alguns exemplos importantes:
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/85">
                <li><strong className="text-foreground">Primeiro Mar:</strong> Rei Gorila, Especialista em Sabre e Almirante de Gelo.</li>
                <li><strong className="text-foreground">Segundo Mar:</strong> Almirante do Fumo, Don Swan e Almirante da Massa.</li>
                <li><strong className="text-foreground">Terceiro Mar:</strong> Longma, Rainha do Bolo, Rei da Massa e rip_indra.</li>
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Confira a ilha e os requisitos da missão antes de ir: alguns chefes precisam ser invocados ou fazem parte de uma sequência de quests.</p>
            </article>
          </div>
        </section>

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
