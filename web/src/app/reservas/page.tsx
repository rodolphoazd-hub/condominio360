"use client";

import { AppShell } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { CommonArea, Reservation } from "@/lib/types";
import axios from "axios";
import { CalendarDays, Plus, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

const TIME_SLOTS = [
  "09:00 - 13:00",
  "12:00 - 16:00",
  "14:00 - 18:00",
  "18:00 - 22:00",
];

export default function ReservasPage() {
  const { user, selectedCondominiumId, isOffline, notify } = useAuth();
  const [areas, setAreas] = useState<CommonArea[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [areaId, setAreaId] = useState<number>(0);
  const [date, setDate] = useState(() => new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10));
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
    if (!window.confirm(`Deseja cancelar a reserva de ${reservation.common_area.name} em ${reservation.reservation_date}?`)) {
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
    <AppShell
      title="Reservas"
      subtitle="Catálogo de áreas comuns com validação transacional de conflito de horários."
      action={
        <button
          type="button"
          disabled={isOffline || areas.length === 0}
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Agendar área
        </button>
      }
    >
      <section aria-label="Áreas comuns disponíveis" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((area) => (
          <article
            key={area.id}
            className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 shadow-xs"
          >
            <p className="text-xs font-medium text-[var(--accent)]">{area.condominium.name}</p>
            <h2 className="mt-1 text-base font-semibold text-[var(--ink)]">{area.name}</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">{area.description}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-[var(--ink2)]">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> Até {area.capacity} pessoas
              </span>
              <span>{area.opening_hours}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 text-base font-semibold text-[var(--ink)]">Próximas reservas</h2>
        {reservations.length === 0 ? (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-8 text-center text-sm text-[var(--muted)]">
            Nenhuma reserva futura encontrada.
          </div>
        ) : (
          <div className="space-y-3">
            {reservations.map((res) => (
              <article
                key={res.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-xl bg-[var(--accent-soft)] p-2.5 text-[var(--accent)]">
                    <CalendarDays className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {res.common_area.name} · {res.reservation_date} ({res.time_slot})
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {res.condominium.name} · Reservado por {res.user.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => handleCancel(res)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--red)]/30 px-3 py-1.5 text-xs font-medium text-[var(--red)] hover:bg-[#FCECEE] disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Cancelar
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <Modal open={modalOpen} title="Nova reserva" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleBook} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Espaço</label>
            <select
              value={areaId}
              onChange={(e) => setAreaId(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.condominium.name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Data (até +90 dias)</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--ink2)]">Horário</label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm"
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
              className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
            >
              Confirmar reserva
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
