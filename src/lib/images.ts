import dragon from "@/assets/dragon.jpg";
import dough from "@/assets/dough.jpg";
import ripIndra from "@/assets/rip-indra.jpg";
import castelo from "@/assets/castelo-no-mar.jpg";
import marinha from "@/assets/marinha.jpg";
import cdk from "@/assets/cursed-dual-katana.jpg";

const bundled: Record<string, string> = {
  dragon,
  dough,
  "rip-indra": ripIndra,
  "castelo-no-mar": castelo,
  marinha,
  "cursed-dual-katana": cdk,
};

export function articleImage(a: { slug: string; image_url: string | null }): string | null {
  return a.image_url || bundled[a.slug] || null;
}
