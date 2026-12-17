"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DashboardData, Ticket } from "@/lib/types";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  MessageSquareText,
  Plus,
  Rocket,
  SlidersHorizontal,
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

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function formatMonthYear(): string {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date());
}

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
    canManageMatrix,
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
  const activeCondoName = canSwitchCondominium
    ? (user?.condominiums.find((c) => c.id === selectedCondominiumId)?.name ??
      "todos os condomínios")
    : (user?.condominium?.name ?? "seu condomínio");

  const hasActivities = (data?.recent_activities.length ?? 0) > 0;
  const hasCondo = Boolean(user?.condominium || (user?.condominiums.length ?? 0) > 0);
  const completedSteps =
    (hasCondo ? 1 : 0) +
    (hasActivities ? 1 : 0) +
    ((data?.kpis.upcoming_reservations ?? 0) > 0 ? 1 : 0) +
    ((data?.kpis.pending_maintenance ?? 0) > 0 ? 1 : 0);
  const setupPct = Math.round((completedSteps / 4) * 100);

  const kpis = [
    {
      label: "Chamados em aberto",
      value: data?.kpis.open_tickets ?? 0,
      help: "Solicitações aguardando conclusão",
      icon: MessageSquareText,
      badge: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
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
      badge: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]",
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
    { key: "encerrado", label: "Encerrado", count: data?.ticket_distribution.encerrado ?? 0 },
  ];

  const maxStatusCount = Math.max(1, ...panoramaRows.map((r) => r.count));

  return (
    <AppShell title="Painel">
      {/* Greeting Row */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Resumo de {formatMonthYear()} de{" "}
            <strong className="font-semibold text-[var(--ink)]">{activeCondoName}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/chamados"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink2)] hover:border-[var(--accent)] hover:text-[var(--ink)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filtros
          </Link>
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setTicketModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Abrir chamado
          </button>
        </div>
      </div>

      {/* Onboarding / Implementation Banners */}
      {canManageMatrix && setupPct < 100 && (
        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--banner-border)] bg-[var(--banner-bg)] px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--paper)] text-[var(--accent)] ring-1 ring-[var(--line)]">
                <Rocket className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Implantação em andamento: {setupPct}%
                </p>
                <p className="text-[11px] text-[var(--ink2)]">
                  {completedSteps} de 4 etapas operacionais ativas. Próxima: Matriz e módulos do condomínio.
                </p>
              </div>
            </div>
            <Link
              href="/matriz"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95"
            >
              Continuar a implantação
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!hasCondo && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-2.5">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--warn-fg)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Implantação incompleta — cadastre o condomínio e gere a matriz de unidades.</span>
              </div>
              <Link
                href="/matriz"
                className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
              >
                Resolver
              </Link>
            </div>
          )}
        </div>
      )}

      {/* 4 KPI Cards */}
      <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, help, icon: Icon, badge }) => (
          <article
            key={label}
            className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--muted)]">{label}</p>
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${badge}`}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2.5 text-2xl font-bold tracking-tight text-[var(--ink)]">{value}</p>
            <p className="mt-1 text-[11px] text-[var(--muted)]">{help}</p>
            <div className="mt-3 h-px w-full bg-[var(--line)]" />
            <p className="mt-2 text-[10px] text-[var(--muted)]">Dados em tempo real</p>
          </article>
        ))}
      </section>

      {/* Middle 2-column Row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-7">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--line)] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">Atividade recente</h2>
              <p className="text-[11px] text-[var(--muted)]">
                Comunicados e chamados mais recentes do condomínio
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-[var(--accent)]">
              <Link href="/comunicacao" className="hover:underline">
                Comunicados
              </Link>
              <Link href="/chamados" className="hover:underline">
                Chamados
              </Link>
            </div>
          </div>

          {!data || data.recent_activities.length === 0 ? (
            <div className="flex min-h-[160px] items-center justify-center text-xs text-[var(--muted)]">
              O histórico começa assim que o primeiro comunicado ou chamado for registrado.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)] pt-2">
              {data.recent_activities.map((item) => (
                <li
                  key={`${item.type}-${item.id}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--ink)]">{item.title}</p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                      {item.type === "chamado"
                        ? `${item.protocol ?? `#${item.id}`} · ${statusLabels[item.status] ?? item.status}`
                        : `${item.condominium} · Comunicado`}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[var(--muted)]">
                    {formatActivityDate(item.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:col-span-5">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--line)] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">Panorama dos chamados</h2>
              <p className="text-[11px] text-[var(--muted)]">Distribuição atual por status</p>
            </div>
            <Link href="/chamados" className="text-xs font-medium text-[var(--accent)] hover:underline">
              Ver central
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {panoramaRows.map((row) => {
              const pct = row.count > 0 ? Math.round((row.count / maxStatusCount) * 100) : 0;
              return (
                <div key={row.key} className="grid grid-cols-[105px_1fr_24px] items-center gap-3">
                  <span className="text-xs text-[var(--ink2)]">{row.label}</span>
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
        </section>
      </div>

      {/* Bottom 3-column Summary Cards */}
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <section className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <h2 className="text-xs font-semibold text-[var(--ink)]">Reservas</h2>
            <Link href="/reservas" className="text-xs font-medium text-[var(--accent)] hover:underline">
              Agenda
            </Link>
          </div>
          <p className="py-6 text-center text-xs text-[var(--muted)]">
            {(data?.kpis.upcoming_reservations ?? 0) > 0
              ? `${data?.kpis.upcoming_reservations} reserva(s) ativa(s) nos próximos dias.`
              : "Nada agendado nos próximos dias."}
          </p>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <h2 className="text-xs font-semibold text-[var(--ink)]">Manutenção</h2>
            <Link href="/manutencao" className="text-xs font-medium text-[var(--accent)] hover:underline">
              Todas
            </Link>
          </div>
          <p className="py-6 text-center text-xs text-[var(--muted)]">
            {(data?.kpis.pending_maintenance ?? 0) > 0
              ? `${data?.kpis.pending_maintenance} ordem(ns) planejada(s) ou em execução.`
              : "Nenhuma ordem pendente."}
          </p>
        </section>

        <section className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
            <h2 className="text-xs font-semibold text-[var(--ink)]">Documentos e matriz</h2>
            <Link
              href={canManageMatrix ? "/matriz" : "/documentos"}
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              {canManageMatrix ? "Matriz" : "Documentos"}
            </Link>
          </div>
          <p className="py-6 text-center text-xs text-[var(--muted)]">
            {canManageMatrix ? (
              <>
                Configure blocos, unidades e áreas comuns.{" "}
                <Link href="/matriz" className="font-medium text-[var(--accent)] hover:underline">
                  Começar
                </Link>
              </>
            ) : (
              <>
                Consulte atas e regulamentos disponíveis.{" "}
                <Link href="/documentos" className="font-medium text-[var(--accent)] hover:underline">
                  Abrir
                </Link>
              </>
            )}
          </p>
        </section>
      </div>

      <Modal open={ticketModalOpen} title="Abrir chamado" onClose={() => setTicketModalOpen(false)}>
        <form onSubmit={handleQuickTicket} className="space-y-4">
          {canSwitchCondominium && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Condomínio</label>
              <select
                value={effectiveCondominiumId}
                onChange={(e) => setCondominiumId(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? "Salvando..." : "Salvar chamado"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
