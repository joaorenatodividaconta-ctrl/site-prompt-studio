import { Link } from "@tanstack/react-router";
import type { Article } from "@/lib/wiki";
import { articleImage } from "@/lib/images";
import { Scroll } from "lucide-react";

export function ArticleCard({ article }: { article: Article }) {
  const img = articleImage(article);
  return (
    <Link
      to="/artigo/$slug"
      params={{ slug: article.slug }}
      className="group block overflow-hidden rounded-lg border border-border bg-card shadow-ornate transition-transform hover:-translate-y-1"
    >
      <div className="aspect-[4/3] overflow-hidden bg-muted">
        {img ? (
          <img src={img} alt={article.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center text-primary"><Scroll className="h-10 w-10" /></div>
        )}
      </div>
      <div className="p-4">
        <p className="font-display text-xs uppercase tracking-widest text-primary">{article.category}</p>
        <h3 className="mt-1 font-display text-lg text-foreground">{article.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{article.summary}</p>
      </div>
    </Link>
  );
}
