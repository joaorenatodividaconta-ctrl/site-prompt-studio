import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const CATEGORIES = [
  { slug: "frutas", name: "Frutas", blurb: "Poderes das Blox Fruits" },
  { slug: "personagens", name: "Personagens", blurb: "Chefes, NPCs e lendas" },
  { slug: "locais", name: "Locais", blurb: "Ilhas e mares" },
  { slug: "itens", name: "Itens", blurb: "Espadas, armas e acessórios" },
  { slug: "faccoes", name: "Facções", blurb: "Piratas, Marinha e raças" },
  { slug: "mecanicas", name: "Mecânicas", blurb: "Haki, raids, níveis e mais" },
] as const;

export function categoryBySlug(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug);
}
export function categorySlug(name: string) {
  return CATEGORIES.find((c) => c.name === name)?.slug ?? "frutas";
}

export type Infobox = Record<string, string>;
export type Article = {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  image_url: string | null;
  infobox: Infobox;
  content: string;
  featured: boolean;
  updated_at: string;
  created_at: string;
};

const cols = "id,slug,title,category,summary,image_url,infobox,content,featured,updated_at,created_at";

function toArticle(row: Record<string, unknown>): Article {
  return { ...(row as Omit<Article, "infobox">), infobox: (row["infobox"] ?? {}) as Infobox };
}

export const articlesQuery = () =>
  queryOptions({
    queryKey: ["articles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("articles").select(cols).order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => toArticle(r as Record<string, unknown>));
    },
  });

export const articleQuery = (slug: string) =>
  queryOptions({
    queryKey: ["article", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("articles").select(cols).eq("slug", slug).maybeSingle();
      if (error) throw error;
      return data ? toArticle(data as Record<string, unknown>) : null;
    },
  });

export type Revision = {
  id: string;
  article_id: string;
  title: string;
  summary: string;
  image_url: string | null;
  infobox: Infobox;
  content: string;
  note: string;
  author_id: string | null;
  status: string;
  created_at: string;
  author_name: string;
};

async function namesFor(ids: (string | null)[]) {
  const list = [...new Set(ids.filter((x): x is string => !!x))];
  if (list.length === 0) return new Map<string, string>();
  const { data } = await supabase.from("profiles").select("id,username").in("id", list);
  return new Map((data ?? []).map((p) => [p.id, p.username]));
}

export const revisionsQuery = (articleId: string) =>
  queryOptions({
    queryKey: ["revisions", articleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("article_revisions")
        .select("*")
        .eq("article_id", articleId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const names = await namesFor((data ?? []).map((r) => r.author_id));
      return (data ?? []).map(
        (r): Revision => ({
          ...r,
          infobox: (r.infobox ?? {}) as Infobox,
          author_name: r.author_id ? (names.get(r.author_id) ?? "Usuário") : "Equipe Wiki Fruits",
        }),
      );
    },
  });

export const pendingQuery = () =>
  queryOptions({
    queryKey: ["pending"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("article_revisions")
        .select("*, articles(slug,title,content)")
        .eq("status", "pending")
        .order("created_at", { ascending: true });
      if (error) throw error;
      const names = await namesFor((data ?? []).map((r) => r.author_id));
      return (data ?? []).map((r) => ({ ...r, author_name: r.author_id ? (names.get(r.author_id) ?? "Usuário") : "—" }));
    },
  });

export type Comment = { id: string; body: string; author_id: string; created_at: string; author_name: string };
export const commentsQuery = (articleId: string) =>
  queryOptions({
    queryKey: ["comments", articleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("id,body,author_id,created_at")
        .eq("article_id", articleId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      const names = await namesFor((data ?? []).map((c) => c.author_id));
      return (data ?? []).map((c): Comment => ({ ...c, author_name: names.get(c.author_id) ?? "Usuário" }));
    },
  });

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export type Section = { id: string; title: string; body: string };
export function parseSections(content: string): Section[] {
  const out: Section[] = [];
  let cur: Section | null = null;
  for (const line of content.split("\n")) {
    const m = /^##\s+(.+)$/.exec(line);
    if (m && m[1]) {
      cur = { id: slugify(m[1]), title: m[1].trim(), body: "" };
      out.push(cur);
    } else {
      if (!cur) {
        cur = { id: "introducao", title: "", body: "" };
        out.push(cur);
      }
      cur.body += line + "\n";
    }
  }
  return out.filter((s) => s.title || s.body.trim());
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
