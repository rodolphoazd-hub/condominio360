"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Announcement } from "@/lib/types";
import { Megaphone, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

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

export default function ComunicacaoPage() {
  const { user, selectedCondominiumId, hasPermission, isOffline, notify } = useAuth();
  const canManageAnnouncements = hasPermission("announcements.manage");
  const [items, setItems] = useState<Announcement[]>([]);
  const [query, setQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "pinned">("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<"all" | "management">("all");
  const [pinned, setPinned] = useState(false);

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: Announcement[] }>("/announcements", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          q: query || undefined,
          pinned_only: filterMode === "pinned" ? 1 : undefined,
        },
      })
      .then((res) => setItems(res.data.data))
      .catch(() => setItems([]));
  }, [user, selectedCondominiumId, query, filterMode]);

  useEffect(() => {
    load();
  }, [load]);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/announcements", {
        condominium_id: effectiveCondominiumId,
        title,
        body,
        audience,
        pinned,
      });
      setModalOpen(false);
      setTitle("");
      setBody("");
      setPinned(false);
      notify("success", "Comunicado publicado com sucesso.");
      load();
    } catch {
      notify("error", "Não foi possível publicar o comunicado.");
    }
  }

  async function handleTogglePin(item: Announcement) {
    try {
      await api.patch(`/announcements/${item.id}`, { pinned: !item.pinned });
      notify(
        "success",
        item.pinned ? "Comunicado desafixado." : "Comunicado fixado em destaque.",
      );
      load();
    } catch {
      notify("error", "Não foi possível atualizar o destaque do comunicado.");
    }
  }

  return (
    <AppShell title="Comunicados">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Megaphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Comunicados
            </h2>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Comunicados oficiais, atualizações e mensagens para os moradores.
          </p>
        </div>

        {canManageAnnouncements && (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novo comunicado
          </button>
        )}
      </div>

      {/* Unified Card: Filter Bar + Announcements List */}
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
              placeholder="Pesquisar comunicados..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2 pr-3.5 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar comunicados"
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as "all" | "pinned")}
            className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">Todos os comunicados</option>
            <option value="pinned">Somente em destaque</option>
          </select>
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            Nenhum comunicado encontrado para o filtro atual.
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
                    <Megaphone className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink)]">{item.title}</h3>
                      {item.pinned && (
                        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                          Destaque
                        </span>
                      )}
                      {item.audience === "management" && (
                        <span className="rounded-full bg-[var(--track)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink2)]">
                          Gestão
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink2)] sm:text-sm">
                      {item.body}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[var(--muted)]">
                      <span>{item.condominium.name}</span>
                      <span>Por {item.author.name}</span>
                      <span>{formatDate(item.created_at)}</span>
                    </p>
                  </div>
                </div>

                {canManageAnnouncements && (
                  <button
                    type="button"
                    disabled={isOffline}
                    onClick={() => handleTogglePin(item)}
                    className="shrink-0 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                  >
                    {item.pinned ? "Desafixar" : "Fixar"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={modalOpen} title="Novo comunicado" onClose={() => setModalOpen(false)}>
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
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Público</label>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as "all" | "management")}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              <option value="all">Todos os moradores</option>
              <option value="management">Apenas gestão</option>
            </select>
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
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Mensagem</label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--ink2)]">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
            />
            Fixar comunicado em destaque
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
              Publicar
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
