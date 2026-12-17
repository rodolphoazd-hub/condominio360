<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Ticket;
use App\Models\User;
use App\Notifications\CondoNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;

class TicketController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('tickets.view')) {
            return response()->json(['message' => 'Sem permissão para visualizar chamados.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Ticket::query()
            ->with(['condominium:id,name', 'author:id,name', 'unit:id,code'])
            ->latest();

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if (! $user->isAdministrador() && ! $user->can('tickets.manage')) {
            $query->where('author_id', $user->id);
        }

        if ($status = trim((string) $request->string('status'))) {
            $query->where('status', $status);
        }

        if ($search = trim((string) $request->string('q'))) {
            $query->where(function ($sub) use ($search): void {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('protocol', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('tickets.create')) {
            return response()->json(['message' => 'Sem permissão para abrir chamados.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['sometimes', 'integer', 'exists:condominiums,id'],
            'title' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'priority' => ['required', 'in:baixa,media,alta'],
            'description' => ['required', 'string', 'max:5000'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Condomínio obrigatório para abertura de chamado.'], 422);
        }

        $nextNumber = (int) Ticket::query()->max('id') + 1;
        $protocol = sprintf('CH-%s-%04d', now()->format('Y'), $nextNumber);

        $ticket = Ticket::query()->create([
            'condominium_id' => $condominiumId,
            'author_id' => $user->id,
            'unit_id' => $user->unit_id,
            'protocol' => $protocol,
            'title' => $validated['title'],
            'category' => $validated['category'],
            'priority' => $validated['priority'],
            'status' => 'aberto',
            'assignee_name' => null,
            'description' => $validated['description'],
        ]);

        $ticket->load(['condominium:id,name', 'author:id,name', 'unit:id,code']);

        $managers = User::query()
            ->where('id', '!=', $user->id)
            ->where(function ($query) use ($condominiumId): void {
                $query->where('condominium_id', $condominiumId)
                    ->role(['administradora_condominio', 'sindico']);
            })
            ->get();

        if ($managers->isNotEmpty()) {
            Notification::send(
                $managers,
                new CondoNotification(
                    title: "Novo chamado {$ticket->protocol}",
                    body: "{$ticket->title} — aberto por {$user->name}.",
                    category: 'chamado',
                    actionUrl: '/chamados',
                ),
            );
        }

        return response()->json(['data' => $ticket], 201);
    }

    public function update(Request $request, Ticket $ticket): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('tickets.manage')) {
            return response()->json(['message' => 'Sem permissão para atualizar chamados.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $ticket->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao chamado de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:aberto,em_atendimento,resolvido,encerrado'],
            'assignee_name' => ['nullable', 'string', 'max:120'],
        ]);

        $ticket->update($validated);
        $ticket->load(['condominium:id,name', 'author:id,name', 'unit:id,code']);

        if ($ticket->author && $ticket->author->id !== $user->id) {
            $statusNames = [
                'aberto' => 'Aberto',
                'em_atendimento' => 'Em atendimento',
                'resolvido' => 'Resolvido',
                'encerrado' => 'Encerrado',
            ];
            $statusLabel = $statusNames[$ticket->status] ?? $ticket->status;

            $ticket->author->notify(new CondoNotification(
                title: "Chamado {$ticket->protocol} atualizado",
                body: "Status alterado para {$statusLabel}.".($ticket->assignee_name ? " Responsável: {$ticket->assignee_name}." : ''),
                category: 'chamado',
                actionUrl: '/chamados',
            ));
        }

        return response()->json(['data' => $ticket]);
    }
}
