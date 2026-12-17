<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\MaintenanceOrder;
use App\Models\Reservation;
use App\Models\Ticket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $requestedCondo = $request->integer('condominium_id') ?: null;
        $condominiumId = $user->scopedCondominiumId($requestedCondo);

        $ticketsQuery = Ticket::query();
        $reservationsQuery = Reservation::query()->where('status', 'confirmada')->whereDate('reservation_date', '>=', now()->toDateString());
        $maintenanceQuery = MaintenanceOrder::query()->whereIn('status', ['planejada', 'em_execucao']);
        $announcementsQuery = Announcement::query()->with('condominium');

        if ($condominiumId !== null) {
            $ticketsQuery->where('condominium_id', $condominiumId);
            $reservationsQuery->where('condominium_id', $condominiumId);
            $maintenanceQuery->where('condominium_id', $condominiumId);
            $announcementsQuery->where('condominium_id', $condominiumId);
        }

        if (! $user->isManagement()) {
            $ticketsQuery->where('author_id', $user->id);
            $reservationsQuery->where('user_id', $user->id);
            $maintenanceQuery->where('is_public', true);
            $announcementsQuery->where('audience', 'all');
        }

        $openTickets = (clone $ticketsQuery)->whereIn('status', ['aberto', 'em_atendimento'])->count();
        $priorityTickets = (clone $ticketsQuery)->where('priority', 'alta')->whereIn('status', ['aberto', 'em_atendimento'])->count();
        $upcomingReservations = $reservationsQuery->count();
        $pendingMaintenance = $maintenanceQuery->count();

        $distribution = [
            'aberto' => (clone $ticketsQuery)->where('status', 'aberto')->count(),
            'em_atendimento' => (clone $ticketsQuery)->where('status', 'em_atendimento')->count(),
            'resolvido' => (clone $ticketsQuery)->where('status', 'resolvido')->count(),
            'encerrado' => (clone $ticketsQuery)->where('status', 'encerrado')->count(),
        ];

        $recentAnnouncements = $announcementsQuery->latest()->limit(3)->get()->map(fn (Announcement $a): array => [
            'type' => 'comunicado',
            'id' => $a->id,
            'title' => $a->title,
            'condominium' => $a->condominium->name,
            'status' => $a->pinned ? 'Fixado' : 'Publicado',
            'created_at' => $a->created_at?->toIso8601String(),
        ]);

        $recentTickets = (clone $ticketsQuery)->with('condominium')->latest()->limit(5)->get()->map(fn (Ticket $t): array => [
            'type' => 'chamado',
            'id' => $t->id,
            'protocol' => $t->protocol,
            'title' => $t->title,
            'condominium' => $t->condominium->name,
            'status' => $t->status,
            'created_at' => $t->created_at?->toIso8601String(),
        ]);

        $recentActivities = $recentAnnouncements
            ->concat($recentTickets)
            ->sortByDesc('created_at')
            ->take(5)
            ->values();

        return response()->json([
            'kpis' => [
                'open_tickets' => $openTickets,
                'priority_tickets' => $priorityTickets,
                'upcoming_reservations' => $upcomingReservations,
                'pending_maintenance' => $pendingMaintenance,
            ],
            'ticket_distribution' => $distribution,
            'recent_activities' => $recentActivities,
        ]);
    }
}
