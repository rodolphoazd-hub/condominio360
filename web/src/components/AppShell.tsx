"use client";

import { useAuth } from "@/lib/auth-context";
import { ROLE_LABELS, type RoleName } from "@/lib/types";
import {
  Bell,
  Bookmark,
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Grid3x3,
  LayoutGrid,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareText,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  User,
  UserCog,
  Users,
  Wallet,
  WifiOff,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

interface NavLeaf {
  href: string;
  label: string;
  icon?: LucideIcon;
  permission?: string;
}

interface NavSubGroup {
  key: string;
  label: string;
  icon: LucideIcon;
  items: NavLeaf[];
}

interface NavGroup {
  key: string;
  label: string;
  icon: LucideIcon;
  items: NavLeaf[];
  subgroups?: NavSubGroup[];
}

type ThemeMode = "light" | "dark" | "system";

const SIDEBAR_STORAGE_KEY = "condo360_sidebar_collapsed";
const THEME_STORAGE_KEY = "condo360_theme";
const SHORTCUTS_STORAGE_KEY = "condo360_shortcuts";
const RECENT_STORAGE_KEY = "condo360_recent_screens";
const FAVORITES_STORAGE_KEY = "condo360_menu_favorites";
const OPEN_GROUP_STORAGE_KEY = "condo360_open_group";
const OPEN_SUBGROUP_STORAGE_KEY = "condo360_open_subgroup";

const ROUTE_TO_GROUP: Record<string, { group: string; subgroup?: string }> = {
  "/matriz": { group: "cadastros" },
  "/usuarios": { group: "cadastros" },
  "/documentos": { group: "cadastros", subgroup: "mais_cadastros" },
  "/comunicacao": { group: "convivencia" },
  "/reservas": { group: "convivencia" },
  "/chamados": { group: "operacao" },
  "/manutencao": { group: "operacao" },
  "/perfil": { group: "sistema" },
};

interface ScreenMeta {
  href: string;
  label: string;
  category: string;
  icon: LucideIcon;
}

const SCREEN_CATALOG: Record<string, ScreenMeta> = {
  "/dashboard": { href: "/dashboard", label: "Painel", category: "Visão geral", icon: LayoutGrid },
  "/comunicacao": { href: "/comunicacao", label: "Comunicação", category: "Convivência", icon: Megaphone },
  "/chamados": { href: "/chamados", label: "Chamados", category: "Operação", icon: MessageSquareText },
  "/reservas": { href: "/reservas", label: "Reservas", category: "Convivência", icon: CalendarDays },
  "/documentos": { href: "/documentos", label: "Documentos", category: "Cadastros", icon: Folder },
  "/manutencao": { href: "/manutencao", label: "Manutenção", category: "Operação", icon: Wrench },
  "/matriz": { href: "/matriz", label: "Matriz do Condomínio", category: "Cadastros", icon: Grid3x3 },
  "/usuarios": { href: "/usuarios", label: "Usuários e Perfis", category: "Cadastros", icon: ShieldCheck },
  "/perfil": { href: "/perfil", label: "Minha conta", category: "Sistema", icon: User },
};

function readStoredPaths(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function recordRecentPath(path: string): string[] {
  if (typeof window === "undefined" || !SCREEN_CATALOG[path]) {
    return readStoredPaths(RECENT_STORAGE_KEY);
  }
  const existing = readStoredPaths(RECENT_STORAGE_KEY).filter((p) => p !== path);
  const next = [path, ...existing].slice(0, 6);
  window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  return next;
}

function applyTheme(mode: ThemeMode) {
  if (typeof window === "undefined") return;
  const prefersDark =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const shouldBeDark = mode === "dark" || (mode === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", shouldBeDark);
}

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
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const shortcutsMenuRef = useRef<HTMLDivElement | null>(null);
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
    logout,
    notify,
    toast,
  } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [shortcuts, setShortcuts] = useState<string[]>(() =>
    readStoredPaths(SHORTCUTS_STORAGE_KEY),
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStoredPaths(FAVORITES_STORAGE_KEY),
  );
  const [recentPaths, setRecentPaths] = useState<string[]>(() => recordRecentPath(pathname));
  const [menuSearch, setMenuSearch] = useState("");
  const [openGroup, setOpenGroup] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const saved = window.sessionStorage.getItem(OPEN_GROUP_STORAGE_KEY);
      if (saved !== null) return saved || null;
    }
    return ROUTE_TO_GROUP[pathname]?.group ?? null;
  });
  const [openSubgroup, setOpenSubgroup] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const saved = window.sessionStorage.getItem(OPEN_SUBGROUP_STORAGE_KEY);
      if (saved !== null) return saved || null;
    }
    return ROUTE_TO_GROUP[pathname]?.subgroup ?? null;
  });
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === "undefined") return "light";
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light" || saved === "system") return saved;
    return "light";
  });

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => applyTheme("system");
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [theme]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (collapsed) {
          setCollapsed(false);
          window.localStorage.setItem(SIDEBAR_STORAGE_KEY, "0");
        }
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
      } else if (event.key === "Escape") {
        setUserMenuOpen(false);
        setShortcutsOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [collapsed]);

  useEffect(() => {
    if (!userMenuOpen && !shortcutsOpen) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
      if (shortcutsMenuRef.current && !shortcutsMenuRef.current.contains(target)) {
        setShortcutsOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [userMenuOpen, shortcutsOpen]);

  function toggleShortcut(href: string) {
    setShortcuts((prev) => {
      const next = prev.includes(href)
        ? prev.filter((item) => item !== href)
        : [href, ...prev];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SHORTCUTS_STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }

  function toggleFavorite(href: string) {
    setFavorites((prev) => {
      const next = prev.includes(href)
        ? prev.filter((item) => item !== href)
        : [...prev, href];
      if (typeof window !== "undefined") {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      }
      return next;
    });
  }

  function handleOpenShortcuts() {
    setRecentPaths(recordRecentPath(pathname));
    setUserMenuOpen(false);
    setShortcutsOpen((prev) => !prev);
  }

  function handleSelectTheme(next: ThemeMode) {
    setTheme(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    }
    applyTheme(next);
  }

  async function handleLogout() {
    setUserMenuOpen(false);
    await logout();
    notify("success", "Sessão encerrada.");
    router.replace("/login");
  }

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      }
      return next;
    });
  }

  function toggleGroup(key: string) {
    setOpenGroup((prev) => {
      const next = prev === key ? null : key;
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(OPEN_GROUP_STORAGE_KEY, next ?? "");
      }
      return next;
    });
  }

  function toggleSubgroup(key: string) {
    setOpenSubgroup((prev) => {
      const next = prev === key ? null : key;
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(OPEN_SUBGROUP_STORAGE_KEY, next ?? "");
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

  const topItems: NavLeaf[] = [
    { href: "/dashboard", label: "Painel", icon: LayoutGrid },
  ];

  const allGroups: NavGroup[] = [
    {
      key: "cadastros",
      label: "Cadastros",
      icon: Building2,
      items: [
        ...(canManageMatrix
          ? [{ href: "/matriz", label: "Unidades e Matriz", icon: Grid3x3 }]
          : []),
        ...(isAdministrador
          ? [{ href: "/usuarios", label: "Pessoas e Perfis", icon: ShieldCheck }]
          : []),
      ],
      subgroups: [
        {
          key: "mais_cadastros",
          label: "Mais cadastros",
          icon: FolderOpen,
          items: [
            { href: "/documentos", label: "Documentos", permission: "documents.view" },
            ...(canManageMatrix ? [{ href: "/matriz", label: "Áreas comuns" }] : []),
          ],
        },
      ],
    },
    {
      key: "convivencia",
      label: "Convivência",
      icon: Users,
      items: [
        { href: "/comunicacao", label: "Comunicação", icon: Megaphone, permission: "announcements.view" },
        { href: "/reservas", label: "Reservas", icon: CalendarDays, permission: "reservations.view" },
      ],
    },
    {
      key: "operacao",
      label: "Operação",
      icon: Wrench,
      items: [
        { href: "/chamados", label: "Chamados", icon: MessageSquareText, permission: "tickets.view" },
        { href: "/manutencao", label: "Manutenção", icon: Wrench, permission: "maintenance.view" },
      ],
    },
    {
      key: "sistema",
      label: "Sistema",
      icon: Settings,
      items: [{ href: "/perfil", label: "Meu perfil", icon: User }],
    },
  ];

  const q = menuSearch.trim().toLowerCase();

  function filterLeaf(leaf: NavLeaf): boolean {
    if (leaf.permission && !hasPermission(leaf.permission)) return false;
    if (q && !leaf.label.toLowerCase().includes(q)) return false;
    return true;
  }

  const visibleGroups = allGroups
    .map((group) => {
      const items = group.items.filter(filterLeaf);
      const subgroups = (group.subgroups ?? [])
        .map((sub) => ({
          ...sub,
          items: sub.items.filter(filterLeaf),
        }))
        .filter((sub) => sub.items.length > 0);
      return { ...group, items, subgroups };
    })
    .filter((group) => group.items.length > 0 || (group.subgroups?.length ?? 0) > 0);

  const iconOnlyItems: Array<{ href: string; label: string; icon: LucideIcon }> = [
    { href: "/dashboard", label: "Painel", icon: LayoutGrid },
    ...(hasPermission("announcements.view")
      ? [{ href: "/comunicacao", label: "Comunicação", icon: Megaphone }]
      : []),
    ...(hasPermission("tickets.view")
      ? [{ href: "/chamados", label: "Chamados", icon: MessageSquareText }]
      : []),
    ...(hasPermission("reservations.view")
      ? [{ href: "/reservas", label: "Reservas", icon: CalendarDays }]
      : []),
    ...(hasPermission("documents.view")
      ? [{ href: "/documentos", label: "Documentos", icon: Folder }]
      : []),
    ...(hasPermission("maintenance.view")
      ? [{ href: "/manutencao", label: "Manutenção", icon: Wrench }]
      : []),
    ...(canManageMatrix
      ? [{ href: "/matriz", label: "Matriz do Condomínio", icon: Grid3x3 }]
      : []),
    ...(isAdministrador
      ? [{ href: "/usuarios", label: "Usuários e Perfis", icon: ShieldCheck }]
      : []),
    { href: "/perfil", label: "Meu perfil", icon: User },
  ];

  const favoriteItems = favorites
    .map((href) => SCREEN_CATALOG[href])
    .filter((meta): meta is ScreenMeta => {
      if (!meta) return false;
      if (meta.href === "/matriz") return canManageMatrix;
      if (meta.href === "/usuarios") return isAdministrador;
      if (meta.href === "/comunicacao") return hasPermission("announcements.view");
      if (meta.href === "/chamados") return hasPermission("tickets.view");
      if (meta.href === "/reservas") return hasPermission("reservations.view");
      if (meta.href === "/documentos") return hasPermission("documents.view");
      if (meta.href === "/manutencao") return hasPermission("maintenance.view");
      return true;
    });

  const userInitial = currentUser.name.trim()[0]?.toUpperCase() || "U";

  const activeCondoName = canSwitchCondominium
    ? (currentUser.condominiums.find((c) => c.id === selectedCondominiumId)?.name ??
      "Todos os condomínios")
    : (currentUser.condominium?.name ?? "Condo360");

  function renderSidebar(isIconOnly: boolean, isMobileDrawer: boolean) {
    return (
      <div
        className={`flex min-h-full flex-col justify-between bg-[var(--nav)] text-[var(--nav-ink)] transition-all duration-200 ${
          isIconOnly ? "px-2.5 py-4" : "px-3.5 py-4"
        }`}
      >
        <div>
          {/* Brand Row */}
          <div
            className={`mb-4 flex items-center ${
              isIconOnly ? "justify-center" : "justify-between px-1"
            }`}
          >
            <Link
              href="/dashboard"
              title={isIconOnly ? "Condo360 — Gestão Inteligente" : undefined}
              className="flex items-center gap-3"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#19445B] text-[var(--nav-active-accent)] ring-1 ring-white/10">
                <Building2 className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              {!isIconOnly && (
                <span className="min-w-0">
                  <span className="block text-[18px] leading-tight font-bold tracking-tight text-white">
                    Condo360
                  </span>
                  <span className="mt-0.5 block text-[9.5px] font-medium tracking-[0.12em] text-[var(--nav-muted)] uppercase">
                    Gestão Inteligente
                  </span>
                </span>
              )}
            </Link>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="rounded-lg p-1.5 text-[var(--nav-muted)] hover:bg-[var(--nav-hover)] hover:text-white lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              !isIconOnly && (
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  aria-label="Recolher menu lateral"
                  title="Recolher menu"
                  className="rounded-lg p-1.5 text-[var(--nav-muted)] transition hover:bg-[var(--nav-hover)] hover:text-white"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {/* Search input */}
          {!isIconOnly && (
            <div className="relative mb-3.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--nav-muted)]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Buscar no menu"
                className="w-full rounded-lg border border-[var(--nav-border)] bg-[var(--nav-input-bg)] py-1.5 pr-11 pl-8 text-xs text-white placeholder:text-[var(--nav-muted)] focus:border-[var(--nav-active-accent)] focus:outline-none"
              />
              <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-[var(--nav-border)] bg-[var(--nav)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--nav-muted)]">
                Ctrl K
              </span>
            </div>
          )}

          {/* Navigation */}
          <nav aria-label="Navegação principal" className="space-y-1">
            {isIconOnly ? (
              <div className="space-y-1">
                {iconOnlyItems.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      title={label}
                      aria-label={label}
                      className={`flex items-center justify-center rounded-xl p-2.5 transition ${
                        active
                          ? "bg-[var(--nav-active-bg)] text-white shadow-[inset_3px_0_0_0_var(--nav-active-accent)]"
                          : "text-[var(--nav-ink2)] hover:bg-[var(--nav-hover)] hover:text-white"
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            ) : (
              <>
                <p className="px-2.5 pt-1 pb-1 text-[10px] font-semibold tracking-[0.14em] text-[var(--nav-muted)] uppercase">
                  Painel de controle
                </p>

                {topItems.map(({ href, label, icon: Icon }) => {
                  const active = pathname === href;
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition ${
                        active
                          ? "bg-[var(--nav-active-bg)] font-semibold text-white shadow-[inset_3px_0_0_0_var(--nav-active-accent)]"
                          : "font-medium text-[var(--nav-ink2)] hover:bg-[var(--nav-hover)] hover:text-white"
                      }`}
                    >
                      {Icon && <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />}
                      <span>{label}</span>
                    </Link>
                  );
                })}

                {/* FAVORITOS Section */}
                {favoriteItems.length > 0 ? (
                  <div className="pt-2.5 pb-1">
                    <p className="flex items-center gap-1.5 px-2.5 pb-1 text-[10px] font-semibold tracking-[0.14em] text-[var(--nav-muted)] uppercase">
                      <Star className="h-3 w-3" aria-hidden="true" />
                      <span>Favoritos</span>
                    </p>
                    <div className="space-y-0.5">
                      {favoriteItems.map((fav) => {
                        const FavIcon = fav.icon;
                        const active = pathname === fav.href;
                        return (
                          <div
                            key={`fav-${fav.href}`}
                            className={`group flex items-center justify-between gap-1 rounded-xl transition ${
                              active
                                ? "bg-[var(--nav-active-bg)] text-white shadow-[inset_3px_0_0_0_var(--nav-active-accent)]"
                                : "text-[var(--nav-ink2)] hover:bg-[var(--nav-hover)] hover:text-white"
                            }`}
                          >
                            <Link
                              href={fav.href}
                              onClick={() => setDrawerOpen(false)}
                              className={`flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2 text-[12.5px] ${
                                active ? "font-semibold" : "font-medium"
                              }`}
                            >
                              <FavIcon className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                              <span className="truncate">{fav.label}</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleFavorite(fav.href)}
                              title="Remover dos favoritos"
                              aria-label={`Remover ${fav.label} dos favoritos`}
                              className="mr-1.5 rounded-md p-1 text-[#F59E0B] opacity-0 transition group-hover:opacity-100 focus:opacity-100 hover:bg-white/10"
                            >
                              <Star className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="px-2.5 pt-2 text-[11px] text-[var(--nav-muted)]">
                    Marque ☆ nas telas que você mais usa
                  </p>
                )}

                <div className="my-2.5 border-t border-[var(--nav-border)]" />

                <div className="space-y-1">
                  {visibleGroups.map((group) => {
                    const isOpen = q ? true : openGroup === group.key;
                    const GroupIcon = group.icon;

                    return (
                      <div key={group.key}>
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.key)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[12.5px] font-medium text-[var(--nav-ink2)] transition hover:bg-[var(--nav-hover)] hover:text-white"
                        >
                          <span className="flex items-center gap-2.5">
                            <GroupIcon className="h-4 w-4 text-[var(--nav-muted)]" strokeWidth={1.7} />
                            <span>{group.label}</span>
                          </span>
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 text-[var(--nav-muted)]" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-[var(--nav-muted)]" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="mt-0.5 ml-4 space-y-0.5 border-l border-[var(--nav-border)] pl-2.5">
                            {group.items.map(({ href, label, icon: Icon }) => {
                              const active = pathname === href;
                              const isFav = favorites.includes(href);
                              return (
                                <div
                                  key={`${group.key}-${label}`}
                                  className={`group flex items-center justify-between gap-1 rounded-lg transition ${
                                    active
                                      ? "bg-[var(--nav-active-bg)] text-white shadow-[inset_3px_0_0_0_var(--nav-active-accent)]"
                                      : "text-[var(--nav-ink2)] hover:bg-[var(--nav-hover)] hover:text-white"
                                  }`}
                                >
                                  <Link
                                    href={href}
                                    onClick={() => setDrawerOpen(false)}
                                    className={`flex min-w-0 flex-1 items-center gap-2 px-2.5 py-1.5 text-[12px] ${
                                      active ? "font-semibold" : "font-medium"
                                    }`}
                                  >
                                    {Icon && (
                                      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} aria-hidden="true" />
                                    )}
                                    <span className="truncate">{label}</span>
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => toggleFavorite(href)}
                                    title={isFav ? "Remover dos favoritos" : "Favoritar"}
                                    aria-label={
                                      isFav
                                        ? `Remover ${label} dos favoritos`
                                        : `Favoritar ${label}`
                                    }
                                    className={`mr-1 rounded-md p-1 transition hover:bg-white/10 ${
                                      isFav
                                        ? "text-[#F59E0B] opacity-100"
                                        : "text-[var(--nav-muted)] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-white"
                                    }`}
                                  >
                                    <Star
                                      className="h-3.5 w-3.5"
                                      fill={isFav ? "currentColor" : "none"}
                                      aria-hidden="true"
                                    />
                                  </button>
                                </div>
                              );
                            })}

                            {(group.subgroups ?? []).map((sub) => {
                              const subOpen = q ? true : openSubgroup === sub.key;
                              const SubIcon = sub.icon;
                              return (
                                <div key={sub.key} className="pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleSubgroup(sub.key)}
                                    aria-expanded={subOpen}
                                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[var(--nav-ink2)] transition hover:bg-[var(--nav-hover)] hover:text-white"
                                  >
                                    <span className="flex items-center gap-2">
                                      <SubIcon className="h-3.5 w-3.5 text-[var(--nav-muted)]" strokeWidth={1.7} />
                                      <span>{sub.label}</span>
                                    </span>
                                    {subOpen ? (
                                      <ChevronDown className="h-3 w-3 text-[var(--nav-muted)]" />
                                    ) : (
                                      <ChevronRight className="h-3 w-3 text-[var(--nav-muted)]" />
                                    )}
                                  </button>

                                  {subOpen && (
                                    <div className="mt-0.5 ml-3 space-y-0.5 border-l border-[var(--nav-border)] pl-2.5">
                                      {sub.items.map(({ href, label }) => {
                                        const active = pathname === href;
                                        const isFav = favorites.includes(href);
                                        return (
                                          <div
                                            key={`${sub.key}-${label}`}
                                            className={`group flex items-center justify-between gap-1 rounded-lg transition ${
                                              active
                                                ? "bg-[var(--nav-active-bg)] text-white shadow-[inset_3px_0_0_0_var(--nav-active-accent)]"
                                                : "text-[var(--nav-ink2)] hover:bg-[var(--nav-hover)] hover:text-white"
                                            }`}
                                          >
                                            <Link
                                              href={href}
                                              onClick={() => setDrawerOpen(false)}
                                              className={`min-w-0 flex-1 truncate px-2.5 py-1 text-[11.5px] ${
                                                active ? "font-semibold" : "font-medium"
                                              }`}
                                            >
                                              {label}
                                            </Link>
                                            <button
                                              type="button"
                                              onClick={() => toggleFavorite(href)}
                                              title={isFav ? "Remover dos favoritos" : "Favoritar"}
                                              aria-label={
                                                isFav
                                                  ? `Remover ${label} dos favoritos`
                                                  : `Favoritar ${label}`
                                              }
                                              className={`mr-1 rounded-md p-1 transition hover:bg-white/10 ${
                                                isFav
                                                  ? "text-[#F59E0B] opacity-100"
                                                  : "text-[var(--nav-muted)] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-white"
                                              }`}
                                            >
                                              <Star
                                                className="h-3 w-3"
                                                fill={isFav ? "currentColor" : "none"}
                                                aria-hidden="true"
                                              />
                                            </button>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </nav>
        </div>

        {/* Bottom area */}
        <div className="mt-4 border-t border-[var(--nav-border)] pt-3">
          {!isMobileDrawer && isIconOnly ? (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Expandir menu lateral"
              title="Expandir menu"
              className="mx-auto flex w-full items-center justify-center rounded-xl border border-[var(--nav-border)] bg-[var(--nav-input-bg)] p-2 text-[var(--nav-active-accent)] transition hover:bg-[var(--nav-hover)]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            !isIconOnly && (
              <div className="flex items-start gap-2 rounded-lg px-2 py-1 text-[11px] leading-snug text-[var(--nav-muted)]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--nav-active-accent)]" />
                <span>
                  <strong className="font-semibold text-white">Condo360</strong> · Gestão
                  condominial inteligente.
                </span>
              </div>
            )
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
        className={`hidden shrink-0 border-r border-[var(--nav-border)] bg-[var(--nav)] transition-[width] duration-200 lg:block ${
          collapsed ? "w-[72px]" : "w-[248px]"
        }`}
      >
        <div className="sticky top-0 h-dvh overflow-y-auto bg-[var(--nav)]">
          {renderSidebar(collapsed, false)}
        </div>
      </aside>

      {/* Mobile/Tablet Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-black/50 backdrop-blur-[1px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="h-dvh w-[256px] max-w-[85vw] overflow-y-auto border-r border-[var(--nav-border)] bg-[var(--nav)]">
            {renderSidebar(false, true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-[64px] items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--paper)] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu de navegação"
              className="rounded-lg p-1.5 text-[var(--ink2)] hover:bg-[var(--bg)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold tracking-[0.12em] text-[var(--muted)] uppercase">
                Condo360 / Plataforma
              </p>
              <p className="truncate text-base font-bold tracking-tight text-[var(--ink)]">
                {title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canSwitchCondominium ? (
              <select
                aria-label="Selecionar condomínio"
                value={selectedCondominiumId ?? ""}
                onChange={(e) =>
                  setSelectedCondominiumId(e.target.value ? Number(e.target.value) : null)
                }
                className="hidden max-w-[200px] truncate rounded-lg border border-[var(--line)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] focus:border-[var(--accent)] focus:outline-none sm:block"
              >
                <option value="">Todos os condomínios</option>
                {currentUser.condominiums.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="hidden truncate rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)] sm:inline-block">
                {activeCondoName}
              </span>
            )}
            {/* Shortcuts / Bookmarks Popover */}
            <div ref={shortcutsMenuRef} className="relative">
              {(() => {
                const currentMeta = SCREEN_CATALOG[pathname];
                const isCurrentPinned = shortcuts.includes(pathname);
                const pinnedItems = shortcuts
                  .map((href) => SCREEN_CATALOG[href])
                  .filter((m): m is ScreenMeta => Boolean(m));
                const recentItems = recentPaths
                  .filter((href) => !shortcuts.includes(href))
                  .map((href) => SCREEN_CATALOG[href])
                  .filter((m): m is ScreenMeta => Boolean(m));

                return (
                  <>
                    <button
                      type="button"
                      onClick={handleOpenShortcuts}
                      aria-haspopup="menu"
                      aria-expanded={shortcutsOpen}
                      aria-label="Atalhos e acessados recentemente"
                      title="Atalhos"
                      className={`flex h-8 w-8 items-center justify-center rounded-lg transition hover:bg-[var(--bg)] ${
                        isCurrentPinned || shortcutsOpen
                          ? "text-[var(--accent)]"
                          : "text-[var(--ink2)] hover:text-[var(--accent)]"
                      }`}
                    >
                      <Bookmark
                        className="h-4 w-4"
                        fill={isCurrentPinned ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                    </button>

                    {shortcutsOpen && (
                      <div
                        role="menu"
                        aria-label="Atalhos e telas recentes"
                        className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--paper)] shadow-xl"
                      >
                        {/* Current screen bar */}
                        {currentMeta && (
                          <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3 text-xs">
                            <span className="truncate text-[var(--muted)]">
                              Esta tela:{" "}
                              <strong className="font-semibold text-[var(--ink)]">
                                {currentMeta.label}
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleShortcut(currentMeta.href)}
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-[var(--ink2)] transition hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                            >
                              {isCurrentPinned ? (
                                <>
                                  <BookmarkCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  <span>Tirar dos atalhos</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                                  <span>Adicionar aos atalhos</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {/* ATALHOS */}
                        <div className="border-b border-[var(--line)] p-2">
                          <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold tracking-[0.12em] text-[var(--muted)] uppercase">
                            Atalhos
                          </p>
                          {pinnedItems.length === 0 ? (
                            <p className="px-2.5 py-2 text-xs text-[var(--muted)]">
                              Nenhum atalho salvo ainda.
                            </p>
                          ) : (
                            <div className="space-y-0.5">
                              {pinnedItems.map((item) => {
                                const ItemIcon = item.icon;
                                return (
                                  <div
                                    key={item.href}
                                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-[var(--bg)]"
                                  >
                                    <Link
                                      href={item.href}
                                      onClick={() => setShortcutsOpen(false)}
                                      className="flex min-w-0 flex-1 items-center gap-3"
                                    >
                                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                                        <ItemIcon className="h-4 w-4" aria-hidden="true" />
                                      </span>
                                      <span className="min-w-0 leading-tight">
                                        <span className="block truncate text-xs font-semibold text-[var(--ink)]">
                                          {item.label}
                                        </span>
                                        <span className="block truncate text-[11px] text-[var(--muted)]">
                                          {item.category}
                                        </span>
                                      </span>
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => toggleShortcut(item.href)}
                                      aria-label={`Remover ${item.label} dos atalhos`}
                                      className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* ACESSADOS RECENTEMENTE */}
                        <div className="max-h-64 overflow-y-auto p-2">
                          <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold tracking-[0.12em] text-[var(--muted)] uppercase">
                            Acessados recentemente
                          </p>
                          {recentItems.length === 0 ? (
                            <p className="px-2.5 py-2 text-xs text-[var(--muted)]">
                              Navegue pelas telas para ver o histórico recente.
                            </p>
                          ) : (
                            <div className="space-y-0.5">
                              {recentItems.map((item) => {
                                const ItemIcon = item.icon;
                                return (
                                  <div
                                    key={item.href}
                                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-[var(--bg)]"
                                  >
                                    <Link
                                      href={item.href}
                                      onClick={() => setShortcutsOpen(false)}
                                      className="flex min-w-0 flex-1 items-center gap-3"
                                    >
                                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--ink2)]">
                                        <ItemIcon className="h-4 w-4" aria-hidden="true" />
                                      </span>
                                      <span className="min-w-0 leading-tight">
                                        <span className="block truncate text-xs font-semibold text-[var(--ink)]">
                                          {item.label}
                                        </span>
                                        <span className="block truncate text-[11px] text-[var(--muted)]">
                                          {item.category}
                                        </span>
                                      </span>
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => toggleShortcut(item.href)}
                                      aria-label={`Adicionar ${item.label} aos atalhos`}
                                      title="Adicionar aos atalhos"
                                      className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--accent)]"
                                    >
                                      <BookmarkPlus className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            <Link
              href="/comunicacao"
              aria-label="Ver avisos e comunicados"
              title="Avisos e comunicados"
              className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink2)] transition hover:bg-[var(--bg)] hover:text-[var(--accent)]"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--red)]" />
            </Link>

            {/* User Account Dropdown Trigger + Popover */}
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-label="Menu do usuário"
                className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition hover:bg-[var(--bg)]"
              >
                {currentUser.avatar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.name}
                    className="h-8 w-8 rounded-full object-cover ring-1 ring-[var(--line)]"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent)]">
                    {userInitial}
                  </span>
                )}
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-xs font-semibold text-[var(--ink)]">
                    {currentUser.name}
                  </span>
                  <span className="block text-[11px] text-[var(--muted)]">{primaryRole}</span>
                </span>
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  aria-label="Opções da conta"
                  className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--paper)] shadow-xl"
                >
                  {/* Header with user info */}
                  <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5">
                    {currentUser.avatar_url ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={currentUser.avatar_url}
                        alt={currentUser.name}
                        className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-[var(--line)]"
                      />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-bold text-[var(--accent)]">
                        {userInitial}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--ink)]">
                        {currentUser.name}
                      </p>
                      <p className="truncate text-xs text-[var(--muted)]">{currentUser.email}</p>
                      <p className="truncate text-[11px] text-[var(--muted)]">
                        {primaryRole}
                        {activeCondoName ? ` · ${activeCondoName}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Account links */}
                  <div className="border-b border-[var(--line)] p-1.5">
                    <Link
                      href="/perfil"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink2)] transition hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                    >
                      <UserCog className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                      <span>Minha conta</span>
                    </Link>

                    <Link
                      href="/perfil"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        notify("success", "Plano Condo360 ativo para sua organização.");
                      }}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink2)] transition hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                    >
                      <Wallet className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                      <span>Meu plano</span>
                    </Link>

                    <Link
                      href="/documentos"
                      role="menuitem"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink2)] transition hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                    >
                      <BookOpen className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                      <span>Central de ajuda</span>
                    </Link>
                  </div>

                  {/* Theme Switcher */}
                  <div className="border-b border-[var(--line)] p-1.5">
                    <p className="px-3 pt-1 pb-1.5 text-[11px] font-medium text-[var(--muted)]">
                      Tema
                    </p>
                    {(
                      [
                        { mode: "light", label: "Claro", icon: Sun },
                        { mode: "dark", label: "Escuro", icon: Moon },
                        { mode: "system", label: "Seguir o sistema", icon: Monitor },
                      ] as const
                    ).map(({ mode, label, icon: Icon }) => {
                      const selected = theme === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => handleSelectTheme(mode)}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--ink2)] transition hover:bg-[var(--bg)] hover:text-[var(--ink)]"
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                            <span>{label}</span>
                          </span>
                          {selected && (
                            <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Logout */}
                  <div className="p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ink2)] transition hover:bg-[var(--bg)] hover:text-[var(--red)]"
                    >
                      <LogOut className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                      <span>Sair</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {isOffline && (
          <div
            role="alert"
            className="flex items-center gap-2 border-b border-[var(--warn-border)] bg-[var(--warn-bg)] px-6 py-2 text-xs font-medium text-[var(--warn-fg)]"
          >
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>
              Você está offline. Leitura em cache permitida; alterações estão temporariamente desabilitadas.
            </span>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-7">
          {(subtitle || action) && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[var(--ink)]">{title}</h1>
                {subtitle && <p className="mt-0.5 text-xs text-[var(--muted)]">{subtitle}</p>}
              </div>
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
          className={`fixed right-4 bottom-4 left-4 z-50 rounded-xl px-4 py-3 text-sm font-medium shadow-lg sm:left-auto sm:min-w-[280px] ${
            toast.kind === "success"
              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
              : "bg-[var(--red)] text-white"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
