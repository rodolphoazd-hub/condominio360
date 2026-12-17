"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DocumentItem } from "@/lib/types";
import { Download, Folder, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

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

export default function DocumentosPage() {
  const { user, selectedCondominiumId, hasPermission, isOffline, notify } = useAuth();
  const canManageDocuments = hasPermission("documents.manage");

  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Regulamentos");
  const [visibility, setVisibility] = useState<"public" | "management">("public");
  const [summary, setSummary] = useState("");

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: DocumentItem[] }>("/documents", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          category: categoryFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setDocs(res.data.data))
      .catch(() => setDocs([]));
  }, [user, selectedCondominiumId, categoryFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/documents", {
        condominium_id: effectiveCondominiumId,
        title,
        category,
        visibility,
        summary,
      });
      setModalOpen(false);
      setTitle("");
      setSummary("");
      notify("success", "Documento cadastrado com sucesso.");
      load();
    } catch {
      notify("error", "Não foi possível cadastrar o documento.");
    }
  }

  async function handleDownload(doc: DocumentItem) {
    try {
      const res = await api.get<Blob>(`/documents/${doc.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `documento-${doc.id}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      notify("error", "Não foi possível baixar o documento.");
    }
  }

  return (
    <AppShell title="Central de documentos">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Folder className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Central de documentos
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Documentos essenciais do condomínio, atas e regulamentos organizados em um só lugar.
          </p>
        </div>

        {canManageDocuments && (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Cadastrar documento
          </button>
        )}
      </div>

      {/* Unified Card: Filter Bar + Documents List */}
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
              placeholder="Pesquisar documentos..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2 pr-3.5 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por categoria"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Todas as categorias</option>
            <option value="Regulamentos">Regulamentos</option>
            <option value="Orientações">Orientações</option>
            <option value="Normas">Normas</option>
            <option value="Atas">Atas</option>
            <option value="Contratos">Contratos</option>
            <option value="Financeiro">Financeiro</option>
          </select>
        </div>

        {docs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            Nenhum documento disponível para o filtro atual.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)] px-5">
            {docs.map((doc) => (
              <li
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-4 py-5 sm:flex-nowrap"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]">
                    <Folder className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--ink)]">{doc.title}</h2>
                    {doc.summary && (
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink2)]">
                        {doc.summary}
                      </p>
                    )}
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                      <span>{doc.category}</span>
                      <span>{doc.condominium.name}</span>
                      <span>{formatDate(doc.published_at)}</span>
                      <span>
                        {doc.visibility === "public"
                          ? "Público do condomínio"
                          : "Restrito à gestão"}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Baixar resumo
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={modalOpen}
        title="Cadastrar documento"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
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
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Título</label>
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
                <option value="Regulamentos">Regulamentos</option>
                <option value="Orientações">Orientações</option>
                <option value="Normas">Normas</option>
                <option value="Atas">Atas</option>
                <option value="Contratos">Contratos</option>
                <option value="Financeiro">Financeiro</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Visibilidade</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as "public" | "management")}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value="public">Público do condomínio</option>
                <option value="management">Restrito à gestão</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Resumo</label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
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
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Salvar
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
