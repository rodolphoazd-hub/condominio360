"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { CommonArea, Condominium, Unit } from "@/lib/types";
import axios from "axios";
import { Grid3x3, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

interface MatrixCondominium extends Condominium {
  units_count: number;
  blocks_count: number;
  floors_per_block: number;
  units_per_floor: number;
  matrix_notes: string | null;
}

export default function MatrizPage() {
  const { user, canManageMatrix, isAdministrador, selectedCondominiumId, isOffline, notify } = useAuth();
  const [condominium, setCondominium] = useState<MatrixCondominium | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [areas, setAreas] = useState<CommonArea[]>([]);

  const [blocksInput, setBlocksInput] = useState("Bloco A, Bloco B");
  const [floorsPerBlock, setFloorsPerBlock] = useState(4);
  const [unitsPerFloor, setUnitsPerFloor] = useState(4);
  const [matrixNotes, setMatrixNotes] = useState("");
  const [savingMatrix, setSavingMatrix] = useState(false);

  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [areaName, setAreaName] = useState("");
  const [areaCapacity, setAreaCapacity] = useState(40);
  const [areaHours, setAreaHours] = useState("09:00 às 22:00");
  const [areaDesc, setAreaDesc] = useState("");

  const effectiveCondominiumId =
    isAdministrador
      ? (selectedCondominiumId ?? user?.condominiums[0]?.id ?? null)
      : (user?.condominium?.id ?? null);

  const load = useCallback(() => {
    if (!user || !canManageMatrix || !effectiveCondominiumId) return;
    api
      .get<{
        condominium: MatrixCondominium | null;
        units: Unit[];
        common_areas: CommonArea[];
      }>("/matrix", {
        params: { condominium_id: effectiveCondominiumId },
      })
      .then((res) => {
        setCondominium(res.data.condominium);
        setUnits(res.data.units);
        setAreas(res.data.common_areas);
        if (res.data.condominium?.matrix_notes) {
          setMatrixNotes(res.data.condominium.matrix_notes);
        }
      })
      .catch(() => {
        setCondominium(null);
        setUnits([]);
        setAreas([]);
      });
  }, [user, canManageMatrix, effectiveCondominiumId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleGenerateMatrix(event: FormEvent) {
    event.preventDefault();
    if (!effectiveCondominiumId) return;
    const blocks = blocksInput
      .split(",")
      .map((b) => b.trim())
      .filter(Boolean);
    if (blocks.length === 0) {
      notify("error", "Informe ao menos um bloco ou torre.");
      return;
    }

    setSavingMatrix(true);
    try {
      await api.post("/matrix/generate", {
        condominium_id: effectiveCondominiumId,
        blocks,
        floors_per_block: floorsPerBlock,
        units_per_floor: unitsPerFloor,
        matrix_notes: matrixNotes || null,
      });
      notify("success", "Matriz do condomínio atualizada com sucesso.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível gerar a matriz.";
      notify("error", msg);
    } finally {
      setSavingMatrix(false);
    }
  }

  async function handleAddArea(event: FormEvent) {
    event.preventDefault();
    if (!effectiveCondominiumId) return;
    try {
      await api.post("/matrix/areas", {
        condominium_id: effectiveCondominiumId,
        name: areaName,
        capacity: areaCapacity,
        opening_hours: areaHours,
        description: areaDesc || null,
      });
      setAreaModalOpen(false);
      setAreaName("");
      setAreaDesc("");
      notify("success", "Área comum adicionada à matriz.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível cadastrar a área comum.";
      notify("error", msg);
    }
  }

  async function handleDeleteArea(area: CommonArea) {
    if (!window.confirm(`Remover a área comum "${area.name}"?`)) return;
    try {
      await api.delete(`/matrix/areas/${area.id}`);
      notify("success", "Área comum removida.");
      load();
    } catch {
      notify("error", "Não foi possível remover a área comum.");
    }
  }

  async function handleDeleteUnit(unit: Unit) {
    if (!window.confirm(`Remover a unidade "${unit.code}"?`)) return;
    try {
      await api.delete(`/matrix/units/${unit.id}`);
      notify("success", "Unidade removida.");
      load();
    } catch {
      notify("error", "Não foi possível remover a unidade.");
    }
  }

  return (
    <AppShell
      title="Matriz do Condomínio"
      subtitle="Estrutura de blocos, unidades e áreas comuns — acesso exclusivo da Administradora do Condomínio (e Administrador)."
      action={
        canManageMatrix && effectiveCondominiumId ? (
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setAreaModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Nova área comum
          </button>
        ) : null
      }
    >
      {!canManageMatrix ? (
        <div className="rounded-2xl border border-[var(--red)]/30 bg-[#FCECEE] p-6 text-sm text-[var(--red)]">
          Acesso restrito: apenas a <strong>Administradora do Condomínio</strong> (no condomínio em que está cadastrada) e o <strong>Administrador</strong> podem criar e gerenciar a matriz do condomínio. Síndico e Morador não possuem este acesso.
        </div>
      ) : !effectiveCondominiumId ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-8 text-center text-sm text-[var(--muted)]">
          Cadastre ou selecione um condomínio para configurar a matriz.
        </div>
      ) : (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Grid3x3 className="h-5 w-5 text-[var(--accent)]" />
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Gerar matriz de unidades — {condominium?.name ?? "Condomínio"}
                </h2>
              </div>
              {condominium && (
                <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium text-[var(--accent)]">
                  {condominium.units_count} unidades · {condominium.blocks_count} blocos
                </span>
              )}
            </div>

            <form onSubmit={handleGenerateMatrix} className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                  Blocos / Torres (separados por vírgula)
                </label>
                <input
                  required
                  value={blocksInput}
                  onChange={(e) => setBlocksInput(e.target.value)}
                  placeholder="Ex.: Bloco A, Bloco B"
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                  Andares por bloco
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={floorsPerBlock}
                  onChange={(e) => setFloorsPerBlock(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                  Unidades por andar
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={unitsPerFloor}
                  onChange={(e) => setUnitsPerFloor(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingMatrix || isOffline}
                  className="w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {savingMatrix ? "Gerando..." : "Gerar / atualizar matriz"}
                </button>
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
                  Observações estruturais da matriz (opcional)
                </label>
                <textarea
                  rows={2}
                  value={matrixNotes}
                  onChange={(e) => setMatrixNotes(e.target.value)}
                  placeholder="Ex.: Regras de numeração, vagas vinculadas ou torres especiais."
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2 text-sm"
                />
              </div>
            </form>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <h2 className="mb-3 text-base font-semibold text-[var(--ink)]">
                Unidades da matriz ({units.length})
              </h2>
              {units.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--muted)]">
                  Nenhuma unidade gerada ainda.
                </p>
              ) : (
                <div className="grid max-h-[360px] gap-2 overflow-y-auto sm:grid-cols-2">
                  {units.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-[var(--ink)]">{u.code}</span>
                      <button
                        type="button"
                        disabled={isOffline}
                        onClick={() => handleDeleteUnit(u)}
                        aria-label={`Remover ${u.code}`}
                        className="text-[var(--muted)] hover:text-[var(--red)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
              <h2 className="mb-3 text-base font-semibold text-[var(--ink)]">
                Áreas comuns ({areas.length})
              </h2>
              {areas.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--muted)]">
                  Nenhuma área comum cadastrada para reservas.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {areas.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)]/60 p-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--ink)]">{a.name}</p>
                        <p className="text-xs text-[var(--muted)]">
                          Capacidade: {a.capacity} · {a.opening_hours}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isOffline}
                        onClick={() => handleDeleteArea(a)}
                        aria-label={`Remover ${a.name}`}
                        className="rounded-lg border border-[var(--red)]/30 p-1.5 text-[var(--red)] hover:bg-[#FCECEE]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      <Modal open={areaModalOpen} title="Cadastrar área comum na matriz" onClose={() => setAreaModalOpen(false)}>
        <form onSubmit={handleAddArea} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Nome do espaço</label>
            <input
              required
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
              placeholder="Ex.: Salão de Festas"
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Capacidade</label>
              <input
                type="number"
                min={1}
                required
                value={areaCapacity}
                onChange={(e) => setAreaCapacity(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Horário</label>
              <input
                required
                value={areaHours}
                onChange={(e) => setAreaHours(e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Descrição</label>
            <textarea
              rows={2}
              value={areaDesc}
              onChange={(e) => setAreaDesc(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAreaModalOpen(false)}
              className="rounded-xl border border-[var(--line)] px-4 py-2 text-sm font-medium text-[var(--ink2)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Salvar área
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
