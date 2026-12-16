"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Ticket } from "@/lib/types";
import { Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const statusLabels: Record<Ticket["status"], string> = {
  aberto: "Aberto",
  em_atendimento: "Em atendimento",
  resolvido: "Resolvido",
  encerrado: "Encerrado",
};

const priorityColors: Record<Ticket["priority"], string> = {
  alta: "bg-[#FCECEE] text-[var(--red)]",
  media: "bg-[#FEF6E7] text-[var(--amber)]",
  baixa: "bg-[var(--accent-soft)] text-[var(--accent)]",
};

export default function ChamadosPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } = useAuth();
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
    <AppShell
      title="Chamados"
      subtitle="Registro e acompanhamento de solicitações com protocolo único."
      action={
        <button
          type="button"
          disabled={isOffline}
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Novo chamado
        </button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por protocolo, título ou descrição..."
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2.5 pr-4 pl-10 text-sm focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filtrar por status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
        >
          <option value="">Todos os status</option>
          <option value="aberto">Aberto</option>
          <option value="em_atendimento">Em atendimento</option>
          <option value="resolvido">Resolvido</option>
          <option value="encerrado">Encerrado</option>
        </select>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Nenhum chamado encontrado.
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <article
              key={ticket.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--ink2)]">
                    {ticket.protocol}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${priorityColors[ticket.priority]}`}
                  >
                    Prioridade {ticket.priority}
                  </span>
                  <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink)]">
                    {statusLabels[ticket.status]}
                  </span>
                </div>
                {isManagement && (
                  <button
                    type="button"
                    disabled={isOffline}
                    onClick={() => {
                      setEditing(ticket);
                      setEditStatus(ticket.status);
                      setEditAssignee(ticket.assignee_name ?? "");
                    }}
                    className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    Gerenciar
                  </button>
                )}
              </div>
              <h2 className="mt-2 text-base font-semibold text-[var(--ink)]">{ticket.title}</h2>
              <p className="mt-1 text-sm text-[var(--ink2)]">{ticket.description}</p>
              <p className="mt-2 text-xs text-[var(--muted)]">
                {ticket.condominium.name}
                {ticket.unit ? ` · ${ticket.unit.code}` : ""} · Categoria: {ticket.category} ·
                Responsável: {ticket.assignee_name || "A definir"}
              </p>
            </article>
          ))}
        </div>
      )}

      <Modal open={createOpen} title="Novo chamado" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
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
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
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
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Atualizar
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
