"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { MoveRequestItem } from "@/lib/types";
import axios from "axios";
import { Plus, Trash2, Truck } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const TIME_SLOTS = ["08:00 - 12:00", "13:00 - 17:00", "08:00 - 17:00"];

const STATUS_LABELS: Record<MoveRequestItem["status"], string> = {
  pendente: "Pendente",
  aprovada: "Aprovada",
  recusada: "Recusada",
  concluida: "Concluída",
};

const STATUS_COLORS: Record<MoveRequestItem["status"], string> = {
  pendente: "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]",
  aprovada: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
  recusada: "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)]",
  concluida: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]",
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatDate(iso: string): string {
  const parsed = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return dateFormatter.format(parsed);
}

export default function MudancasPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } =
    useAuth();

  const [items, setItems] = useState<MoveRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [reviewing, setReviewing] = useState<MoveRequestItem | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [type, setType] = useState<MoveRequestItem["type"]>("entrada");
  const [moveDate, setMoveDate] = useState(() =>
    new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
  );
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [carrierName, setCarrierName] = useState("");
  const [carrierPhone, setCarrierPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [reviewStatus, setReviewStatus] = useState<MoveRequestItem["status"]>("aprovada");
  const [reviewNotes, setReviewNotes] = useState("");

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: MoveRequestItem[] }>("/move-requests", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          status: statusFilter || undefined,
        },
      })
      .then((res) => setItems(res.data.data))
      .catch(() => setItems([]));
  }, [user, selectedCondominiumId, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/move-requests", {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        type,
        move_date: moveDate,
        time_slot: timeSlot,
        carrier_name: carrierName.trim() || null,
        carrier_phone: carrierPhone.trim() || null,
        notes: notes.trim() || null,
      });
      setCreateOpen(false);
      setCarrierName("");
      setCarrierPhone("");
      setNotes("");
      notify("success", "Solicitação de mudança enviada para análise da gestão.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível enviar a solicitação de mudança.";
      notify("error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReview(event: FormEvent) {
    event.preventDefault();
    if (!reviewing) return;
    setSubmitting(true);
    try {
      await api.patch(`/move-requests/${reviewing.id}`, {
        status: reviewStatus,
        management_notes: reviewNotes.trim() || null,
      });
      setReviewing(null);
      notify("success", "Solicitação de mudança atualizada.");
      load();
    } catch {
      notify("error", "Erro ao atualizar solicitação.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(item: MoveRequestItem) {
    if (!window.confirm(`Deseja cancelar a solicitação de mudança para ${formatDate(item.move_date)}?`)) {
      return;
    }
    try {
      await api.delete(`/move-requests/${item.id}`);
      notify("success", "Solicitação cancelada.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível cancelar a solicitação.";
      notify("error", msg);
    }
  }

  return (
    <AppShell title="Solicitar mudança">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Solicitar mudança
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Agende entrada ou saída de mudança, informe a transportadora e acompanhe a aprovação.
          </p>
        </div>

        <button
          type="button"
          disabled={isOffline}
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova solicitação
        </button>
      </div>

      {/* Unified Card */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] p-5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">Solicitações de mudança</h2>
            <p className="text-xs text-[var(--muted)]">
              A portaria e o elevador de serviço são liberados após aprovação da gestão.
            </p>
          </div>

          <select
            aria-label="Filtrar por status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Todos os status</option>
            <option value="pendente">Pendente</option>
            <option value="aprovada">Aprovada</option>
            <option value="recusada">Recusada</option>
            <option value="concluida">Concluída</option>
          </select>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <Truck className="h-7 w-7 text-[var(--muted)]/70" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
              Nenhuma solicitação de mudança
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Clique em &ldquo;Nova solicitação&rdquo; para agendar uma mudança de entrada ou saída.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)] px-5">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-4 py-5 sm:flex-nowrap"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                    <Truck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink)]">
                        {item.type === "entrada" ? "Mudança de entrada" : "Mudança de saída"} ·{" "}
                        {formatDate(item.move_date)} ({item.time_slot})
                      </h3>
                    </div>
                    {item.carrier_name && (
                      <p className="mt-1 text-xs text-[var(--ink2)]">
                        Transportadora: {item.carrier_name}
                        {item.carrier_phone ? ` · ${item.carrier_phone}` : ""}
                      </p>
                    )}
                    {item.notes && (
                      <p className="mt-1 text-xs text-[var(--ink2)]">{item.notes}</p>
                    )}
                    {item.management_notes && (
                      <div className="mt-2 rounded-xl border border-[var(--banner-border)] bg-[var(--banner-bg)] px-3 py-2 text-xs text-[var(--ink)]">
                        <strong className="font-semibold text-[var(--accent)]">
                          Retorno da gestão:{" "}
                        </strong>
                        {item.management_notes}
                      </div>
                    )}
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                      {item.unit && <span>{item.unit.code}</span>}
                      <span>{item.condominium.name}</span>
                      <span>Solicitado por {item.user.name}</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_COLORS[item.status]}`}
                  >
                    {STATUS_LABELS[item.status]}
                  </span>
                  {isManagement && (
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => {
                        setReviewing(item);
                        setReviewStatus(item.status === "pendente" ? "aprovada" : item.status);
                        setReviewNotes(item.management_notes ?? "");
                      }}
                      className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      Avaliar
                    </button>
                  )}
                  {(isManagement || item.status === "pendente") && (
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => handleCancel(item)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--red)]/30 px-2.5 py-1.5 text-xs font-semibold text-[var(--red)] transition hover:bg-[var(--badge-red-bg)] disabled:opacity-50"
                      aria-label="Cancelar solicitação"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={createOpen} title="Nova solicitação de mudança" onClose={() => setCreateOpen(false)}>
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
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink2)]">Tipo</label>
            <div className="grid grid-cols-2 gap-2">
              {(["entrada", "saida"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setType(opt)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    type === opt
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--line)] bg-[var(--bg)] text-[var(--ink2)]"
                  }`}
                >
                  {opt === "entrada" ? "Mudança de entrada" : "Mudança de saída"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Data prevista</label>
              <input
                type="date"
                required
                value={moveDate}
                onChange={(e) => setMoveDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Janela de horário</label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Transportadora (opcional)
              </label>
              <input
                value={carrierName}
                onChange={(e) => setCarrierName(e.target.value)}
                placeholder="Nome da empresa ou motorista"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Telefone da transportadora
              </label>
              <input
                value={carrierPhone}
                onChange={(e) => setCarrierPhone(e.target.value)}
                placeholder="(11) 99999-0000"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Observações (opcional)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Placa do caminhão, necessidade de proteção do elevador, etc."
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
              disabled={submitting}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {submitting ? "Enviando..." : "Enviar solicitação"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(reviewing)}
        title="Avaliar solicitação de mudança"
        onClose={() => setReviewing(null)}
      >
        <form onSubmit={handleReview} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Decisão</label>
            <select
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value as MoveRequestItem["status"])}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              <option value="pendente">Pendente</option>
              <option value="aprovada">Aprovada</option>
              <option value="recusada">Recusada</option>
              <option value="concluida">Concluída</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Observação da gestão
            </label>
            <textarea
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Ex.: Elevador de serviço reservado e portaria avisada."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviewing(null)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {submitting ? "Salvando..." : "Salvar decisão"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
