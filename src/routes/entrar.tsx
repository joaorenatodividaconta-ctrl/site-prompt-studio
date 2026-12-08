import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/entrar")({
  head: () => pageHead("Entrar", "Entre ou crie sua conta na Wiki Fruits."),
  component: AuthPage,
});

const field = "w-full rounded-md border border-input bg-card px-3 py-2 text-foreground outline-hidden focus:border-primary";

function AuthPage() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return void toast.error("E-mail ou senha incorretos.");
      void navigate({ to: "/" });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { username } } });
      setBusy(false);
      if (error) return void toast.error(error.message);
      setSent(true);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-lg border-2 border-primary/40 bg-card p-8 shadow-ornate">
        <h1 className="text-center font-display text-3xl text-primary">{mode === "in" ? "Entrar" : "Criar conta"}</h1>
        {sent ? (
          <p className="mt-6 text-center">Enviamos um link de confirmação para <strong>{email}</strong>. Abra seu e-mail para ativar a conta.</p>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "up" && <label className="block"><span className="text-sm text-muted-foreground">Nome de usuário</span><input required minLength={3} className={field} value={username} onChange={(e) => setUsername(e.target.value)} /></label>}
            <label className="block"><span className="text-sm text-muted-foreground">E-mail</span><input type="email" required className={field} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="block"><span className="text-sm text-muted-foreground">Senha</span><input type="password" required minLength={6} className={field} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <button disabled={busy} className="w-full rounded-md bg-primary py-2 font-display font-semibold text-primary-foreground disabled:opacity-60">{mode === "in" ? "Entrar" : "Criar conta"}</button>
          </form>
        )}
        <button onClick={() => { setMode(mode === "in" ? "up" : "in"); setSent(false); }} className="mt-4 w-full text-center text-sm text-primary">
          {mode === "in" ? "Ainda não tem conta? Crie uma" : "Já tem conta? Entre"}
        </button>
      </div>
    </div>
  );
}
