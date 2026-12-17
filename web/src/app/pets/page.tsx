"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { PetItem, UnitItem } from "@/lib/types";
import { PawPrint, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const SPECIES_LABELS: Record<PetItem["species"], string> = {
  cachorro: "Cachorro",
  gato: "Gato",
  ave: "Ave",
  outro: "Outro",
};

const SIZE_LABELS: Record<PetItem["size"], string> = {
  pequeno: "Porte pequeno",
  medio: "Porte médio",
  grande: "Porte grande",
};

export default function PetsPage() {
  const { user, selectedCondominiumId, isManagement, canSwitchCondominium, isOffline, notify } =
    useAuth();

  const [pets, setPets] = useState<PetItem[]>([]);
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [query, setQuery] = useState("");
  const [speciesFilter, setSpeciesFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PetItem | null>(null);

  const [condominiumId, setCondominiumId] = useState<number>(0);
  const [unitId, setUnitId] = useState<number>(0);
  const [name, setName] = useState("");
  const [species, setSpecies] = useState<PetItem["species"]>("cachorro");
  const [breed, setBreed] = useState("");
  const [size, setSize] = useState<PetItem["size"]>("pequeno");
  const [color, setColor] = useState("");
  const [vaccinated, setVaccinated] = useState(true);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveCondominiumId =
    condominiumId || selectedCondominiumId || user?.condominiums[0]?.id || 0;

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ data: PetItem[] }>("/pets", {
        params: {
          condominium_id: selectedCondominiumId ?? undefined,
          species: speciesFilter || undefined,
          q: query || undefined,
        },
      })
      .then((res) => setPets(res.data.data))
      .catch(() => setPets([]));
  }, [user, selectedCondominiumId, speciesFilter, query]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user || !isManagement) return;
    api
      .get<{ data: UnitItem[] }>("/units", {
        params: selectedCondominiumId ? { condominium_id: selectedCondominiumId } : undefined,
      })
      .then((res) => setUnits(res.data.data))
      .catch(() => setUnits([]));
  }, [user, isManagement, selectedCondominiumId]);

  function openCreate() {
    setEditing(null);
    setUnitId(0);
    setName("");
    setSpecies("cachorro");
    setBreed("");
    setSize("pequeno");
    setColor("");
    setVaccinated(true);
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(pet: PetItem) {
    setEditing(pet);
    setUnitId(pet.unit_id ?? 0);
    setName(pet.name);
    setSpecies(pet.species);
    setBreed(pet.breed ?? "");
    setSize(pet.size);
    setColor(pet.color ?? "");
    setVaccinated(pet.vaccinated);
    setNotes(pet.notes ?? "");
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        condominium_id: canSwitchCondominium ? effectiveCondominiumId : undefined,
        unit_id: isManagement && unitId > 0 ? unitId : undefined,
        name: name.trim(),
        species,
        breed: breed.trim() || null,
        size,
        color: color.trim() || null,
        vaccinated,
        notes: notes.trim() || null,
      };
      if (editing) {
        await api.patch(`/pets/${editing.id}`, payload);
        notify("success", "Pet atualizado com sucesso.");
      } else {
        await api.post("/pets", payload);
        notify("success", "Pet cadastrado com sucesso.");
      }
      setModalOpen(false);
      load();
    } catch {
      notify("error", "Não foi possível salvar o cadastro do pet.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(pet: PetItem) {
    if (!window.confirm(`Deseja remover "${pet.name}" do cadastro de pets?`)) return;
    try {
      await api.delete(`/pets/${pet.id}`);
      notify("success", "Pet removido.");
      load();
    } catch {
      notify("error", "Sem permissão para remover este pet.");
    }
  }

  return (
    <AppShell title="Pets">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <PawPrint className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Pets
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Cadastre os animais de estimação do condomínio com porte, raça e controle de vacinação.
          </p>
        </div>

        <button
          type="button"
          disabled={isOffline}
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Novo pet
        </button>
      </div>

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
              placeholder="Buscar por nome, raça ou tutor..."
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] py-2 pr-3.5 pl-10 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por espécie"
            value={speciesFilter}
            onChange={(e) => setSpeciesFilter(e.target.value)}
            className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Todas as espécies</option>
            <option value="cachorro">Cachorro</option>
            <option value="gato">Gato</option>
            <option value="ave">Ave</option>
            <option value="outro">Outro</option>
          </select>
        </div>

        {pets.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            Nenhum pet cadastrado para o filtro atual.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--line)] px-5">
            {pets.map((pet) => (
              <li
                key={pet.id}
                className="flex flex-wrap items-center justify-between gap-4 py-5 sm:flex-nowrap"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--track)] text-[var(--ink2)]">
                    <PawPrint className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-[var(--ink)]">{pet.name}</h2>
                      <span className="rounded-full bg-[var(--badge-blue-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--badge-blue-fg)]">
                        {SPECIES_LABELS[pet.species]}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          pet.vaccinated
                            ? "bg-[var(--badge-teal-bg)] text-[var(--badge-teal-fg)]"
                            : "bg-[var(--badge-amber-bg)] text-[var(--badge-amber-fg)]"
                        }`}
                      >
                        {pet.vaccinated ? "Vacinação em dia" : "Vacinação pendente"}
                      </span>
                    </div>
                    {pet.notes && <p className="mt-1 text-xs text-[var(--ink2)]">{pet.notes}</p>}
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                      {pet.breed && <span>Raça: {pet.breed}</span>}
                      <span>{SIZE_LABELS[pet.size]}</span>
                      {pet.color && <span>Cor: {pet.color}</span>}
                      {pet.unit && <span>Unidade: {pet.unit.code}</span>}
                      <span>{pet.condominium.name}</span>
                      <span>Tutor: {pet.user.name}</span>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={isOffline}
                    onClick={() => openEdit(pet)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Editar
                  </button>
                  <button
                    type="button"
                    disabled={isOffline}
                    onClick={() => handleDelete(pet)}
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

      <Modal
        open={modalOpen}
        title={editing ? "Editar pet" : "Novo pet"}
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
          {isManagement && units.length > 0 && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                Unidade (opcional)
              </label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value={0}>Sem unidade específica</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Nome do pet</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Thor, Luna"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Espécie</label>
              <select
                value={species}
                onChange={(e) => setSpecies(e.target.value as PetItem["species"])}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value="cachorro">Cachorro</option>
                <option value="gato">Gato</option>
                <option value="ave">Ave</option>
                <option value="outro">Outro</option>
              </select>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Raça</label>
              <input
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Ex.: Shih-tzu"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Porte</label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as PetItem["size"])}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              >
                <option value="pequeno">Pequeno</option>
                <option value="medio">Médio</option>
                <option value="grande">Grande</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Cor</label>
              <input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Ex.: Caramelo"
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--ink2)]">
            <input
              type="checkbox"
              checked={vaccinated}
              onChange={(e) => setVaccinated(e.target.checked)}
            />
            Carteira de vacinação em dia
          </label>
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
