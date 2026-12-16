"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { DocumentItem } from "@/lib/types";
import { Download, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export default function DocumentosPage() {
  const { user, selectedCondominiumId, isManagement, isOffline, notify } = useAuth();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Normas");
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
    <AppShell
      title="Documentos"
      subtitle="Catálogo de atas, normas e contratos com visibilidade controlada por perfil."
      action={
        isManagement ? (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Cadastrar documento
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
            placeholder="Pesquisar documento..."
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2.5 pr-4 pl-10 text-sm focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filtrar por categoria"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-sm text-[var(--ink)]"
        >
          <option value="">Todas as categorias</option>
          <option value="Normas">Normas</option>
          <option value="Atas">Atas</option>
          <option value="Contratos">Contratos</option>
          <option value="Financeiro">Financeiro</option>
        </select>
      </div>

      {docs.length === 0 ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Nenhum documento disponível para este filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <article
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-medium text-[var(--accent)]">
                    {doc.category}
                  </span>
                  <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 text-[var(--ink2)]">
                    {doc.visibility === "public" ? "Público" : "Restrito à gestão"}
                  </span>
                  <span className="text-[var(--muted)]">
                    {doc.condominium.name} · {doc.published_at}
                  </span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-[var(--ink)]">{doc.title}</h2>
                {doc.summary && <p className="mt-1 text-sm text-[var(--ink2)]">{doc.summary}</p>}
              </div>
              <button
                type="button"
                onClick={() => handleDownload(doc)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
              >
                <Download className="h-4 w-4" />
                Baixar resumo
              </button>
            </article>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title="Cadastrar metadados de documento" onClose={() => setModalOpen(false)}>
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
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Título</label>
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
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                <option value="public">Público</option>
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
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Salvar
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
