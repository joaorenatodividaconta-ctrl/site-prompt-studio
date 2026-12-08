import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { articleQuery, revisionsQuery, formatDate } from "@/lib/wiki";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/historico/$slug")({
  loader: async ({ context, params }) => {
    const a = await context.queryClient.ensureQueryData(articleQuery(params.slug));
    if (!a) throw notFound();
    return { title: a.title };
  },
  head: ({ loaderData }) => pageHead(`Histórico de ${loaderData?.title ?? "artigo"}`, "Todas as edições deste artigo."),
  component: HistoryPage,
  notFoundComponent: () => <p className="p-10 text-center">Artigo não encontrado.</p>,
  errorComponent: () => <p className="p-10 text-center">Não foi possível carregar o histórico.</p>,
});

const label: Record<string, string> = { approved: "Aprovada", pending: "Aguardando revisão", rejected: "Rejeitada" };

function HistoryPage() {
  const { slug } = Route.useParams();
  const { data: a } = useSuspenseQuery(articleQuery(slug));
  const { data: revs = [] } = useQuery({ ...revisionsQuery(a?.id ?? ""), enabled: !!a });
  const { isMod } = useAuth();
  const qc = useQueryClient();
  const revert = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc("revert_to_revision", { _rev: id }); if (error) throw error; },
    onSuccess: () => { void qc.invalidateQueries(); toast.success("Artigo revertido para esta versão."); },
    onError: () => toast.error("Não foi possível reverter."),
  });
  if (!a) return null;
  const currentId = revs.find((r) => r.status === "approved")?.id;
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/artigo/$slug" params={{ slug }} className="text-sm text-muted-foreground hover:text-primary">← {a.title}</Link>
      <h1 className="mt-2 font-display text-3xl text-primary">Histórico de edições</h1>
      <ul className="mt-6 space-y-3">
        {revs.map((r) => (
          <li key={r.id} className="grid grid-cols-[minmax(0,1fr)] gap-2 rounded-md border border-border bg-card p-4 sm:flex sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-display text-foreground">{r.note || "Edição"}</p>
              <p className="text-sm text-muted-foreground">{r.author_name} · {formatDate(r.created_at)} · <span className={r.status === "approved" ? "text-primary" : r.status === "rejected" ? "text-destructive" : ""}>{label[r.status] ?? r.status}</span>{r.id === currentId && " · versão atual"}</p>
            </div>
            {isMod && r.status === "approved" && r.id !== currentId && (
              <button onClick={() => revert.mutate(r.id)} disabled={revert.isPending} className="shrink-0 rounded-md border border-primary px-3 py-1 text-sm text-primary hover:bg-primary hover:text-primary-foreground">Restaurar esta versão</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
