"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { CommonArea, Reservation } from "@/lib/types";
import axios from "axios";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Info,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const TIME_SLOTS = [
  "09:00 - 13:00",
  "12:00 - 16:00",
  "14:00 - 18:00",
  "18:00 - 22:00",
];

const AREA_THEMES = [
  {
    banner:
      "bg-gradient-to-br from-[#D7EFEF] via-[#CBE6EC] to-[#BDDCE7] text-[#105368] dark:from-[#123645] dark:via-[#143D4F] dark:to-[#164659] dark:text-[#5CE1CC]",
    icon: Building2,
  },
  {
    banner:
      "bg-gradient-to-br from-[#EFE6DA] via-[#E5ECE1] to-[#D6ECE2] text-[#2F6A56] dark:from-[#2A2C22] dark:via-[#1C322C] dark:to-[#133834] dark:text-[#6EE7B7]",
    icon: Sparkles,
  },
  {
    banner:
      "bg-gradient-to-br from-[#E1E7F9] via-[#DDF0F4] to-[#D4F3EA] text-[#2B5C8F] dark:from-[#182B47] dark:via-[#133447] dark:to-[#123D42] dark:text-[#93C5FD]",
    icon: CalendarDays,
  },
];

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatReservationDate(isoDate: string): string {
  const parsed = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return dateFormatter.format(parsed);
}

export default function ReservasPage() {
  const { user, selectedCondominiumId, hasPermission, isOffline, notify } = useAuth();
  const canCreateReservation = hasPermission("reservations.create");

  const [areas, setAreas] = useState<CommonArea[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [areaId, setAreaId] = useState<number>(0);
  const [date, setDate] = useState(() =>
    new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
  );
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);

  const load = useCallback(() => {
    if (!user) return;
    api
      .get<{ areas: CommonArea[]; data: Reservation[] }>("/reservations", {
        params: selectedCondominiumId ? { condominium_id: selectedCondominiumId } : undefined,
      })
      .then((res) => {
        setAreas(res.data.areas);
        setReservations(res.data.data);
        if (res.data.areas[0] && areaId === 0) {
          setAreaId(res.data.areas[0].id);
        }
      })
      .catch(() => {
        setAreas([]);
        setReservations([]);
      });
  }, [user, selectedCondominiumId, areaId]);

  useEffect(() => {
    load();
  }, [load]);

  function openBookingForArea(targetAreaId?: number) {
    if (targetAreaId) {
      setAreaId(targetAreaId);
    } else if (areas[0] && areaId === 0) {
      setAreaId(areas[0].id);
    }
    setModalOpen(true);
  }

  async function handleBook(event: FormEvent) {
    event.preventDefault();
    try {
      await api.post("/reservations", {
        common_area_id: areaId,
        reservation_date: date,
        time_slot: timeSlot,
      });
      setModalOpen(false);
      notify("success", "Reserva confirmada com sucesso.");
      load();
    } catch (err) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.message
          ? String(err.response.data.message)
          : "Não foi possível confirmar a reserva.";
      notify("error", msg);
    }
  }

  async function handleCancel(reservation: Reservation) {
    if (
      !window.confirm(
        `Deseja cancelar a reserva de ${reservation.common_area.name} em ${formatReservationDate(reservation.reservation_date)}?`,
      )
    ) {
      return;
    }
    try {
      await api.delete(`/reservations/${reservation.id}`);
      notify("success", "Reserva cancelada.");
      load();
    } catch {
      notify("error", "Sem permissão para cancelar esta reserva.");
    }
  }

  return (
    <AppShell title="Reservas de áreas">
      {/* Page Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">
              Reservas de áreas comuns
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-[var(--ink2)]">
            Consulte a disponibilidade e reserve os espaços do seu condomínio.
          </p>
        </div>

        {canCreateReservation && (
          <button
            type="button"
            disabled={isOffline || areas.length === 0}
            onClick={() => openBookingForArea()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] shadow-xs transition hover:opacity-95 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nova reserva
          </button>
        )}
      </div>

      {/* Available Spaces Card */}
      <section
        aria-label="Espaços disponíveis"
        className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
      >
        <h2 className="text-base font-semibold text-[var(--ink)]">Espaços disponíveis</h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">
          Selecione uma área para agendar uma data
        </p>

        {areas.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-[var(--line)] p-8 text-center text-sm text-[var(--muted)]">
            Nenhuma área comum cadastrada para este condomínio.
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((area, idx) => {
              const theme = AREA_THEMES[idx % AREA_THEMES.length];
              const AreaIcon = theme.icon;
              return (
                <article
                  key={area.id}
                  className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--paper)] transition hover:border-[var(--accent)]/60"
                >
                  <div
                    className={`flex h-28 items-center justify-center ${theme.banner}`}
                    aria-hidden="true"
                  >
                    <AreaIcon className="h-7 w-7 stroke-[1.6]" />
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-[var(--ink)]">{area.name}</h3>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Até {area.capacity} pessoas · {area.opening_hours}
                    </p>
                    {area.description && (
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--ink2)]">
                        {area.description}
                      </p>
                    )}

                    {canCreateReservation && (
                      <button
                        type="button"
                        disabled={isOffline}
                        onClick={() => openBookingForArea(area.id)}
                        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                      >
                        Agendar
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* My Reservations Card */}
      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[var(--ink)]">Minhas reservas</h2>
        <p className="mt-0.5 text-xs text-[var(--muted)]">Agenda organizada por data</p>

        {reservations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Info className="h-7 w-7 text-[var(--muted)]/70" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">Nenhuma reserva futura</p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Escolha um espaço para realizar uma nova reserva.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--line)]">
            {reservations.map((res) => (
              <li
                key={res.id}
                className="flex flex-wrap items-center justify-between gap-3 py-4 sm:flex-nowrap"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ink)]">
                      {res.common_area.name} · {formatReservationDate(res.reservation_date)} (
                      {res.time_slot})
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                      {res.condominium.name} · Reservado por {res.user.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => handleCancel(res)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--red)]/30 px-3 py-1.5 text-xs font-semibold text-[var(--red)] transition hover:bg-[var(--badge-red-bg)] disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancelar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={modalOpen} title="Nova reserva" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleBook} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Espaço</label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.condominium.name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">
              Data (até +90 dias)
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Horário</label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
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
              Confirmar reserva
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
