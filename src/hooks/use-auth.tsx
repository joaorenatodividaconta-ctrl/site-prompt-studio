import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = { user: User | null; username: string | null; isMod: boolean; ready: boolean };
const Ctx = createContext<AuthState>({ user: null, username: null, isMod: false, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, username: null, isMod: false, ready: false });

  useEffect(() => {
    let active = true;
    async function load(user: User | null) {
      if (!user) {
        if (active) setState({ user: null, username: null, isMod: false, ready: true });
        return;
      }
      const [{ data: prof }, { data: roles }] = await Promise.all([
        supabase.from("profiles").select("username").eq("id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      const isMod = (roles ?? []).some((r) => r.role === "moderator" || r.role === "admin");
      if (active) setState({ user, username: prof?.username ?? null, isMod, ready: true });
    }
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => void load(session?.user ?? null), 0);
    });
    void supabase.auth.getUser().then(({ data }) => load(data.user));
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
