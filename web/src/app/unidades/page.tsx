"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { UnitItem } from "@/lib/types";
import axios from "axios";
import { Building2, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export default function UnidadesPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } =
    useAuth();

  const [units, setUnits] = useState<UnitItem[]>([]);
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [block, setBlock] = useState("");
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user || !isManagement) return;
    api
      .get<{ data: UnitItem[] }>("/units", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          q: query || undefined,
        },
      })
      .then((res) => setUnits(res.data.data))
      .catch(() => setUnits([]));
  }, [user, isManagement, selectedCondominiumId, query]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/units", {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        block: block.trim() || null,
        number: number.trim(),
        code: code.trim() || null,
      });
      setModalOpen(false);
      setBlock("");
      setNumber("");
      setCode("");
      notify("success", "Unidade cadastrada com sucesso.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível cadastrar a unidade.";
      notify("error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(unit: UnitItem) {
    if (!window.confirm(`Deseja remover a unidade "${unit.code}"?`)) return;
    try {
      await api.delete(`/units/${unit.id}`);
      notify("success", "Unidade removida.");
      load();
    } catch {
      notify("error", "Sem permissão para remover esta unidade.");
    }
  }

  return (
    <AppShell title="Unidades">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Unidades
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Cadastre novas unidades e acompanhe os apartamentos ou casas do condomínio.
          </p>
        </div>

        {isManagement && (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova unidade
          </button>
        )}
      </div>

      {!isManagement ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-10 text-center text-sm text-[var(--muted)]">
          Este cadastro é exclusivo para síndico e gestão do condomínio.
        </div>
      ) : (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] p-5">
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por bloco, número ou código..."
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2 pr-3.5 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <span className="text-xs font-medium text-[var(--muted)]">
              {units.length} unidade(s) cadastrada(s)
            </span>
          </div>

          {units.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              Nenhuma unidade cadastrada para este filtro.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)] px-5">
              {units.map((unit) => (
                <li
                  key={unit.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 sm:flex-nowrap"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                      <Building2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--ink)]">{unit.code}</p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {unit.block ? `${unit.block} · ` : ""}Número {unit.number} ·{" "}
                        {unit.condominium.name}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isOffline}
                    onClick={() => handleDelete(unit)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--red)]/30 px-3 py-1.5 text-xs font-semibold text-[var(--red)] transition hover:bg-[var(--badge-red-bg)] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Modal open={modalOpen} title="Cadastrar nova unidade" onClose={() => setModalOpen(false)}>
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
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Bloco / Torre (opcional)
              </label>
              <input
                value={block}
                onChange={(e) => setBlock(e.target.value)}
                placeholder="Ex.: Bloco A"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Número</label>
              <input
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="Ex.: 101"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Identificação personalizada (opcional)
            </label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Deixe em branco para gerar automaticamente (Ex.: Bloco A · 101)"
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
              {submitting ? "Salvando..." : "Cadastrar unidade"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
