<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CommonArea;
use App\Models\Reservation;
use App\Models\User;
use App\Notifications\CondoNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReservationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('reservations.view')) {
            return response()->json(['message' => 'Sem permissão para visualizar reservas.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $areasQuery = CommonArea::query()->with('condominium:id,name')->orderBy('name');
        $reservationsQuery = Reservation::query()
            ->with(['condominium:id,name', 'commonArea:id,name,capacity,opening_hours', 'user:id,name'])
            ->where('status', 'confirmada')
            ->whereDate('reservation_date', '>=', now()->toDateString())
            ->orderBy('reservation_date')
            ->orderBy('time_slot');

        if ($condominiumId !== null) {
            $areasQuery->where('condominium_id', $condominiumId);
            $reservationsQuery->where('condominium_id', $condominiumId);
        }

        if (! $user->isAdministrador() && ! $user->can('reservations.manage')) {
            $reservationsQuery->where('user_id', $user->id);
        }

        return response()->json([
            'areas' => $areasQuery->get(),
            'data' => $reservationsQuery->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('reservations.create')) {
            return response()->json(['message' => 'Sem permissão para agendar reservas.'], 403);
        }

        $today = now()->toDateString();
        $maxDate = now()->addDays(90)->toDateString();

        $validated = $request->validate([
            'common_area_id' => ['required', 'integer', 'exists:common_areas,id'],
            'reservation_date' => ['required', 'date', "after_or_equal:{$today}", "before_or_equal:{$maxDate}"],
            'time_slot' => ['required', 'string', 'max:40'],
        ]);

        /** @var CommonArea $area */
        $area = CommonArea::query()->findOrFail($validated['common_area_id']);

        if (! $user->canSwitchCondominium() && (int) $area->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado à área comum de outro condomínio.'], 403);
        }

        $reservation = DB::transaction(function () use ($area, $user, $validated): ?Reservation {
            $conflict = Reservation::query()
                ->where('condominium_id', $area->condominium_id)
                ->where('common_area_id', $area->id)
                ->whereDate('reservation_date', $validated['reservation_date'])
                ->where('time_slot', $validated['time_slot'])
                ->where('status', 'confirmada')
                ->lockForUpdate()
                ->exists();

            if ($conflict) {
                return null;
            }

            return Reservation::query()->create([
                'condominium_id' => $area->condominium_id,
                'common_area_id' => $area->id,
                'user_id' => $user->id,
                'reservation_date' => $validated['reservation_date'],
                'time_slot' => $validated['time_slot'],
                'status' => 'confirmada',
            ]);
        });

        if (! $reservation) {
            return response()->json([
                'message' => 'Já existe uma reserva confirmada para este espaço, data e horário.',
            ], 409);
        }

        $reservation->load(['condominium:id,name', 'commonArea:id,name,capacity,opening_hours', 'user:id,name']);

        $user->notify(new CondoNotification(
            title: "Reserva confirmada: {$area->name}",
            body: "Agendamento confirmado para {$validated['reservation_date']} ({$validated['time_slot']}).",
            category: 'reserva',
            actionUrl: '/reservas',
        ));

        return response()->json(['data' => $reservation], 201);
    }

    public function cancel(Request $request, Reservation $reservation): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $isOwner = (int) $reservation->user_id === (int) $user->id;
        $isCondoManager = $user->canSwitchCondominium()
            || ($user->can('reservations.manage') && (int) $reservation->condominium_id === (int) $user->condominium_id);

        if (! $isOwner && ! $isCondoManager) {
            return response()->json(['message' => 'Sem permissão para cancelar esta reserva.'], 403);
        }

        $reservation->update(['status' => 'cancelada']);

        return response()->json(['message' => 'Reserva cancelada com sucesso.']);
    }
}
