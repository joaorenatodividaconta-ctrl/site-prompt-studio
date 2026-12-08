import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { pendingQuery, formatDate } from "@/lib/wiki";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/moderacao")({
  head: () => ({ ...pageHead("Moderação", "Revise as edições enviadas."), meta: [...pageHead("Moderação", "Revise as edições enviadas.").meta, { name: "robots", content: "noindex" }] }),
  component: ModPage,
});

function ModPage() {
  const { isMod, ready } = useAuth();
  const qc = useQueryClient();
  const { data = [] } = useQuery({ ...pendingQuery(), enabled: isMod });
  const review = useMutation({
    mutationFn: async ({ id, ok }: { id: string; ok: boolean }) => {
      const { error } = await supabase.rpc("review_revision", { _rev: id, _approve: ok });
      if (error) throw error;
    },
    onSuccess: (_d, v) => { void qc.invalidateQueries(); toast.success(v.ok ? "Edição aprovada." : "Edição rejeitada."); },
    onError: () => toast.error("Não foi possível revisar."),
  });
  if (!ready) return null;
  if (!isMod) return <p className="p-10 text-center text-muted-foreground">Esta área é só para moderadores.</p>;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-3xl text-primary">Edições aguardando revisão</h1>
      {data.length === 0 && <p className="mt-6 text-muted-foreground">Nenhuma edição pendente. Os mares estão calmos.</p>}
      <ul className="mt-6 space-y-4">
        {data.map((r) => (
          <li key={r.id} className="rounded-md border border-border bg-card p-4">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:flex sm:items-start sm:justify-between">
              <div className="min-w-0">
                {r.articles && <Link to="/artigo/$slug" params={{ slug: r.articles.slug }} className="font-display text-lg text-primary">{r.articles.title}</Link>}
                <p className="text-sm text-muted-foreground">{r.author_name} · {formatDate(r.created_at)} · {r.note}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button onClick={() => review.mutate({ id: r.id, ok: true })} className="rounded-md bg-primary px-3 py-1 text-sm text-primary-foreground">Aprovar</button>
                <button onClick={() => review.mutate({ id: r.id, ok: false })} className="rounded-md border border-destructive px-3 py-1 text-sm text-destructive">Rejeitar</button>
              </div>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-primary">Ver texto proposto</summary>
              <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded bg-muted p-3 text-sm">{r.content}</pre>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
