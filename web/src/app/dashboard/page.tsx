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

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatActivityDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return dateFormatter.format(parsed);
}

export default function DashboardPage() {
  const { user, selectedCondominiumId, canSwitchCondominium, isOffline, notify } = useAuth();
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

  const kpis = [
    {
      label: "Chamados em aberto",
      value: data?.kpis.open_tickets ?? 0,
      help: "Solicitações aguardando conclusão",
      icon: MessageSquareText,
      iconBg: "bg-[#EEF3F8] text-[#355A7D]",
    },
    {
      label: "Chamados prioritários",
      value: data?.kpis.priority_tickets ?? 0,
      help: "Demandas classificadas como altas",
      icon: AlertCircle,
      iconBg: "bg-[#FCECEE] text-[#C64754]",
    },
    {
      label: "Próximas reservas",
      value: data?.kpis.upcoming_reservations ?? 0,
      help: "Reservas ativas nos próximos dias",
      icon: CalendarDays,
      iconBg: "bg-[#E1F6F3] text-[#0B8988]",
    },
    {
      label: "Manutenções pendentes",
      value: data?.kpis.pending_maintenance ?? 0,
      help: "Atividades planejadas ou em execução",
      icon: Wrench,
      iconBg: "bg-[#FEF6E7] text-[#D28A17]",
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
  ];

  const maxStatusCount = Math.max(1, ...panoramaRows.map((r) => r.count));

  return (
    <AppShell title="Visão geral">
      {/* Greeting Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Olá, {firstName}!
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Confira os principais indicadores e as atualizações da sua operação.
          </p>
        </div>

        <button
          type="button"
          disabled={isOffline}
          onClick={() => setTicketModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Abrir chamado
        </button>
      </div>

      {/* 4 KPI Cards */}
      <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, help, icon: Icon, iconBg }) => (
          <article
            key={label}
            className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--ink2)]">{label}</p>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-[var(--ink)]">{value}</p>
            <p className="mt-1.5 text-xs text-[var(--muted)]">{help}</p>
          </article>
        ))}
      </section>

      {/* Main Content Grid: Atividade recente (left) + Panorama & CTA (right) */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-[var(--ink)]">Atividade recente</h3>
              <p className="text-xs text-[var(--muted)]">
                Comunicados e solicitações do condomínio
              </p>
            </div>
            <Link
              href="/comunicacao"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
            >
              Ver avisos
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {!data || data.recent_activities.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--line)] py-10 text-center text-sm text-[var(--muted)]">
              Nenhuma atividade registrada ainda neste condomínio.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {data.recent_activities.map((item) => {
                const isTicket = item.type === "chamado";
                return (
                  <li
                    key={`${item.type}-${item.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF3F8] text-[#486072]">
                        {isTicket ? (
                          <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Megaphone className="h-4 w-4" aria-hidden="true" />
                        )}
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
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Panorama dos chamados */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs">
            <h3 className="text-lg font-semibold text-[var(--ink)]">Panorama dos chamados</h3>
            <p className="text-xs text-[var(--muted)]">Distribuição por status</p>

            <div className="mt-5 space-y-3.5">
              {panoramaRows.map((row) => {
                const pct = row.count > 0 ? Math.round((row.count / maxStatusCount) * 100) : 0;
                return (
                  <div key={row.key} className="grid grid-cols-[110px_1fr_24px] items-center gap-3">
                    <span className="text-xs font-medium text-[var(--ink2)]">{row.label}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#EAF0F5]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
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

            <p className="mt-5 text-[11px] text-[var(--muted)]">
              Indicadores atualizados em tempo real a partir da base do condomínio.
            </p>
          </section>

          {/* Destaque / Ação rápida */}
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2940] via-[#133D52] to-[#125A69] p-6 text-white shadow-sm">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-white/[0.06]"
            />
            <Sparkles className="h-5 w-5 text-[#5CE1CC]" aria-hidden="true" />
            <h3 className="mt-3 text-lg font-semibold tracking-tight">
              Mais eficiência, menos retrabalho.
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-white/80">
              Centralize solicitações e comunicações sem perder o histórico de cada interação.
            </p>
            <button
              type="button"
              disabled={isOffline}
              onClick={() => setTicketModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#102D45] shadow-xs transition hover:bg-[#E1F6F3] disabled:opacity-50"
            >
              Criar solicitação
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </section>
        </div>
      </div>

      {/* Acesso rápido */}
      <section className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs">
        <h3 className="text-lg font-semibold text-[var(--ink)]">Acesso rápido</h3>
        <p className="text-xs text-[var(--muted)]">Continue de onde precisa</p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Link
            href="/comunicacao"
            className="group rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 transition hover:border-[var(--accent)] hover:bg-[var(--bg)]/40"
          >
            <div className="flex items-center justify-between text-[var(--accent)]">
              <Megaphone className="h-4 w-4" aria-hidden="true" />
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">Comunicados</p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">Consulte as últimas atualizações</p>
          </Link>

          <Link
            href="/chamados"
            className="group rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 transition hover:border-[var(--accent)] hover:bg-[var(--bg)]/40"
          >
            <div className="flex items-center justify-between text-[var(--accent)]">
              <MessageSquareText className="h-4 w-4" aria-hidden="true" />
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">Central de chamados</p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">Acompanhe solicitações</p>
          </Link>

          <Link
            href="/reservas"
            className="group rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 transition hover:border-[var(--accent)] hover:bg-[var(--bg)]/40"
          >
            <div className="flex items-center justify-between text-[var(--accent)]">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">Reservas</p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">Confira a agenda de espaços</p>
          </Link>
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
