"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ROLE_LABELS, type RoleName } from "@/lib/types";
import axios from "axios";
import {
  Camera,
  CheckCircle2,
  LogOut,
  Mail,
  ShieldOff,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

const MAX_RAW_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_AVATAR_DIMENSION = 640;

async function optimizeAvatarFile(file: File): Promise<File> {
  if (typeof window === "undefined") return file;

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;

      if (width > MAX_AVATAR_DIMENSION || height > MAX_AVATAR_DIMENSION) {
        const scale = Math.min(MAX_AVATAR_DIMENSION / width, MAX_AVATAR_DIMENSION / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      const outputMime = file.type === "image/png" ? "image/webp" : "image/jpeg";
      const outputExt = outputMime === "image/webp" ? "webp" : "jpg";

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          resolve(new File([blob], `avatar.${outputExt}`, { type: outputMime }));
        },
        outputMime,
        0.86,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export default function PerfilPage() {
  const router = useRouter();
  const { user, isOffline, logout, notify, refreshUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [twoFactorModal, setTwoFactorModal] = useState<"app" | "email" | null>(null);
  const [totpSecret, setTotpSecret] = useState("");
  const [otpauthUrl, setOtpauthUrl] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [busy2fa, setBusy2fa] = useState(false);

  async function handleLogout() {
    await logout();
    notify("success", "Sessão encerrada.");
    router.replace("/login");
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_RAW_PHOTO_BYTES) {
      notify("error", "A imagem deve ter no máximo 10 MB.");
      event.target.value = "";
      return;
    }

    setUploadingPhoto(true);
    try {
      const optimizedFile = await optimizeAvatarFile(file);
      const formData = new FormData();
      formData.append("photo", optimizedFile);

      await api.post("/profile/photo", formData);
      await refreshUser();
      notify("success", "Foto de perfil atualizada.");
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível enviar a foto. Use JPG, PNG ou WEBP de até 10 MB.";
      notify("error", msg);
    } finally {
      setUploadingPhoto(false);
      event.target.value = "";
    }
  }

  async function handleRemovePhoto() {
    setUploadingPhoto(true);
    try {
      await api.delete("/profile/photo");
      await refreshUser();
      notify("success", "Foto removida.");
    } catch {
      notify("error", "Não foi possível remover a foto.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleStartApp2FA() {
    setBusy2fa(true);
    try {
      const res = await api.post<{ secret: string; otpauth_url: string }>(
        "/profile/two-factor/app/setup",
      );
      setTotpSecret(res.data.secret);
      setOtpauthUrl(res.data.otpauth_url);
      setVerificationCode("");
      setTwoFactorModal("app");
    } catch {
      notify("error", "Não foi possível iniciar a configuração do aplicativo.");
    } finally {
      setBusy2fa(false);
    }
  }

  async function handleStartEmail2FA() {
    setBusy2fa(true);
    try {
      const res = await api.post<{ message: string }>("/profile/two-factor/email/setup");
      setVerificationCode("");
      setTwoFactorModal("email");
      notify("success", res.data.message);
    } catch {
      notify("error", "Não foi possível enviar o código por e-mail.");
    } finally {
      setBusy2fa(false);
    }
  }

  async function handleConfirm2FA(event: FormEvent) {
    event.preventDefault();
    if (!twoFactorModal) return;

    setBusy2fa(true);
    try {
      const endpoint =
        twoFactorModal === "app"
          ? "/profile/two-factor/app/confirm"
          : "/profile/two-factor/email/confirm";
      const res = await api.post<{ message: string }>(endpoint, {
        code: verificationCode.trim(),
      });
      await refreshUser();
      setTwoFactorModal(null);
      setVerificationCode("");
      notify("success", res.data.message);
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Código inválido.";
      notify("error", msg);
    } finally {
      setBusy2fa(false);
    }
  }

  async function handleDisable2FA() {
    if (!window.confirm("Deseja desativar a autenticação em duas etapas?")) return;
    setBusy2fa(true);
    try {
      await api.delete("/profile/two-factor");
      await refreshUser();
      notify("success", "Autenticação em duas etapas desativada.");
    } catch {
      notify("error", "Não foi possível desativar duas etapas.");
    } finally {
      setBusy2fa(false);
    }
  }

  const userInitial = user?.name.trim()[0]?.toUpperCase() || "U";
  const roleDisplay =
    user?.roles.map((r) => ROLE_LABELS[r as RoleName] ?? r).join(", ") ?? "";
  const twoFactorEnabled = Boolean(user?.two_factor?.enabled);
  const twoFactorMethodLabel =
    user?.two_factor?.method === "app"
      ? "Aplicativo autenticador (TOTP)"
      : user?.two_factor?.method === "email"
        ? "Código por e-mail"
        : "—";

  return (
    <AppShell title="Minha conta e segurança">
      {user && (
        <div className="space-y-5">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)]">
              Minha conta e segurança
            </h1>
            <p className="mt-1 text-xs text-[var(--muted)]">
              O seu acesso ao Condo360, igual em todos os condomínios em que você atua.
            </p>
          </div>

          {/* Card 1: Foto */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="border-b border-[var(--line)] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[var(--ink)]">Foto</h2>
            </div>

            <div className="flex flex-wrap items-center gap-5 p-5">
              {user.avatar_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="h-16 w-16 rounded-full object-cover ring-2 ring-[var(--accent-soft)]"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xl font-bold text-[var(--accent)]">
                  {userInitial}
                </div>
              )}

              <div className="space-y-2.5">
                <p className="text-xs text-[var(--muted)]">
                  JPG, PNG ou WEBP de até 10 MB (otimizada automaticamente). Aparece no menu do
                  topo. Sem foto, mostramos as suas iniciais.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isOffline || uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    {uploadingPhoto ? "Enviando..." : "Enviar foto"}
                  </button>

                  {user.avatar_url && (
                    <button
                      type="button"
                      disabled={isOffline || uploadingPhoto}
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/30 px-3 py-2 text-xs font-medium text-[var(--red)] hover:bg-[#FEF2F2] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remover foto
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Bottom 2-column Grid: Conta + Duas etapas */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Conta */}
            <section className="flex flex-col justify-between rounded-xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-4">
              <div>
                <div className="border-b border-[var(--line)] px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-[var(--ink)]">Conta</h2>
                </div>

                <dl className="space-y-3.5 p-5 text-xs">
                  <div>
                    <dt className="text-[var(--muted)]">Nome</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink)]">{user.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">E-mail</dt>
                    <dd className="mt-0.5 font-semibold break-all text-[var(--ink)]">
                      {user.email}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Acessos</dt>
                    <dd className="mt-0.5 font-medium text-[var(--ink2)]">
                      {roleDisplay}
                      {user.condominium ? ` · ${user.condominium.name}` : " · Acesso global"}
                      {user.unit ? ` · ${user.unit.code}` : ""}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="border-t border-[var(--line)] px-5 py-3.5">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--red)] hover:underline"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sair / trocar perfil
                </button>
              </div>
            </section>

            {/* Duas etapas */}
            <section className="rounded-xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-8">
              <div className="border-b border-[var(--line)] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[var(--ink)]">Duas etapas</h2>
              </div>

              <div className="space-y-5 p-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  {twoFactorEnabled ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Ativadas
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--track)] px-2.5 py-1 text-xs font-semibold text-[var(--ink2)]">
                      <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Desativadas
                    </span>
                  )}
                  <span className="text-xs text-[var(--muted)]">Opcional para o seu acesso.</span>
                </div>

                <div className="flex items-center gap-12 text-xs">
                  <span className="text-[var(--muted)]">Método</span>
                  <span className="font-semibold text-[var(--ink)]">{twoFactorMethodLabel}</span>
                </div>

                {!twoFactorEnabled ? (
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={isOffline || busy2fa}
                      onClick={handleStartApp2FA}
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95 disabled:opacity-50"
                    >
                      <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                      Ativar com aplicativo (recomendado)
                    </button>

                    <button
                      type="button"
                      disabled={isOffline || busy2fa}
                      onClick={handleStartEmail2FA}
                      className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] px-4 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Usar código por e-mail
                    </button>
                  </div>
                ) : (
                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={isOffline || busy2fa}
                      onClick={handleDisable2FA}
                      className="inline-flex items-center gap-2 rounded-lg border border-[var(--red)]/30 px-4 py-2 text-xs font-semibold text-[var(--red)] hover:bg-[#FEF2F2] disabled:opacity-50"
                    >
                      <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Desativar duas etapas
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      <Modal
        open={twoFactorModal !== null}
        title={
          twoFactorModal === "app"
            ? "Ativar autenticador (TOTP)"
            : "Confirmar código por e-mail"
        }
        onClose={() => setTwoFactorModal(null)}
      >
        <form onSubmit={handleConfirm2FA} className="space-y-4">
          {twoFactorModal === "app" ? (
            <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3.5 text-xs">
              <p className="text-[var(--ink2)]">
                Adicione a chave abaixo no seu aplicativo autenticador (Google Authenticator, Authy
                ou 1Password) e informe o código de 6 dígitos gerado:
              </p>
              <p className="rounded-lg bg-white px-3 py-2 font-mono text-xs font-semibold break-all text-[var(--ink)]">
                {totpSecret}
              </p>
              {otpauthUrl && (
                <p className="truncate text-[10px] text-[var(--muted)]" title={otpauthUrl}>
                  URI: {otpauthUrl}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[var(--ink2)]">
              Informe o código de 6 dígitos enviado para <strong>{user?.email}</strong>.
            </p>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Código de 6 dígitos
            </label>
            <input
              required
              inputMode="numeric"
              maxLength={6}
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="000000"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-base tracking-widest text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTwoFactorModal(null)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-xs font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy2fa}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {busy2fa ? "Validando..." : "Confirmar ativação"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
