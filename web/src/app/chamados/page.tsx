"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Ticket } from "@/lib/types";
import { MessageSquareText, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const statusLabels: Record<Ticket["status"], string> = {
  aberto: "Aberto",
  em_atendimento: "Em atendimento",
  resolvido: "Resolvido",
  encerrado: "Encerrado",
};

const statusColors: Record<Ticket["status"], string> = {
  aberto: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]",
  em_atendimento: "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]",
  resolvido: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
  encerrado: "bg-[var(--track)] text-[var(--ink2)]",
};

const priorityLabels: Record<Ticket["priority"], string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

const priorityColors: Record<Ticket["priority"], string> = {
  alta: "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)]",
  media: "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]",
  baixa: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return dateFormatter.format(parsed);
}

export default function ChamadosPage() {
  const {
    user,
    selectedCondominiumId,
    canSwitchCondominium,
    hasPermission,
    isOffline,
    notify,
  } = useAuth();
  const canCreateTicket = hasPermission("tickets.create");
  const canManageTickets = hasPermission("tickets.manage");

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Ticket | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Manutenção");
  const [priority, setPriority] = useState<Ticket["priority"]>("media");
  const [description, setDescription] = useState("");

  const [editStatus, setEditStatus] = useState<Ticket["status"]>("aberto");
  const [editAssignee, setEditAssignee] = useState("");

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: Ticket[] }>("/tickets", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          status: statusFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setTickets(res.data.data))
      .catch(() => setTickets([]));
  }, [user, selectedCondominiumId, statusFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    try {
      const res = await api.post<{ data: Ticket }>("/tickets", {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        title,
        category,
        priority,
        description,
      });
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      notify("success", `Chamado ${res.data.data.protocol} aberto com sucesso.`);
      load();
    } catch {
      notify("error", "Não foi possível abrir o chamado.");
    }
  }

  async function handleUpdate(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    try {
      await api.patch(`/tickets/${editing.id}`, {
        status: editStatus,
        assignee_name: editAssignee || null,
      });
      setEditing(null);
      notify("success", "Chamado atualizado com sucesso.");
      load();
    } catch {
      notify("error", "Erro ao atualizar chamado.");
    }
  }

  return (
    <AppShell title="Chamados e ocorrências">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <MessageSquareText className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Chamados e ocorrências
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Solicite atendimento e acompanhe seus protocolos.
          </p>
        </div>

        {canCreateTicket && (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novo chamado
          </button>
        )}
      </div>

      {/* Unified Card: Filter Bar + Tickets List */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-xs">
        <div className="flex flex-wrap items-center gap-3 border-b border-[var(--line)] p-5">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por título, protocolo ou unidade..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2 pr-3.5 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Todos os status</option>
            <option value="aberto">Aberto</option>
            <option value="em_atendimento">Em atendimento</option>
            <option value="resolvido">Resolvido</option>
            <option value="encerrado">Encerrado</option>
          </select>
        </div>

        {tickets.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            Nenhum chamado encontrado para o filtro atual.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)] px-5">
            {tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="flex flex-wrap items-start justify-between gap-4 py-5 sm:flex-nowrap"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                    <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-[var(--ink)]">{ticket.title}</h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priorityColors[ticket.priority]}`}
                      >
                        {priorityLabels[ticket.priority]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink2)] sm:text-sm">
                      {ticket.description}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                      <span className="font-semibold text-[var(--ink2)]">{ticket.protocol}</span>
                      {ticket.unit && <span>{ticket.unit.code}</span>}
                      <span>{ticket.condominium.name}</span>
                      <span>{formatDate(ticket.created_at)}</span>
                      {ticket.assignee_name && <span>Responsável: {ticket.assignee_name}</span>}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColors[ticket.status]}`}
                  >
                    {statusLabels[ticket.status]}
                  </span>
                  {canManageTickets && (
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => {
                        setEditing(ticket);
                        setEditStatus(ticket.status);
                        setEditAssignee(ticket.assignee_name ?? "");
                      }}
                      className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      Gerenciar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={createOpen} title="Novo chamado" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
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
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Salvar chamado
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        title={`Gerenciar ${editing?.protocol ?? ""}`}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Status</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as Ticket["status"])}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              <option value="aberto">Aberto</option>
              <option value="em_atendimento">Em atendimento</option>
              <option value="resolvido">Resolvido</option>
              <option value="encerrado">Encerrado</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Responsável</label>
            <input
              value={editAssignee}
              onChange={(e) => setEditAssignee(e.target.value)}
              placeholder="Ex.: Zeladoria, TecPortões"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Atualizar
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
