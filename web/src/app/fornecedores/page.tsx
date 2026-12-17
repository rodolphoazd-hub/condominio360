"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { SupplierItem } from "@/lib/types";
import { Briefcase, Mail, Pencil, Phone, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const CATEGORIES = [
  "Elevadores",
  "Elétrica",
  "Hidráulica",
  "Segurança",
  "Limpeza",
  "Jardinagem",
  "Obras",
  "Outros",
];

export default function FornecedoresPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } =
    useAuth();

  const [items, setItems] = useState<SupplierItem[]>([]);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SupplierItem | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [document, setDocument] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<SupplierItem["status"]>("ativo");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user || !isManagement) return;
    api
      .get<{ data: SupplierItem[] }>("/suppliers", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          category: categoryFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setItems(res.data.data))
      .catch(() => setItems([]));
  }, [user, isManagement, selectedCondominiumId, categoryFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setName("");
    setCategory(CATEGORIES[0]);
    setDocument("");
    setContactName("");
    setPhone("");
    setEmail("");
    setStatus("ativo");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(item: SupplierItem) {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setDocument(item.document ?? "");
    setContactName(item.contact_name ?? "");
    setPhone(item.phone);
    setEmail(item.email ?? "");
    setStatus(item.status);
    setNotes(item.notes ?? "");
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        name: name.trim(),
        category,
        document: document.trim() || null,
        contact_name: contactName.trim() || null,
        phone: phone.trim(),
        email: email.trim() || null,
        status,
        notes: notes.trim() || null,
      };
      if (editing) {
        await api.patch(`/suppliers/${editing.id}`, payload);
        notify("success", "Fornecedor atualizado com sucesso.");
      } else {
        await api.post("/suppliers", payload);
        notify("success", "Fornecedor cadastrado com sucesso.");
      }
      setModalOpen(false);
      load();
    } catch {
      notify("error", "Não foi possível salvar o fornecedor.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item: SupplierItem) {
    if (!window.confirm(`Deseja remover o fornecedor "${item.name}"?`)) return;
    try {
      await api.delete(`/suppliers/${item.id}`);
      notify("success", "Fornecedor removido.");
      load();
    } catch {
      notify("error", "Sem permissão para remover este fornecedor.");
    }
  }

  return (
    <AppShell title="Fornecedores">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Briefcase className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Fornecedores
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Cadastre empresas parceiras, prestadores de serviço e contatos técnicos do condomínio.
          </p>
        </div>

        {isManagement && (
          <button
            type="button"
            disabled={isOffline}
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novo fornecedor
          </button>
        )}
      </div>

      {!isManagement ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Este cadastro é exclusivo para síndico e gestão do condomínio.
        </div>
      ) : (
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
                placeholder="Buscar por nome, CNPJ ou contato..."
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
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {items.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              Nenhum fornecedor cadastrado para o filtro atual.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)] px-5">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5 sm:flex-nowrap"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                      <Briefcase className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-[var(--ink)]">{item.name}</h2>
                        <span className="rounded-full bg-[var(--track)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink2)]">
                          {item.category}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            item.status === "ativo"
                              ? "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]"
                              : "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)]"
                          }`}
                        >
                          {item.status === "ativo" ? "Ativo" : "Inativo"}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink2)]">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                          {item.phone}
                        </span>
                        {item.email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                            {item.email}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                        {item.contact_name && <span>Contato: {item.contact_name}</span>}
                        {item.document && <span>Doc.: {item.document}</span>}
                        <span>{item.condominium.name}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Editar
                    </button>
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => handleDelete(item)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--red)]/30 px-3 py-1.5 text-xs font-semibold text-[var(--red)] transition hover:bg-[var(--badge-red-bg)] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Modal
        open={modalOpen}
        title={editing ? "Editar fornecedor" : "Novo fornecedor"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editing && canSwitchCondominium && (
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
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Empresa / Prestador
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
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
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Telefone</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 3333-4444"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                CNPJ / CPF (opcional)
              </label>
              <input
                value={document}
                onChange={(e) => setDocument(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Nome do contato (opcional)
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                E-mail (opcional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SupplierItem["status"])}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Observações (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              disabled={submitting}
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-50"
            >
              {submitting ? "Salvando..." : editing ? "Salvar alterações" : "Cadastrar"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
