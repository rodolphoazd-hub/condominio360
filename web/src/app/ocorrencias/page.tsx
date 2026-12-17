"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { OccurrenceItem } from "@/lib/types";
import { AlertTriangle, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const STATUS_LABELS: Record<OccurrenceItem["status"], string> = {
  registrada: "Registrada",
  em_analise: "Em análise",
  resolvida: "Resolvida",
  arquivada: "Arquivada",
};

const STATUS_COLORS: Record<OccurrenceItem["status"], string> = {
  registrada: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]",
  em_analise: "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]",
  resolvida: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
  arquivada: "bg-[var(--track)] text-[var(--ink2)]",
};

const CATEGORIES = [
  "Barulho",
  "Estacionamento",
  "Área comum",
  "Segurança",
  "Convivência",
  "Outros",
];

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

export default function OcorrenciasPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } =
    useAuth();

  const [items, setItems] = useState<OccurrenceItem[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<OccurrenceItem | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [occurredAt, setOccurredAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editStatus, setEditStatus] = useState<OccurrenceItem["status"]>("em_analise");
  const [editResponse, setEditResponse] = useState("");

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: OccurrenceItem[] }>("/occurrences", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          status: statusFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setItems(res.data.data))
      .catch(() => setItems([]));
  }, [user, selectedCondominiumId, statusFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{ data: OccurrenceItem }>("/occurrences", {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        category,
        title,
        location: location.trim() || null,
        occurred_at: occurredAt,
        description,
      });
      setCreateOpen(false);
      setTitle("");
      setLocation("");
      setDescription("");
      notify("success", `Ocorrência ${res.data.data.protocol} registrada com sucesso.`);
      load();
    } catch {
      notify("error", "Não foi possível registrar a ocorrência.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setSubmitting(true);
    try {
      await api.patch(`/occurrences/${editing.id}`, {
        status: editStatus,
        management_response: editResponse.trim() || null,
      });
      setEditing(null);
      notify("success", "Ocorrência atualizada com sucesso.");
      load();
    } catch {
      notify("error", "Erro ao atualizar ocorrência.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell title="Registro de ocorrência">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Registro de ocorrência
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Registre ocorrências de convivência no livro digital e acompanhe o retorno da gestão.
          </p>
        </div>

        <button
          type="button"
          disabled={isOffline}
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Nova ocorrência
        </button>
      </div>

      {/* Unified Card */}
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
              placeholder="Buscar por protocolo, título ou local..."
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
            <option value="registrada">Registrada</option>
            <option value="em_analise">Em análise</option>
            <option value="resolvida">Resolvida</option>
            <option value="arquivada">Arquivada</option>
          </select>
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            Nenhuma ocorrência registrada para o filtro atual.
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
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-[var(--ink)]">{item.title}</h2>
                      <span className="rounded-full bg-[var(--track)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink2)]">
                        {item.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink2)] sm:text-sm">
                      {item.description}
                    </p>
                    {item.management_response && (
                      <div className="mt-2.5 rounded-xl border border-[var(--banner-border)] bg-[var(--banner-bg)] px-3 py-2 text-xs text-[var(--ink)]">
                        <strong className="font-semibold text-[var(--accent)]">
                          Retorno da gestão:{" "}
                        </strong>
                        {item.management_response}
                      </div>
                    )}
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                      <span className="font-semibold text-[var(--ink2)]">{item.protocol}</span>
                      {item.location && <span>Local: {item.location}</span>}
                      <span>Ocorrido em {formatDate(item.occurred_at)}</span>
                      {item.unit && <span>{item.unit.code}</span>}
                      <span>{item.condominium.name}</span>
                      <span>Por {item.user.name}</span>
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
                        setEditing(item);
                        setEditStatus(item.status);
                        setEditResponse(item.management_response ?? "");
                      }}
                      className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      Responder
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={createOpen} title="Registrar ocorrência" onClose={() => setCreateOpen(false)}>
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
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Data do fato</label>
              <input
                type="date"
                required
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Assunto</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Som alto após o horário de silêncio"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Local (opcional)
            </label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ex.: Bloco A · Hall do 5º andar"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Relato</label>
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
              disabled={submitting}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {submitting ? "Registrando..." : "Registrar ocorrência"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editing)}
        title={`Responder ${editing?.protocol ?? ""}`}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Status</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as OccurrenceItem["status"])}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              <option value="registrada">Registrada</option>
              <option value="em_analise">Em análise</option>
              <option value="resolvida">Resolvida</option>
              <option value="arquivada">Arquivada</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Retorno da gestão
            </label>
            <textarea
              rows={4}
              value={editResponse}
              onChange={(e) => setEditResponse(e.target.value)}
              placeholder="Descreva a providência tomada ou orientação ao morador."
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
              disabled={submitting}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {submitting ? "Salvando..." : "Salvar retorno"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
