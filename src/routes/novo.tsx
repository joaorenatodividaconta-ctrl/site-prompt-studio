import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { slugify } from "@/lib/wiki";
import { ArticleForm, type ArticleDraft } from "@/components/wiki/ArticleForm";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/novo")({
  head: () => pageHead("Novo artigo", "Escreva um novo artigo para a Wiki Fruits."),
  component: NewPage,
});

function NewPage() {
  const { user, ready } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const create = useMutation({
    mutationFn: async (d: ArticleDraft) => {
      const { data, error } = await supabase.rpc("create_article", {
        _slug: slugify(d.title), _title: d.title, _category: d.category, _summary: d.summary,
        _image_url: d.image_url, _infobox: d.infobox, _content: d.content,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async (slug) => {
      await qc.invalidateQueries();
      toast.success("Artigo criado!");
      void navigate({ to: "/artigo/$slug", params: { slug } });
    },
    onError: (e) => toast.error(e.message.includes("duplicate") ? "Já existe um artigo com esse título." : "Não foi possível criar o artigo."),
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl text-primary">Novo artigo</h1>
      {!ready ? null : !user ? (
        <p className="mt-6 text-muted-foreground"><Link to="/entrar" className="wiki-link">Entre na sua conta</Link> para criar artigos.</p>
      ) : (
        <div className="mt-6">
          <ArticleForm showCategory submitLabel="Publicar artigo" busy={create.isPending}
            initial={{ title: "", category: "Frutas", summary: "", image_url: "", infobox: {}, content: "## Visão geral\n", note: "" }}
            onSubmit={(d) => create.mutate(d)} />
        </div>
      )}
    </div>
  );
}
