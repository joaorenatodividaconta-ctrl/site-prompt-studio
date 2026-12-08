import { useState } from "react";
import { CATEGORIES, type Infobox } from "@/lib/wiki";

export const INFO_KEYS = ["Nome", "Origem", "Afiliação", "Primeira aparição", "Status"] as const;

export type ArticleDraft = {
  title: string;
  category: string;
  summary: string;
  image_url: string;
  infobox: Infobox;
  content: string;
  note: string;
};

const field = "w-full rounded-md border border-input bg-card px-3 py-2 text-foreground outline-hidden focus:border-primary";

export function ArticleForm({ initial, showCategory, submitLabel, busy, onSubmit }: {
  initial: ArticleDraft; showCategory: boolean; submitLabel: string; busy: boolean; onSubmit: (d: ArticleDraft) => void;
}) {
  const [d, setD] = useState(initial);
  const set = (k: keyof ArticleDraft, v: string) => setD({ ...d, [k]: v });
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onSubmit(d); }}>
      <label className="block"><span className="font-display text-sm text-primary">Título</span>
        <input required className={field} value={d.title} onChange={(e) => set("title", e.target.value)} /></label>
      {showCategory && (
        <label className="block"><span className="font-display text-sm text-primary">Categoria</span>
          <select className={field} value={d.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}
          </select></label>
      )}
      <label className="block"><span className="font-display text-sm text-primary">Resumo</span>
        <textarea required rows={2} className={field} value={d.summary} onChange={(e) => set("summary", e.target.value)} /></label>
      <label className="block"><span className="font-display text-sm text-primary">Link da imagem (opcional)</span>
        <input type="url" placeholder="https://..." className={field} value={d.image_url} onChange={(e) => set("image_url", e.target.value)} /></label>
      <fieldset className="rounded-md border border-border p-4">
        <legend className="px-2 font-display text-sm text-primary">Quadro de informações</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {INFO_KEYS.map((k) => (
            <label key={k} className="block"><span className="text-sm text-muted-foreground">{k}</span>
              <input className={field} value={d.infobox[k] ?? ""} onChange={(e) => setD({ ...d, infobox: { ...d.infobox, [k]: e.target.value } })} /></label>
          ))}
        </div>
      </fieldset>
      <label className="block"><span className="font-display text-sm text-primary">Texto</span>
        <span className="block text-xs text-muted-foreground">Use "## Título" para criar seções, "- " para listas, **negrito** e [[slug-do-artigo|nome]] para ligar outro artigo.</span>
        <textarea required rows={14} className={`${field} font-mono text-sm`} value={d.content} onChange={(e) => set("content", e.target.value)} /></label>
      <label className="block"><span className="font-display text-sm text-primary">Resumo da edição</span>
        <input className={field} placeholder="O que você mudou?" value={d.note} onChange={(e) => set("note", e.target.value)} /></label>
      <button disabled={busy} className="rounded-md bg-primary px-5 py-2 font-display font-semibold text-primary-foreground disabled:opacity-60">{busy ? "Enviando..." : submitLabel}</button>
    </form>
  );
}
