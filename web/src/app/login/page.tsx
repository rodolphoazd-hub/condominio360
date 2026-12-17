"use client";

import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import axios from "axios";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Globe,
  Home,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

export default function LoginPage() {
  const router = useRouter();
  const { user, login, loginWithCode, notify } = useAuth();

  const [mode, setMode] = useState<"password" | "resident_code">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace("/dashboard");
    }
  }, [user, router]);

  async function handlePasswordSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      await login(email, password);
      notify("success", "Sessão iniciada com sucesso.");
      router.push("/dashboard");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Credenciais inválidas. Verifique e-mail e senha.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);

    try {
      const res = await api.post<{ message: string }>("/auth/resident-code/request", { email });
      setCodeSent(true);
      setInfo(res.data.message);
    } catch {
      setError("Não foi possível enviar o código. Verifique o e-mail informado.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyCode(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await loginWithCode(email, code.trim());
      notify("success", "Acesso confirmado com sucesso.");
      router.push("/dashboard");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Código inválido ou expirado.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Brand Panel with Condominium Architectural Background */}
      <aside
        className="relative flex flex-col justify-between overflow-hidden bg-[#0A1D1B] bg-cover bg-center p-8 text-white sm:p-12"
        style={{ backgroundImage: "url('/images/condo-login-bg.jpg')" }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#071816]/85 via-[#0B2421]/70 to-[#061513]/90"
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5EEAD4] text-[#071A17] shadow-sm">
            <Building2 className="h-4.5 w-4.5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-xl font-bold tracking-tight text-white">Condo360</span>
        </div>

        <div className="relative z-10 my-12 max-w-lg space-y-5">
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Bem-vindo ao Condo360
          </h1>
          <p className="text-base font-medium text-[#D6EAE6]">
            Gestão operacional e comunicação condominial em um só lugar.
          </p>

          <ul className="space-y-2.5 pt-2 text-sm text-[#CBE3DF]">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5EEAD4]" />
              <span>Comunicação oficial segmentada por condomínio e perfil</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5EEAD4]" />
              <span>Chamados com protocolo, reservas sem conflito e manutenção</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5EEAD4]" />
              <span>Painel em tempo real com controle de acesso por perfil (ACL)</span>
            </li>
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs font-medium text-[#A9C9C4]">
          <Globe className="h-3.5 w-3.5 text-[#5EEAD4]" aria-hidden="true" />
          <span>condo360.com.br</span>
        </div>
      </aside>

      {/* Right Dark Auth Panel */}
      <main className="flex flex-col bg-[#0B1110] text-[#F1F5F4]">
        <div className="flex h-14 items-center justify-end border-b border-[#182422] px-6">
          <Link
            href="/"
            className="text-xs font-medium text-[#9BB0AC] transition hover:text-[#6EB6AE]"
          >
            Conhecer o Condo360
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-[360px]">
            {mode === "password" ? (
              <>
                <h2 className="text-2xl font-bold tracking-tight text-[#F1F5F4]">Entrar</h2>
                <p className="mt-1 text-xs text-[#7F9691]">Gestão e equipe do condomínio.</p>

                <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="email"
                      className="mb-1.5 block text-xs font-medium text-[#DCE6E4]"
                    >
                      E-mail
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@exemplo.com"
                      className="w-full rounded-lg border border-[#223330] bg-[#111B19] px-3.5 py-2.5 text-sm text-[#F1F5F4] placeholder:text-[#5F7570] focus:border-[#6EB6AE] focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="password" className="text-xs font-medium text-[#DCE6E4]">
                        Senha
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setInfo(
                            "Para redefinir sua senha, solicite ao Administrador do condomínio.",
                          )
                        }
                        className="text-[11px] font-medium text-[#6EB6AE] hover:underline"
                      >
                        Esqueci a senha
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-lg border border-[#223330] bg-[#111B19] py-2.5 pr-10 pl-3.5 text-sm text-[#F1F5F4] placeholder:text-[#5F7570] focus:border-[#6EB6AE] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-[#7F9691] hover:text-[#DCE6E4]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#8AA39E]">
                    <CheckCircle2 className="h-4 w-4 text-[#5EEAD4]" aria-hidden="true" />
                    <span>Verificação de segurança concluída.</span>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#5B252B] bg-[#2E171B] px-3.5 py-2.5 text-xs font-medium text-[#FCA5A5]"
                    >
                      {error}
                    </p>
                  )}

                  {info && (
                    <p className="rounded-lg border border-[#1E443E] bg-[#112623] px-3.5 py-2.5 text-xs text-[#99F6E4]">
                      {info}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-[#6EB6AE] px-4 py-2.5 text-sm font-semibold text-[#071A17] transition hover:bg-[#5EC4B8] disabled:opacity-60"
                  >
                    {submitting ? "Entrando..." : "Entrar"}
                  </button>
                </form>

                {/* Resident Code Card */}
                <button
                  type="button"
                  onClick={() => {
                    setMode("resident_code");
                    setCodeSent(false);
                    setCode("");
                    setError(null);
                    setInfo(null);
                  }}
                  className="mt-6 flex w-full items-center justify-between gap-3 rounded-xl border border-[#1E2E2B] bg-[#0F1716] p-4 text-left transition hover:border-[#6EB6AE]/60 hover:bg-[#13201E]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#162926] text-[#6EB6AE]">
                      <Home className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#F1F5F4]">
                        Sou morador: entrar com código
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#7F9691]">
                        Receba um código no seu e-mail, sem precisar de senha.
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#7F9691]" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMode("password");
                    setError(null);
                    setInfo(null);
                  }}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#6EB6AE] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Voltar para login com senha
                </button>

                <h2 className="text-2xl font-bold tracking-tight text-[#F1F5F4]">
                  Entrar com código
                </h2>
                <p className="mt-1 text-xs text-[#7F9691]">
                  Acesso rápido para moradores cadastrados pelo Administrador.
                </p>

                <form
                  onSubmit={codeSent ? handleVerifyCode : handleRequestCode}
                  className="mt-6 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="resident-email"
                      className="mb-1.5 block text-xs font-medium text-[#DCE6E4]"
                    >
                      E-mail cadastrado
                    </label>
                    <input
                      id="resident-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@exemplo.com"
                      className="w-full rounded-lg border border-[#223330] bg-[#111B19] px-3.5 py-2.5 text-sm text-[#F1F5F4] placeholder:text-[#5F7570] focus:border-[#6EB6AE] focus:outline-none"
                    />
                  </div>

                  {codeSent && (
                    <div>
                      <label
                        htmlFor="resident-code"
                        className="mb-1.5 block text-xs font-medium text-[#DCE6E4]"
                      >
                        Código de 6 dígitos
                      </label>
                      <input
                        id="resident-code"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="000000"
                        className="w-full rounded-lg border border-[#223330] bg-[#111B19] px-3.5 py-2.5 font-mono text-base tracking-widest text-[#F1F5F4] placeholder:text-[#5F7570] focus:border-[#6EB6AE] focus:outline-none"
                      />
                    </div>
                  )}

                  {error && (
                    <p
                      role="alert"
                      className="rounded-lg border border-[#5B252B] bg-[#2E171B] px-3.5 py-2.5 text-xs font-medium text-[#FCA5A5]"
                    >
                      {error}
                    </p>
                  )}

                  {info && (
                    <p className="rounded-lg border border-[#1E443E] bg-[#112623] px-3.5 py-2.5 text-xs text-[#99F6E4]">
                      {info}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-[#6EB6AE] px-4 py-2.5 text-sm font-semibold text-[#071A17] transition hover:bg-[#5EC4B8] disabled:opacity-60"
                  >
                    {submitting
                      ? "Processando..."
                      : codeSent
                        ? "Confirmar código e entrar"
                        : "Enviar código por e-mail"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
