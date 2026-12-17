"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DashboardData, Ticket } from "@/lib/types";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  LayoutGrid,
  Megaphone,
  MessageSquareText,
  Plus,
  Sparkles,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const statusLabels: Record<string, string> = {
  aberto: "Aberto",
  em_atendimento: "Em atendimento",
  resolvido: "Resolvido",
  encerrado: "Encerrado",
};

const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatActivityDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return shortDateFormatter.format(parsed);
}

export default function DashboardPage() {
  const {
    user,
    selectedCondominiumId,
    canSwitchCondominium,
    hasPermission,
    isOffline,
    notify,
  } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Manutenção");
  const [priority, setPriority] = useState<Ticket["priority"]>("media");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canCreateTicket = hasPermission("tickets.create");
  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const loadDashboard = useCallback(() => {
    if (!user) return;
    api
      .get<DashboardData>("/dashboard", {
        params: selectedCondominiumId ? { condominium_id: selectedCondominiumId } : undefined,
      })
      .then((res) => setData(res.data))
      .catch(() => setData(null));
  }, [user, selectedCondominiumId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleQuickTicket(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{ data: Ticket }>("/tickets", {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        title,
        category,
        priority,
        description,
      });
      setTicketModalOpen(false);
      setTitle("");
      setDescription("");
      notify("success", `Chamado ${res.data.data.protocol} aberto com sucesso.`);
      loadDashboard();
    } catch {
      notify("error", "Não foi possível abrir o chamado.");
    } finally {
      setSubmitting(false);
    }
  }

  const firstName = user?.name.split(" ")[0] ?? "Usuário";

  const kpis = [
    {
      label: "Chamados em aberto",
      value: data?.kpis.open_tickets ?? 0,
      help: "Solicitações aguardando conclusão",
      icon: MessageSquareText,
      badge: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]",
    },
    {
      label: "Chamados prioritários",
      value: data?.kpis.priority_tickets ?? 0,
      help: "Demandas classificadas como altas",
      icon: AlertCircle,
      badge: "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)]",
    },
    {
      label: "Próximas reservas",
      value: data?.kpis.upcoming_reservations ?? 0,
      help: "Reservas ativas nos próximos dias",
      icon: CalendarDays,
      badge: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
    },
    {
      label: "Manutenções pendentes",
      value: data?.kpis.pending_maintenance ?? 0,
      help: "Atividades planejadas ou em execução",
      icon: Wrench,
      badge: "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]",
    },
  ];

  const panoramaRows = [
    { key: "aberto", label: "Aberto", count: data?.ticket_distribution.aberto ?? 0 },
    {
      key: "em_atendimento",
      label: "Em atendimento",
      count: data?.ticket_distribution.em_atendimento ?? 0,
    },
    { key: "resolvido", label: "Resolvido", count: data?.ticket_distribution.resolvido ?? 0 },
    ...((data?.ticket_distribution.encerrado ?? 0) > 0
      ? [{ key: "encerrado", label: "Encerrado", count: data?.ticket_distribution.encerrado ?? 0 }]
      : []),
  ];

  const maxStatusCount = Math.max(1, ...panoramaRows.map((r) => r.count));

  const quickLinks = [
    {
      href: "/comunicacao",
      title: "Comunicados",
      description: "Consulte as últimas atualizações",
      icon: Megaphone,
    },
    {
      href: "/chamados",
      title: "Central de chamados",
      description: "Acompanhe solicitações",
      icon: MessageSquareText,
    },
    {
      href: "/reservas",
      title: "Reservas",
      description: "Confira a agenda de espaços",
      icon: CalendarDays,
    },
  ];

  return (
    <AppShell title="Visão geral">
      {/* Greeting Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Olá, {firstName}!
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Confira os principais indicadores e as atualizações da sua operação.
          </p>
        </div>

        {canCreateTicket && (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setTicketModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Abrir chamado
          </button>
        )}
      </div>

      {/* 4 KPI Cards */}
      <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, help, icon: Icon, badge }) => (
          <article
            key={label}
            className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-[var(--muted)]">{label}</p>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${badge}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-[var(--ink)]">{value}</p>
            <p className="mt-1.5 text-xs text-[var(--muted)]">{help}</p>
          </article>
        ))}
      </section>

      {/* Middle 2-column Row */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        {/* Recent Activity */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs lg:col-span-7">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">Atividade recente</h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Comunicados e solicitações do condomínio
              </p>
            </div>
            <Link
              href="/comunicacao"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--ink)] transition hover:text-[var(--accent)]"
            >
              Ver avisos
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {!data || data.recent_activities.length === 0 ? (
            <div className="flex min-h-[220px] items-center justify-center text-sm text-[var(--muted)]">
              O histórico começa assim que o primeiro comunicado ou chamado for registrado.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {data.recent_activities.map((item) => {
                const isTicket = item.type === "chamado";
                const ItemIcon = isTicket ? MessageSquareText : Megaphone;
                return (
                  <li key={`${item.type}-${item.id}`}>
                    <Link
                      href={isTicket ? "/chamados" : "/comunicacao"}
                      className="flex items-center justify-between gap-3 py-4 transition hover:opacity-85"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                          <ItemIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--ink)]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                            {isTicket
                              ? `${item.protocol ?? `#${item.id}`} · ${statusLabels[item.status] ?? item.status}`
                              : `${item.condominium} · Comunicado`}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-[var(--muted)]">
                        {formatActivityDate(item.created_at)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Right Column: Ticket Panorama + Institutional CTA */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
            <h2 className="text-base font-semibold text-[var(--ink)]">Panorama dos chamados</h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">Distribuição por status</p>

            <div className="mt-5 space-y-3.5">
              {panoramaRows.map((row) => {
                const pct = row.count > 0 ? Math.round((row.count / maxStatusCount) * 100) : 0;
                return (
                  <div key={row.key} className="grid grid-cols-[110px_1fr_24px] items-center gap-3">
                    <span className="text-xs font-medium text-[var(--ink2)]">{row.label}</span>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--track)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-right text-xs font-semibold text-[var(--ink)]">
                      {row.count}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="mt-4 text-[11px] text-[var(--muted)]">
              Indicadores sincronizados em tempo real com a base do condomínio.
            </p>
          </section>

          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#102D45] via-[#103D52] to-[#0B5E66] p-6 text-white shadow-xs">
            <div
              className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-white/10"
              aria-hidden="true"
            />
            <Sparkles className="h-5 w-5 text-[#5CE1CC]" aria-hidden="true" />
            <h2 className="mt-3 text-base font-bold tracking-tight">
              Mais eficiência, menos retrabalho.
            </h2>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-white/80">
              Centralize solicitações e comunicações sem perder o histórico de cada interação.
            </p>
            {canCreateTicket ? (
              <button
                type="button"
                disabled={isOffline}
                onClick={() => setTicketModalOpen(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#102D45] shadow-xs transition hover:bg-white/90 disabled:opacity-50"
              >
                Criar solicitação
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <Link
                href="/chamados"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#102D45] shadow-xs transition hover:bg-white/90"
              >
                Ver chamados
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </section>
        </div>
      </div>

      {/* Bottom Quick Access */}
      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[var(--ink)]">Acesso rápido</h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">Continue de onde precisa</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {quickLinks.map(({ href, title: cardTitle, description: cardDesc, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-start justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--bg)]/50 p-4 transition hover:border-[var(--accent)] hover:bg-[var(--paper)]"
            >
              <div>
                <Icon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <p className="mt-2.5 text-sm font-semibold text-[var(--ink)]">{cardTitle}</p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">{cardDesc}</p>
              </div>
              <ArrowRight
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)] transition group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </section>

      <Modal open={ticketModalOpen} title="Abrir chamado" onClose={() => setTicketModalOpen(false)}>
        <form onSubmit={handleQuickTicket} className="space-y-4">
          {canSwitchCondominium && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Condomínio</label>
              <select
                value={effectiveCondominiumId}
                onChange={(e) => setCondominiumId(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {user?.condominiums.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Assunto</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value="Manutenção">Manutenção</option>
                <option value="Elétrica">Elétrica</option>
                <option value="Hidráulica">Hidráulica</option>
                <option value="Segurança">Segurança</option>
                <option value="Limpeza">Limpeza</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Prioridade</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Ticket["priority"])}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Descrição</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTicketModalOpen(false)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {submitting ? "Salvando..." : "Salvar chamado"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
