import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Shield, PenLine, LogOut, Menu } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/wiki";

export function SiteHeader() {
  const { user, username, isMod } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link to="/" className="shrink-0 font-display text-xl font-bold text-primary">⚜ Wiki Fruits</Link>
        <form
          className="relative ml-auto hidden max-w-xs flex-1 md:block"
          onSubmit={(e) => { e.preventDefault(); void navigate({ to: "/busca", search: q ? { q } : {} }); }}
        >
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar na wiki..." aria-label="Buscar na wiki"
            className="w-full rounded-md border border-input bg-card py-2 pl-9 pr-3 text-sm outline-hidden focus:border-primary" />
        </form>
        <nav className="ml-auto flex items-center gap-2 md:ml-0">
          {user ? (
            <>
              <Link to="/novo" className="hidden items-center gap-1 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground sm:inline-flex"><PenLine className="h-4 w-4" />Novo artigo</Link>
              {isMod && <Link to="/moderacao" className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-2 text-sm text-foreground"><Shield className="h-4 w-4" /><span className="hidden sm:inline">Moderação</span></Link>}
              <span className="hidden text-sm text-muted-foreground lg:inline">{username}</span>
              <button onClick={() => void supabase.auth.signOut()} aria-label="Sair" className="rounded-md p-2 text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" /></button>
            </>
          ) : (
            <Link to="/entrar" className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Entrar</Link>
          )}
          <button className="rounded-md p-2 md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}><Menu className="h-5 w-5" /></button>
        </nav>
      </div>
      <div className={`${open ? "flex" : "hidden"} flex-wrap gap-2 border-t border-border px-4 py-2 md:flex md:justify-center`}>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} to="/categoria/$cat" params={{ cat: c.slug }} onClick={() => setOpen(false)}
            className="font-display text-sm uppercase tracking-wider text-muted-foreground hover:text-primary"
            activeProps={{ className: "text-primary" }}>{c.name}</Link>
        ))}
        <Link to="/busca" onClick={() => setOpen(false)} className="font-display text-sm uppercase tracking-wider text-muted-foreground hover:text-primary md:hidden">Buscar</Link>
        {user && <Link to="/novo" onClick={() => setOpen(false)} className="font-display text-sm uppercase tracking-wider text-muted-foreground sm:hidden">Novo artigo</Link>}
      </div>
    </header>
  );
}
