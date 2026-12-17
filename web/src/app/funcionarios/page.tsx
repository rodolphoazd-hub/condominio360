"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { EmployeeItem } from "@/lib/types";
import { BadgeCheck, Pencil, Phone, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const ROLE_TITLES = [
  "Porteiro",
  "Zelador",
  "Auxiliar de Limpeza",
  "Vigilante",
  "Manutenção",
  "Administrativo",
  "Outros",
];

const SHIFTS = ["Manhã", "Tarde", "Noite", "Comercial", "12x36 Diurno", "12x36 Noturno"];

const STATUS_LABELS: Record<EmployeeItem["status"], string> = {
  ativo: "Ativo",
  ferias: "Férias",
  afastado: "Afastado",
  desligado: "Desligado",
};

const STATUS_COLORS: Record<EmployeeItem["status"], string> = {
  ativo: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
  ferias: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]",
  afastado: "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]",
  desligado: "bg-[var(--badge-red-bg)] text-[var(--badge-red-fg)]",
};

export default function FuncionariosPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } =
    useAuth();

  const [items, setItems] = useState<EmployeeItem[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeItem | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState(ROLE_TITLES[0]);
  const [shift, setShift] = useState(SHIFTS[0]);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [document, setDocument] = useState("");
  const [hiredAt, setHiredAt] = useState("");
  const [status, setStatus] = useState<EmployeeItem["status"]>("ativo");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user || !isManagement) return;
    api
      .get<{ data: EmployeeItem[] }>("/employees", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          status: statusFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setItems(res.data.data))
      .catch(() => setItems([]));
  }, [user, isManagement, selectedCondominiumId, statusFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setName("");
    setRoleTitle(ROLE_TITLES[0]);
    setShift(SHIFTS[0]);
    setPhone("");
    setEmail("");
    setDocument("");
    setHiredAt("");
    setStatus("ativo");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(item: EmployeeItem) {
    setEditing(item);
    setName(item.name);
    setRoleTitle(item.role_title);
    setShift(item.shift ?? SHIFTS[0]);
    setPhone(item.phone ?? "");
    setEmail(item.email ?? "");
    setDocument(item.document ?? "");
    setHiredAt(item.hired_at ? item.hired_at.slice(0, 10) : "");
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
        role_title: roleTitle,
        shift: shift || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        document: document.trim() || null,
        hired_at: hiredAt || null,
        status,
        notes: notes.trim() || null,
      };
      if (editing) {
        await api.patch(`/employees/${editing.id}`, payload);
        notify("success", "Funcionário atualizado com sucesso.");
      } else {
        await api.post("/employees", payload);
        notify("success", "Funcionário cadastrado com sucesso.");
      }
      setModalOpen(false);
      load();
    } catch {
      notify("error", "Não foi possível salvar o funcionário.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item: EmployeeItem) {
    if (!window.confirm(`Deseja remover "${item.name}" do cadastro de funcionários?`)) return;
    try {
      await api.delete(`/employees/${item.id}`);
      notify("success", "Funcionário removido.");
      load();
    } catch {
      notify("error", "Sem permissão para remover este funcionário.");
    }
  }

  return (
    <AppShell title="Funcionários">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <BadgeCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Funcionários
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Gerencie a equipe do condomínio, cargos, turnos e contatos operacionais.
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
            Novo funcionário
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
                placeholder="Buscar por nome, cargo ou turno..."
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
              <option value="ativo">Ativo</option>
              <option value="ferias">Férias</option>
              <option value="afastado">Afastado</option>
              <option value="desligado">Desligado</option>
            </select>
          </div>

          {items.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              Nenhum funcionário cadastrado para o filtro atual.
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
                      <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-[var(--ink)]">{item.name}</h2>
                        <span className="rounded-full bg-[var(--track)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink2)]">
                          {item.role_title}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_COLORS[item.status]}`}
                        >
                          {STATUS_LABELS[item.status]}
                        </span>
                      </div>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                        {item.shift && <span>Turno: {item.shift}</span>}
                        {item.phone && (
                          <span className="inline-flex items-center gap-1 text-[var(--ink2)]">
                            <Phone className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" />
                            {item.phone}
                          </span>
                        )}
                        {item.hired_at && <span>Admissão: {item.hired_at.slice(0, 10)}</span>}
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
        title={editing ? "Editar funcionário" : "Novo funcionário"}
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
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Nome completo</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Cargo</label>
              <select
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {ROLE_TITLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Turno</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                {SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Telefone (opcional)
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                CPF / Documento (opcional)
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
                Data de admissão
              </label>
              <input
                type="date"
                value={hiredAt}
                onChange={(e) => setHiredAt(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EmployeeItem["status"])}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value="ativo">Ativo</option>
                <option value="ferias">Férias</option>
                <option value="afastado">Afastado</option>
                <option value="desligado">Desligado</option>
              </select>
            </div>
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
