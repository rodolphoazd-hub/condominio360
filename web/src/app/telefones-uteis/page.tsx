"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { UsefulContactItem } from "@/lib/types";
import { Clock, MessageCircle, Pencil, Phone, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const CATEGORIES = ["Portaria", "Emergência", "Administração", "Manutenção", "Serviços"];

function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, "");
}

export default function TelefonesUteisPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } =
    useAuth();

  const [contacts, setContacts] = useState<UsefulContactItem[]>([]);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UsefulContactItem | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [hours, setHours] = useState("");
  const [notes, setNotes] = useState("");
  const [isEmergency, setIsEmergency] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: UsefulContactItem[] }>("/useful-contacts", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          category: categoryFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setContacts(res.data.data))
      .catch(() => setContacts([]));
  }, [user, selectedCondominiumId, categoryFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setName("");
    setCategory(CATEGORIES[0]);
    setPhone("");
    setWhatsapp("");
    setHours("");
    setNotes("");
    setIsEmergency(false);
    setModalOpen(true);
  }

  function openEdit(contact: UsefulContactItem) {
    setEditing(contact);
    setName(contact.name);
    setCategory(contact.category);
    setPhone(contact.phone);
    setWhatsapp(contact.whatsapp ?? "");
    setHours(contact.hours ?? "");
    setNotes(contact.notes ?? "");
    setIsEmergency(contact.is_emergency);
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
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || null,
        hours: hours.trim() || null,
        notes: notes.trim() || null,
        is_emergency: isEmergency,
      };

      if (editing) {
        await api.patch(`/useful-contacts/${editing.id}`, payload);
        notify("success", "Contato atualizado com sucesso.");
      } else {
        await api.post("/useful-contacts", payload);
        notify("success", "Telefone útil cadastrado com sucesso.");
      }
      setModalOpen(false);
      load();
    } catch {
      notify("error", "Não foi possível salvar o telefone útil.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(contact: UsefulContactItem) {
    if (!window.confirm(`Deseja remover "${contact.name}" dos telefones úteis?`)) return;
    try {
      await api.delete(`/useful-contacts/${contact.id}`);
      notify("success", "Contato removido.");
      load();
    } catch {
      notify("error", "Sem permissão para remover este contato.");
    }
  }

  return (
    <AppShell title="Telefones úteis">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Phone className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Telefones úteis
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Contatos da portaria, administração, manutenção e emergências do condomínio.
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
            Novo contato
          </button>
        )}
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
              placeholder="Pesquisar contato ou telefone..."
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

        {contacts.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            Nenhum telefone útil cadastrado para o filtro atual.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)] px-5">
            {contacts.map((contact) => {
              const waDigits = contact.whatsapp ? digitsOnly(contact.whatsapp) : "";
              return (
                <li
                  key={contact.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5 sm:flex-nowrap"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        contact.is_emergency
                          ? "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)]"
                          : "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]"
                      }`}
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-[var(--ink)]">{contact.name}</h2>
                        <span className="rounded-full bg-[var(--track)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink2)]">
                          {contact.category}
                        </span>
                        {contact.is_emergency && (
                          <span className="rounded-full bg-[var(--badge-red-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--badge-red-fg)]">
                            Emergência
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[var(--accent)]">
                        {contact.phone}
                      </p>
                      {contact.notes && (
                        <p className="mt-1 text-xs text-[var(--ink2)]">{contact.notes}</p>
                      )}
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                        {contact.hours && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {contact.hours}
                          </span>
                        )}
                        <span>{contact.condominium.name}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <a
                      href={`tel:${digitsOnly(contact.phone)}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      Ligar
                    </a>
                    {waDigits && (
                      <a
                        href={`https://wa.me/55${waDigits}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:opacity-90"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp
                      </a>
                    )}
                    {isManagement && (
                      <>
                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => openEdit(contact)}
                          className="rounded-xl border border-[var(--line)] p-1.5 text-[var(--ink2)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                          aria-label={`Editar ${contact.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => handleDelete(contact)}
                          className="rounded-xl border border-[var(--red)]/30 p-1.5 text-[var(--red)] transition hover:bg-[var(--badge-red-bg)] disabled:opacity-50"
                          aria-label={`Remover ${contact.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Modal
        open={modalOpen}
        title={editing ? "Editar telefone útil" : "Novo telefone útil"}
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
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Nome</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Portaria 24h"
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
                placeholder="Ex.: (11) 3333-4444"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                WhatsApp (opcional)
              </label>
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Ex.: (11) 99999-8888"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Horário de atendimento (opcional)
            </label>
            <input
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="Ex.: 24 horas ou Seg–Sex 08h às 18h"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Observação (opcional)
            </label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Ramal 101 na guarita principal"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--ink2)]">
            <input
              type="checkbox"
              checked={isEmergency}
              onChange={(e) => setIsEmergency(e.target.checked)}
            />
            Destacar como contato de emergência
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
