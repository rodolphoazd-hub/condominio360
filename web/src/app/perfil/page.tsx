"use client";

import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth-context";
import { ROLE_LABELS, type RoleName } from "@/lib/types";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export default function PerfilPage() {
  const router = useRouter();
  const { user, logout, notify } = useAuth();

  async function handleLogout() {
    await logout();
    notify("success", "Sessão encerrada.");
    router.replace("/login");
  }

  return (
    <AppShell
      title="Meu perfil"
      subtitle="Contexto de acesso autenticado via Laravel Sanctum e Spatie Permission."
    >
      {user && (
        <div className="max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs">
          <dl className="divide-y divide-[var(--line)] text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-[var(--muted)]">Nome</dt>
              <dd className="font-medium text-[var(--ink)]">{user.name}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-[var(--muted)]">E-mail</dt>
              <dd className="font-medium text-[var(--ink)]">{user.email}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-[var(--muted)]">Papel (RBAC)</dt>
              <dd className="font-medium text-[var(--ink)]">
                {user.roles.map((r) => ROLE_LABELS[r as RoleName] ?? r).join(", ")}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-[var(--muted)]">Condomínio</dt>
              <dd className="font-medium text-[var(--ink)]">
                {user.condominium ? user.condominium.name : "Todos os administrados"}
              </dd>
            </div>
            {user.unit && (
              <div className="flex justify-between py-3">
                <dt className="text-[var(--muted)]">Unidade</dt>
                <dd className="font-medium text-[var(--ink)]">{user.unit.code}</dd>
              </div>
            )}
          </dl>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--red)]/30 px-4 py-2 text-sm font-medium text-[var(--red)] hover:bg-[#FCECEE]"
            >
              <LogOut className="h-4 w-4" />
              Sair / trocar perfil
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
