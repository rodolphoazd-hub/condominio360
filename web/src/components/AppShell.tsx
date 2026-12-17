"use client";

import { useAuth } from "@/lib/auth-context";
import { ROLE_LABELS, type RoleName } from "@/lib/types";
import {
  Bell,
  Building2,
  CalendarDays,
  FileText,
  Grid3x3,
  LayoutDashboard,
  Menu,
  MessageSquare,
  ShieldCheck,
  UserCircle2,
  WifiOff,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const baseNavItems = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { href: "/comunicacao", label: "Comunicação", icon: MessageSquare },
  { href: "/chamados", label: "Chamados", icon: Bell },
  { href: "/reservas", label: "Reservas", icon: CalendarDays },
  { href: "/documentos", label: "Documentos", icon: FileText },
  { href: "/manutencao", label: "Manutenção", icon: Wrench },
];

export function AppShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    loading,
    isOffline,
    isAdministrador,
    canSwitchCondominium,
    canManageMatrix,
    selectedCondominiumId,
    setSelectedCondominiumId,
    toast,
  } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--ink2)]">
        Carregando contexto do Condo360...
      </div>
    );
  }

  const primaryRole =
    ROLE_LABELS[(user.roles[0] as RoleName) ?? "morador"] ?? "Usuário";

  const navItems = [
    ...baseNavItems,
    ...(canManageMatrix
      ? [{ href: "/matriz", label: "Matriz do Condomínio", icon: Grid3x3 }]
      : []),
    ...(isAdministrador
      ? [{ href: "/usuarios", label: "Usuários e Perfis", icon: ShieldCheck }]
      : []),
    { href: "/perfil", label: "Meu perfil", icon: UserCircle2 },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--nav)] p-5 text-white">
      <div>
        <div className="mb-8 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-semibold tracking-tight">Condo360</span>
              <span className="block text-[11px] text-white/70">Gestão Operacional</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Fechar menu"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Navegação principal" className="space-y-1">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[var(--accent)] text-white shadow-xs"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/15 pt-4">
        <div className="rounded-xl bg-white/10 p-3 text-xs text-white/85">
          <p className="font-semibold text-white">{user.name}</p>
          <p className="mt-0.5 text-white/75">{primaryRole}</p>
          {user.condominium && (
            <p className="mt-1 text-[11px] text-white/70">
              {user.condominium.name}
              {user.unit ? ` · ${user.unit.code}` : ""}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[252px] shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile/Tablet Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-[#102D45]/50 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="w-[260px] max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--paper)] px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu de navegação"
              className="rounded-lg border border-[var(--line)] p-2 text-[var(--ink)] hover:bg-[var(--bg)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">
                Condo360 / {title}
              </p>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--ink)] sm:text-2xl">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canSwitchCondominium ? (
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink2)]">
                <span className="hidden sm:inline">Condomínio:</span>
                <select
                  aria-label="Selecionar condomínio"
                  value={selectedCondominiumId ?? ""}
                  onChange={(e) =>
                    setSelectedCondominiumId(e.target.value ? Number(e.target.value) : null)
                  }
                  className="rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="">Todos os condomínios</option>
                  {user.condominiums.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              user.condominium && (
                <span className="rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--accent)]">
                  {user.condominium.name}
                </span>
              )
            )}

            <Link
              href="/comunicacao"
              className="rounded-xl border border-[var(--line)] px-3 py-2 text-xs font-medium text-[var(--ink2)] hover:bg-[var(--bg)]"
            >
              Avisos
            </Link>
          </div>
        </header>

        {isOffline && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b border-[var(--amber)]/30 bg-[#FEF6E7] px-6 py-2.5 text-xs font-medium text-[#8C5A0B]"
          >
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>
              Você está offline. Leitura em cache permitida; alterações estão temporariamente desabilitadas.
            </span>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {(subtitle || action) && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              {subtitle && <p className="text-sm text-[var(--ink2)]">{subtitle}</p>}
              {action && <div>{action}</div>}
            </div>
          )}
          {children}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 bottom-4 left-4 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg sm:left-auto sm:min-w-[280px] ${
            toast.kind === "success" ? "bg-[var(--green)]" : "bg-[var(--red)]"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
