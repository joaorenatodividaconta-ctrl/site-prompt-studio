import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { articleQuery } from "@/lib/wiki";
import { ArticleForm, type ArticleDraft } from "@/components/wiki/ArticleForm";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/editar/$slug")({
  loader: async ({ context, params }) => {
    const a = await context.queryClient.ensureQueryData(articleQuery(params.slug));
    if (!a) throw notFound();
    return { title: a.title };
  },
  head: ({ loaderData }) => pageHead(`Editar ${loaderData?.title ?? "artigo"}`, "Sugira uma edição para este artigo da Wiki Fruits."),
  component: EditPage,
  notFoundComponent: () => <p className="p-10 text-center">Artigo não encontrado.</p>,
  errorComponent: () => <p className="p-10 text-center">Não foi possível carregar o artigo.</p>,
});

function EditPage() {
  const { slug } = Route.useParams();
  const { data: a } = useSuspenseQuery(articleQuery(slug));
  const { user, isMod, ready } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const save = useMutation({
    mutationFn: async (d: ArticleDraft) => {
      if (!a || !user) return;
      const { data, error } = await supabase.from("article_revisions").insert({
        article_id: a.id, title: d.title, summary: d.summary, image_url: d.image_url || null,
        infobox: d.infobox, content: d.content, note: d.note || "Edição", author_id: user.id,
      }).select("id").single();
      if (error) throw error;
      if (isMod) {
        const { error: e2 } = await supabase.rpc("review_revision", { _rev: data.id, _approve: true });
        if (e2) throw e2;
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      toast.success(isMod ? "Edição publicada." : "Edição enviada! Um moderador vai revisar.");
      void navigate({ to: "/artigo/$slug", params: { slug } });
    },
    onError: () => toast.error("Não foi possível salvar a edição."),
  });
  if (!a) return null;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl text-primary">Editar: {a.title}</h1>
      {!ready ? null : !user ? (
        <p className="mt-6 text-muted-foreground"><Link to="/entrar" className="wiki-link">Entre na sua conta</Link> para editar artigos.</p>
      ) : (
        <>
          {!isMod && <p className="mt-2 text-sm text-muted-foreground">Sua edição aparece no artigo depois que um moderador aprovar.</p>}
          <div className="mt-6">
            <ArticleForm showCategory={false} submitLabel={isMod ? "Publicar edição" : "Enviar para revisão"} busy={save.isPending}
              initial={{ title: a.title, category: a.category, summary: a.summary, image_url: a.image_url ?? "", infobox: a.infobox, content: a.content, note: "" }}
              onSubmit={(d) => save.mutate(d)} />
          </div>
        </>
      )}
    </div>
  );
}
