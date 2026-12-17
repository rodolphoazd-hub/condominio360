"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { Announcement } from "@/lib/types";
import { Pin, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export default function ComunicacaoPage() {
  const { user, selectedCondominiumId, isManagement, isOffline, notify } = useAuth();
  const [items, setItems] = useState<Announcement[]>([]);
  const [query, setQuery] = useState("");
  const [pinnedOnly, setPinnedOnly] = useState(false);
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
          pinned_only: pinnedOnly ? 1 : undefined,
        },
      })
      .then((res) => setItems(res.data.data))
      .catch(() => setItems([]));
  }, [user, selectedCondominiumId, query, pinnedOnly]);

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

  return (
    <AppShell
      title="Comunicação"
      subtitle="Comunicados oficiais ordenados por destaque e data, com segmentação por público."
      action={
        isManagement ? (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Novo comunicado
          </button>
        ) : null
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar por título ou mensagem..."
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2.5 pr-4 pl-10 text-sm focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink2)]">
          <input
            type="checkbox"
            checked={pinnedOnly}
            onChange={(e) => setPinnedOnly(e.target.checked)}
          />
          Somente fixados
        </label>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Nenhum comunicado encontrado para o filtro atual.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {item.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)]">
                      <Pin className="h-3 w-3" /> Fixado
                    </span>
                  )}
                  <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink2)]">
                    {item.audience === "all" ? "Todos os moradores" : "Gestão interna"}
                  </span>
                </div>
                <span className="text-xs text-[var(--muted)]">
                  {item.condominium.name} · {item.author.name}
                </span>
              </div>
              <h2 className="mt-2.5 text-base font-semibold text-[var(--ink)]">{item.title}</h2>
              <p className="mt-1.5 text-sm text-[var(--ink2)]">{item.body}</p>
            </article>
          ))}
        </div>
      )}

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
            Fixar comunicado no topo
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
