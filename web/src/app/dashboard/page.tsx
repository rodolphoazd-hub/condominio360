"use client";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DashboardData } from "@/lib/types";
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  MessageSquare,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const statusLabels: Record<string, string> = {
  aberto: "Aberto",
  em_atendimento: "Em atendimento",
  resolvido: "Resolvido",
  encerrado: "Encerrado",
};

export default function DashboardPage() {
  const { user, selectedCondominiumId } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .get<DashboardData>("/dashboard", {
        params: selectedCondominiumId ? { condominium_id: selectedCondominiumId } : undefined,
      })
      .then((res) => setData(res.data))
      .catch(() => setData(null));
  }, [user, selectedCondominiumId]);

  const kpis = [
    {
      label: "Chamados abertos",
      value: data?.kpis.open_tickets ?? 0,
      help: "Abertos ou em atendimento",
      icon: Bell,
    },
    {
      label: "Chamados prioritários",
      value: data?.kpis.priority_tickets ?? 0,
      help: "Prioridade alta pendente",
      icon: AlertTriangle,
    },
    {
      label: "Reservas futuras",
      value: data?.kpis.upcoming_reservations ?? 0,
      help: "Agendamentos confirmados",
      icon: CalendarDays,
    },
    {
      label: "Manutenção pendente",
      value: data?.kpis.pending_maintenance ?? 0,
      help: "Planejadas ou em execução",
      icon: Wrench,
    },
  ];

  const totalTickets = data
    ? Object.values(data.ticket_distribution).reduce((acc, v) => acc + v, 0)
    : 0;

  return (
    <AppShell
      title="Visão geral"
      subtitle="Panorama operacional em tempo real com escopo validado no backend."
    >
      <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, help, icon: Icon }) => (
          <article
            key={label}
            className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[var(--muted)]">{label}</p>
              <span className="rounded-lg bg-[var(--accent-soft)] p-2 text-[var(--accent)]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold text-[var(--ink)]">{value}</p>
            <p className="mt-1 text-xs text-[var(--ink2)]">{help}</p>
          </article>
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-[var(--ink)]">Atividades recentes</h2>
          {!data || data.recent_activities.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Nenhuma atividade recente para o contexto selecionado.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--line)]">
              {data.recent_activities.map((item) => (
                <li
                  key={`${item.type}-${item.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--ink)]">{item.title}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {item.type === "comunicado" ? "Comunicado" : "Chamado"} · {item.condominium}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">
                    {statusLabels[item.status] ?? item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-6">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Distribuição de chamados
            </h2>
            <div className="mt-4 space-y-3">
              {Object.entries(data?.ticket_distribution ?? {}).map(([status, count]) => {
                const pct = totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0;
                return (
                  <div key={status}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-[var(--ink2)]">{statusLabels[status] ?? status}</span>
                      <span className="font-semibold text-[var(--ink)]">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--bg)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6">
            <h2 className="text-base font-semibold text-[var(--ink)]">Acessos rápidos</h2>
            <div className="mt-3 grid gap-2">
              <Link
                href="/comunicacao"
                className="flex items-center gap-2 rounded-xl border border-[var(--line)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)]"
              >
                <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
                Comunicação
              </Link>
              <Link
                href="/chamados"
                className="flex items-center gap-2 rounded-xl border border-[var(--line)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)]"
              >
                <Bell className="h-4 w-4 text-[var(--accent)]" />
                Chamados
              </Link>
              <Link
                href="/reservas"
                className="flex items-center gap-2 rounded-xl border border-[var(--line)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--accent)]"
              >
                <CalendarDays className="h-4 w-4 text-[var(--accent)]" />
                Reservas
              </Link>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
