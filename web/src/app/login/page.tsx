"use client";

import { useAuth } from "@/lib/auth-context";
import { Building2, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

const demoPersonas = [
  {
    label: "Administradora",
    email: "administradora@condo360.test",
    detail: "Visão consolidada de todos os condomínios",
  },
  {
    label: "Síndico",
    email: "sindico@condo360.test",
    detail: "Gestão do Residencial Aurora",
  },
  {
    label: "Morador",
    email: "morador@condo360.test",
    detail: "Bloco A - 302 · Residencial Aurora",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { user, login, notify } = useAuth();
  const [email, setEmail] = useState("administradora@condo360.test");
  const [password, setPassword] = useState("password");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace("/dashboard");
    }
  }, [user, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password);
      notify("success", "Sessão iniciada com sucesso.");
      router.push("/dashboard");
    } catch {
      setError("Credenciais inválidas. Verifique e-mail e senha.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--nav)] text-white">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-[var(--ink)]">Condo360</h1>
            <p className="text-xs text-[var(--muted)]">
              Acesse com sua conta Sanctum para entrar no portal
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Senha
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-[#FCECEE] px-3.5 py-2.5 text-xs font-medium text-[var(--red)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? "Entrando..." : "Entrar"}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-[var(--line)] pt-5">
          <p className="mb-2.5 text-xs font-medium text-[var(--muted)]">
            Atalhos de desenvolvimento (senha: <code>password</code>)
          </p>
          <div className="space-y-2">
            {demoPersonas.map((persona) => (
              <button
                key={persona.email}
                type="button"
                onClick={() => {
                  setEmail(persona.email);
                  setPassword("password");
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--line)] px-3.5 py-2 text-left text-xs hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40"
              >
                <span className="font-semibold text-[var(--ink)]">{persona.label}</span>
                <span className="text-[var(--muted)]">{persona.detail}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
