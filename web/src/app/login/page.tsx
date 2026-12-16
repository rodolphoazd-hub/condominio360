"use client";

import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Condominium, RoleName } from "@/lib/types";
import axios from "axios";
import { Building2, LogIn, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

export default function LoginPage() {
  const router = useRouter();
  const { user, login, register, notify } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleName>("administrador");
  const [condominiums, setCondominiums] = useState<Condominium[]>([]);
  const [condominiumId, setCondominiumId] = useState<string>("");
  const [condominiumName, setCondominiumName] = useState("");
  const [condominiumCity, setCondominiumCity] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace("/dashboard");
    }
  }, [user, router]);

  useEffect(() => {
    if (mode !== "register") return;
    api
      .get<{ data: Condominium[] }>("/condominiums")
      .then((res) => setCondominiums(res.data.data))
      .catch(() => setCondominiums([]));
  }, [mode]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login(email, password);
        notify("success", "Sessão iniciada com sucesso.");
      } else {
        await register({
          name,
          email,
          password,
          role,
          condominium_id: condominiumId ? Number(condominiumId) : null,
          condominium_name: !condominiumId && condominiumName ? condominiumName : undefined,
          condominium_city: !condominiumId && condominiumCity ? condominiumCity : undefined,
        });
        notify("success", "Conta criada e autenticada com sucesso.");
      }
      router.push("/dashboard");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível autenticar. Verifique os dados informados.";
      setError(msg);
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
              Autenticação via Laravel Sanctum conectada ao banco de dados
            </p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg)] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "login"
                ? "bg-[var(--paper)] text-[var(--ink)] shadow-xs"
                : "text-[var(--muted)]"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "register"
                ? "bg-[var(--paper)] text-[var(--ink)] shadow-xs"
                : "text-[var(--muted)]"
            }`}
          >
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="name" className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Nome completo
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Seu nome"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}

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
              placeholder="nome@dominio.com"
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
              minLength={mode === "register" ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "Mínimo 8 caracteres" : "Sua senha"}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {mode === "register" && (
            <>
              <div>
                <label htmlFor="role" className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                  Perfil de acesso
                </label>
                <select
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as RoleName)}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="administrador">Administrador (Perfil Full)</option>
                  <option value="administradora_condominio">Administradora do Condomínio</option>
                  <option value="sindico">Síndico</option>
                  <option value="morador">Morador</option>
                </select>
              </div>

              {role !== "administrador" && role !== "administradora_condominio" && (
                <div className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-3.5">
                  {condominiums.length > 0 ? (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                        Condomínio existente
                      </label>
                      <select
                        value={condominiumId}
                        onChange={(e) => setCondominiumId(e.target.value)}
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm"
                      >
                        <option value="">Cadastrar novo condomínio</option>
                        {condominiums.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.city})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  {!condominiumId && (
                    <>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                          Nome do condomínio
                        </label>
                        <input
                          required
                          value={condominiumName}
                          onChange={(e) => setCondominiumName(e.target.value)}
                          placeholder="Ex.: Residencial Paulista"
                          className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                          Cidade
                        </label>
                        <input
                          value={condominiumCity}
                          onChange={(e) => setCondominiumCity(e.target.value)}
                          placeholder="Ex.: São Paulo - SP"
                          className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-sm"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#FCECEE] px-3.5 py-2.5 text-xs font-medium text-[var(--red)]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            {mode === "login" ? (
              <>
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? "Entrando..." : "Entrar"}</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? "Criando conta..." : "Criar conta"}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
