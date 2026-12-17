"use client";

import { useAuth } from "@/lib/auth-context";
import { ROLE_LABELS, type RoleName } from "@/lib/types";
import {
  Bell,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Folder,
  Grid3x3,
  LayoutGrid,
  Megaphone,
  Menu,
  MessageSquareText,
  ShieldCheck,
  User,
  WifiOff,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
}

const mainNavItems: NavItem[] = [
  { href: "/dashboard", label: "Visão geral", icon: LayoutGrid },
  { href: "/comunicacao", label: "Comunicação", icon: Megaphone, permission: "announcements.view" },
  { href: "/chamados", label: "Chamados", icon: MessageSquareText, permission: "tickets.view" },
  { href: "/reservas", label: "Reservas", icon: CalendarDays, permission: "reservations.view" },
  { href: "/documentos", label: "Documentos", icon: Folder, permission: "documents.view" },
  { href: "/manutencao", label: "Manutenção", icon: Wrench, permission: "maintenance.view" },
];

const SIDEBAR_STORAGE_KEY = "condo360_sidebar_collapsed";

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
    hasPermission,
    selectedCondominiumId,
    setSelectedCondominiumId,
    toast,
  } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  });

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      }
      return next;
    });
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-sm text-[var(--ink2)]">
        Carregando contexto do Condo360...
      </div>
    );
  }

  const currentUser = user;

  const primaryRole =
    ROLE_LABELS[(currentUser.roles[0] as RoleName) ?? "morador"] ?? "Usuário";

  const visibleMainNavItems = mainNavItems.filter(
    (item) => !item.permission || hasPermission(item.permission),
  );

  const adminNavItems: NavItem[] = [
    ...(canManageMatrix
      ? [{ href: "/matriz", label: "Matriz do Condomínio", icon: Grid3x3 }]
      : []),
    ...(isAdministrador
      ? [{ href: "/usuarios", label: "Usuários e Perfis", icon: ShieldCheck }]
      : []),
  ];

  const accountNavItems: NavItem[] = [
    { href: "/perfil", label: "Meu perfil", icon: User },
  ];

  const userInitials = currentUser.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  function renderNavGroup(
    sectionLabel: string,
    items: NavItem[],
    isIconOnly: boolean,
  ) {
    if (items.length === 0) return null;

    return (
      <div className="space-y-1.5">
        {isIconOnly ? (
          <div className="mx-2 my-2.5 border-t border-white/10" aria-hidden="true" />
        ) : (
          <p className="px-3 pt-3 pb-1 text-[10px] font-semibold tracking-[0.14em] text-[#7FA0B8] uppercase">
            {sectionLabel}
          </p>
        )}

        <div className="space-y-0.5">
          {items.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                title={isIconOnly ? label : undefined}
                aria-label={label}
                onClick={() => setDrawerOpen(false)}
                className={`group relative flex items-center rounded-xl transition-all duration-150 ${
                  isIconOnly
                    ? "justify-center px-0 py-2"
                    : "gap-3 px-3.5 py-2 text-[13px]"
                } ${
                  active
                    ? "bg-[#1C4D61] font-semibold text-white shadow-[inset_3.5px_0_0_0_#5CE1CC]"
                    : "font-medium text-[#B9CEE0] hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    active
                      ? "text-white"
                      : "text-[#9AB6CC] group-hover:text-white"
                  }`}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                {!isIconOnly && <span className="truncate">{label}</span>}
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  function renderSidebar(isIconOnly: boolean, isMobileDrawer: boolean) {
    return (
      <div
        className={`flex min-h-full flex-col justify-between bg-[#0F2940] text-white transition-all duration-200 ${
          isIconOnly ? "px-3 py-4" : "px-4 py-5"
        }`}
      >
        <div>
          {/* Brand Header */}
          <div
            className={`mb-4 flex items-center ${
              isIconOnly ? "justify-center" : "justify-between px-1"
            }`}
          >
            <Link
              href="/dashboard"
              title={isIconOnly ? "Condo360 — Gestão Inteligente" : undefined}
              className="flex items-center gap-3.5"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#19445B] text-[#5CE1CC] ring-1 ring-white/5">
                <Building2 className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              {!isIconOnly && (
                <span className="min-w-0">
                  <span className="block text-[18px] leading-tight font-bold tracking-tight text-white">
                    Condo360
                  </span>
                  <span className="mt-0.5 block text-[9px] font-medium tracking-[0.12em] text-[#9BB4C8] uppercase">
                    Gestão Inteligente
                  </span>
                </span>
              )}
            </Link>

            {isMobileDrawer && (
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="rounded-xl p-1.5 text-[#9BB4C8] hover:bg-white/10 hover:text-white lg:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Navigation Sections */}
          <nav aria-label="Navegação principal" className="mt-2">
            {renderNavGroup("Painel de controle", visibleMainNavItems, isIconOnly)}
            {renderNavGroup("Administração", adminNavItems, isIconOnly)}
            {renderNavGroup("Conta", accountNavItems, isIconOnly)}
          </nav>
        </div>

        {/* Bottom Controls + User Card */}
        <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
          {!isMobileDrawer && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={isIconOnly ? "Expandir menu lateral" : "Recolher menu lateral"}
              title={isIconOnly ? "Expandir menu" : "Recolher menu"}
              className={`flex w-full items-center rounded-xl border border-white/10 bg-white/[0.04] text-xs font-medium text-[#B9CEE0] transition hover:bg-white/10 hover:text-white ${
                isIconOnly ? "justify-center p-2.5" : "justify-between px-3.5 py-2.5"
              }`}
            >
              {!isIconOnly && <span>Recolher menu</span>}
              {isIconOnly ? (
                <ChevronRight className="h-4 w-4 shrink-0 text-[#5CE1CC]" />
              ) : (
                <ChevronLeft className="h-4 w-4 shrink-0 text-[#5CE1CC]" />
              )}
            </button>
          )}

          {isIconOnly ? (
            <Link
              href="/perfil"
              title={`${currentUser.name} (${primaryRole})`}
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#19445B] text-xs font-semibold text-[#5CE1CC] ring-1 ring-white/10 hover:bg-[#1C4D61]"
            >
              {userInitials || "U"}
            </Link>
          ) : (
            <div className="rounded-xl bg-white/[0.06] p-3 text-xs text-white/85">
              <p className="truncate font-semibold text-white">{currentUser.name}</p>
              <p className="mt-0.5 truncate text-[#9BB4C8]">{primaryRole}</p>
              {currentUser.condominium && (
                <p className="mt-1 truncate text-[11px] text-[#7FA0B8]">
                  {currentUser.condominium.name}
                  {currentUser.unit ? ` · ${currentUser.unit.code}` : ""}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop Sidebar */}
      <aside
        data-collapsed={collapsed ? "true" : "false"}
        className={`hidden shrink-0 bg-[#0F2940] transition-[width] duration-200 lg:block ${
          collapsed ? "w-[80px]" : "w-[264px]"
        }`}
      >
        <div className="sticky top-0 h-dvh overflow-y-auto bg-[#0F2940]">
          {renderSidebar(collapsed, false)}
        </div>
      </aside>

      {/* Mobile/Tablet Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-[#0F2940]/60 backdrop-blur-[1px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="h-dvh w-[264px] max-w-[85vw] overflow-y-auto bg-[#0F2940]">
            {renderSidebar(false, true)}
          </aside>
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
              <p className="text-[11px] font-semibold tracking-[0.12em] text-[var(--muted)] uppercase">
                Condo360 / Plataforma
              </p>
              <h1 className="text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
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
              aria-label="Ver avisos e comunicados"
              title="Avisos e comunicados"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--ink2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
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
