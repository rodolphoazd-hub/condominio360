"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { VehicleItem } from "@/lib/types";
import axios from "axios";
import { Bike, Car, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const TYPE_META: Record<
  VehicleItem["type"],
  { label: string; badge: string; icon: typeof Car }
> = {
  carro: {
    label: "Carro",
    badge: "bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]",
    icon: Car,
  },
  moto: {
    label: "Moto",
    badge: "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]",
    icon: Bike,
  },
  bicicleta: {
    label: "Bicicleta",
    badge: "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]",
    icon: Bike,
  },
};

export default function VeiculosPage() {
  const { user, selectedCondominiumId, canSwitchCondominium, isOffline, notify } = useAuth();

  const [items, setItems] = useState<VehicleItem[]>([]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"" | VehicleItem["type"]>("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleItem | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [type, setType] = useState<VehicleItem["type"]>("carro");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [plate, setPlate] = useState("");
  const [parkingSpot, setParkingSpot] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: VehicleItem[] }>("/vehicles", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          type: typeFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setItems(res.data.data))
      .catch(() => setItems([]));
  }, [user, selectedCondominiumId, typeFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate(defaultType: VehicleItem["type"] = "carro") {
    setEditing(null);
    setType(defaultType);
    setBrand("");
    setModel("");
    setColor("");
    setPlate("");
    setParkingSpot("");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(item: VehicleItem) {
    setEditing(item);
    setType(item.type);
    setBrand(item.brand ?? "");
    setModel(item.model);
    setColor(item.color);
    setPlate(item.plate ?? "");
    setParkingSpot(item.parking_spot ?? "");
    setNotes(item.notes ?? "");
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        type,
        brand: brand.trim() || null,
        model: model.trim(),
        color: color.trim(),
        plate: plate.trim() || null,
        parking_spot: parkingSpot.trim() || null,
        notes: notes.trim() || null,
      };

      if (editing) {
        await api.patch(`/vehicles/${editing.id}`, payload);
        notify("success", "Cadastro atualizado com sucesso.");
      } else {
        await api.post("/vehicles", payload);
        notify("success", "Veículo/bicicleta cadastrado com sucesso.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível salvar o cadastro.";
      notify("error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item: VehicleItem) {
    const label = [item.brand, item.model].filter(Boolean).join(" ");
    if (!window.confirm(`Deseja remover "${label}" do cadastro?`)) return;
    try {
      await api.delete(`/vehicles/${item.id}`);
      notify("success", "Cadastro removido.");
      load();
    } catch {
      notify("error", "Sem permissão para remover este cadastro.");
    }
  }

  const totalCars = items.filter((i) => i.type === "carro").length;
  const totalMotorcycles = items.filter((i) => i.type === "moto").length;
  const totalBikes = items.filter((i) => i.type === "bicicleta").length;

  return (
    <AppShell title="Veículos e bicicletas">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Car className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Veículos e bicicletas
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Cadastre carros, motos e bicicletas vinculados à sua unidade para controle de acesso e garagem.
          </p>
        </div>

        <button
          type="button"
          disabled={isOffline}
          onClick={() => openCreate("carro")}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo cadastro
        </button>
      </div>

      {/* Summary Counters */}
      <section aria-label="Resumo da frota" className="mb-5 grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--muted)]">Carros</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--badge-blue-bg)] text-[var(--badge-blue-fg)]">
              <Car className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">{totalCars}</p>
        </article>

        <article className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--muted)]">Motos</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]">
              <Bike className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">{totalMotorcycles}</p>
        </article>

        <article className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[var(--muted)]">Bicicletas</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]">
              <Bike className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--ink)]">{totalBikes}</p>
        </article>
      </section>

      {/* Unified Card: Filter Bar + List */}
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
              placeholder="Buscar por modelo, marca, placa ou vaga..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2 pr-3.5 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por tipo"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "" | VehicleItem["type"])}
            className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Todos os tipos</option>
            <option value="carro">Carros</option>
            <option value="moto">Motos</option>
            <option value="bicicleta">Bicicletas</option>
          </select>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <Car className="h-7 w-7 text-[var(--muted)]/70" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
              Nenhum veículo ou bicicleta cadastrado
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Clique em &ldquo;Novo cadastro&rdquo; para registrar seu carro, moto ou bicicleta.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)] px-5">
            {items.map((item) => {
              const meta = TYPE_META[item.type];
              const ItemIcon = meta.icon;
              const displayName = [item.brand, item.model].filter(Boolean).join(" ");
              return (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5 sm:flex-nowrap"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                      <ItemIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-[var(--ink)]">{displayName}</h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                        {item.plate && (
                          <span className="rounded-md bg-[var(--track)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
                            {item.plate}
                          </span>
                        )}
                      </div>
                      {item.notes && (
                        <p className="mt-1 text-xs text-[var(--ink2)]">{item.notes}</p>
                      )}
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                        <span>Cor: {item.color}</span>
                        {item.parking_spot && <span>Vaga/Local: {item.parking_spot}</span>}
                        {item.unit && <span>Unidade: {item.unit.code}</span>}
                        <span>{item.condominium.name}</span>
                        <span>Titular: {item.user.name}</span>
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
              );
            })}
          </ul>
        )}
      </section>

      <Modal
        open={modalOpen}
        title={editing ? "Editar veículo ou bicicleta" : "Novo veículo ou bicicleta"}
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
            <label className="mb-1.5 block text-xs font-medium text-[var(--ink2)]">Tipo</label>
            <div className="grid grid-cols-3 gap-2">
              {(["carro", "moto", "bicicleta"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setType(option)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    type === option
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--line)] bg-[var(--bg)] text-[var(--ink2)] hover:border-[var(--accent)]/50"
                  }`}
                >
                  {TYPE_META[option].label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Marca</label>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder={type === "bicicleta" ? "Ex.: Caloi, Sense" : "Ex.: Toyota, Honda"}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Modelo</label>
              <input
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={type === "bicicleta" ? "Ex.: Moab Aro 29" : "Ex.: Corolla, CG 160"}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Cor</label>
              <input
                required
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Ex.: Prata, Preta"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                {type === "bicicleta" ? "Série / Identificação (opcional)" : "Placa"}
              </label>
              <input
                required={type !== "bicicleta"}
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                placeholder={type === "bicicleta" ? "Ex.: TAG-042" : "Ex.: ABC1D23"}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm uppercase text-[var(--ink)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              {type === "bicicleta" ? "Bicicletário / Local (opcional)" : "Vaga de garagem (opcional)"}
            </label>
            <input
              value={parkingSpot}
              onChange={(e) => setParkingSpot(e.target.value)}
              placeholder={type === "bicicleta" ? "Ex.: Bicicletário G1 - Gancho 8" : "Ex.: Vaga G1-14"}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Observações (opcional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Informações adicionais como adesivo, tag de acesso ou características."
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
