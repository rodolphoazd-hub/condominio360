"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { MaintenanceOrder } from "@/lib/types";
import { Plus } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const COLUMNS: Array<{ key: MaintenanceOrder["status"]; label: string }> = [
  { key: "planejada", label: "Planejada" },
  { key: "em_execucao", label: "Em execução" },
  { key: "concluida", label: "Concluída" },
];

export default function ManutencaoPage() {
  const { user, selectedCondominiumId, isManagement, isOffline, notify } = useAuth();
  const [orders, setOrders] = useState<MaintenanceOrder[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [type, setType] = useState<"preventiva" | "corretiva">("preventiva");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeName, setAssigneeName] = useState("");
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10));
  const [isPublic, setIsPublic] = useState(true);

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: MaintenanceOrder[] }>("/maintenance-orders", {
        params: selectedCondominiumId ? { condominium_id: selectedCondominiumId } : undefined,
      })
      .then((res) => setOrders(res.data.data))
      .catch(() => setOrders([]));
  }, [user, selectedCondominiumId]);

  useEffect(() => {
    load();
  }, [load]);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/maintenance-orders", {
        condominium_id: effectiveCondominiumId,
        type,
        title,
        description,
        assignee_name: assigneeName,
        due_date: dueDate,
        is_public: isPublic,
      });
      setModalOpen(false);
      setTitle("");
      setDescription("");
      setAssigneeName("");
      notify("success", "Ordem de serviço criada.");
      load();
    } catch {
      notify("error", "Não foi possível criar a ordem de serviço.");
    }
  }

  async function handleMove(order: MaintenanceOrder, status: MaintenanceOrder["status"]) {
    try {
      await api.patch(`/maintenance-orders/${order.id}`, { status });
      notify("success", "Status da manutenção atualizado.");
      load();
    } catch {
      notify("error", "Erro ao atualizar status.");
    }
  }

  return (
    <AppShell
      title="Manutenção"
      subtitle="Quadro de ordens de serviço preventivas e corretivas por estado."
      action={
        isManagement ? (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Nova ordem
          </button>
        ) : null
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const colItems = orders.filter((o) => o.status === col.key);
          return (
            <section
              key={col.key}
              className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--ink)]">{col.label}</h2>
                <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink2)]">
                  {colItems.length}
                </span>
              </div>

              <div className="space-y-3">
                {colItems.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--line)] p-4 text-center text-xs text-[var(--muted)]">
                    Nenhuma ordem nesta coluna.
                  </p>
                ) : (
                  colItems.map((order) => (
                    <article
                      key={order.id}
                      className="rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]">
                          {order.type}
                        </span>
                        <span className="text-[var(--muted)]">Prazo: {order.due_date}</span>
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-[var(--ink)]">{order.title}</h3>
                      <p className="mt-1 text-xs text-[var(--ink2)]">{order.description}</p>
                      <p className="mt-2 text-[11px] text-[var(--muted)]">
                        {order.condominium.name} · {order.assignee_name}
                      </p>

                      {isManagement && (
                        <div className="mt-3">
                          <select
                            aria-label={`Alterar status de ${order.title}`}
                            disabled={isOffline}
                            value={order.status}
                            onChange={(e) =>
                              handleMove(order, e.target.value as MaintenanceOrder["status"])
                            }
                            className="w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                          >
                            <option value="planejada">Planejada</option>
                            <option value="em_execucao">Em execução</option>
                            <option value="concluida">Concluída</option>
                          </select>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      <Modal open={modalOpen} title="Nova ordem de serviço" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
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
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Tipo</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "preventiva" | "corretiva")}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                <option value="preventiva">Preventiva</option>
                <option value="corretiva">Corretiva</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Prazo</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Título</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Responsável / Fornecedor</label>
            <input
              required
              value={assigneeName}
              onChange={(e) => setAssigneeName(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Descrição</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--ink2)]">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Visível para moradores
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Criar ordem
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
