<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Condominium;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SystemSettingsController extends Controller
{
    public function showCondominium(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $condo = $this->resolveCondominium($user, $request->integer('condominium_id') ?: null);
        if (! $condo) {
            return response()->json(['data' => null]);
        }

        return response()->json([
            'data' => [
                'id' => $condo->id,
                'name' => $condo->name,
                'code' => $condo->code,
                'city' => $condo->city,
                'cnpj' => $condo->cnpj,
                'address' => $condo->address,
                'phone' => $condo->phone,
                'email' => $condo->email,
                'convention_text' => $condo->convention_text,
                'internal_rules_text' => $condo->internal_rules_text,
                'convention_updated_at' => $condo->convention_updated_at,
                'units_count' => $condo->units()->count(),
                'common_areas_count' => $condo->commonAreas()->count(),
            ],
        ]);
    }

    public function updateCondominium(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode atualizar dados do condomínio.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'name' => ['required', 'string', 'max:140'],
            'city' => ['required', 'string', 'max:100'],
            'cnpj' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:140'],
        ]);

        $condo = $this->resolveCondominium($user, isset($validated['condominium_id']) ? (int) $validated['condominium_id'] : null);
        if (! $condo) {
            return response()->json(['message' => 'Condomínio não encontrado.'], 404);
        }

        $condo->forceFill([
            'name' => trim((string) $validated['name']),
            'city' => trim((string) $validated['city']),
            'cnpj' => isset($validated['cnpj']) ? trim((string) $validated['cnpj']) ?: null : null,
            'address' => isset($validated['address']) ? trim((string) $validated['address']) ?: null : null,
            'phone' => isset($validated['phone']) ? trim((string) $validated['phone']) ?: null : null,
            'email' => isset($validated['email']) ? trim((string) $validated['email']) ?: null : null,
        ])->save();

        AuditLogger::record(
            user: $user,
            module: 'Condomínio',
            action: 'condominium.updated',
            description: "Dados institucionais de {$condo->name} atualizados.",
            condominiumId: $condo->id,
            request: $request,
        );

        return response()->json(['data' => $condo->fresh()]);
    }

    public function updateConvention(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode atualizar a convenção do condomínio.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'convention_text' => ['nullable', 'string', 'max:50000'],
            'internal_rules_text' => ['nullable', 'string', 'max:50000'],
        ]);

        $condo = $this->resolveCondominium($user, isset($validated['condominium_id']) ? (int) $validated['condominium_id'] : null);
        if (! $condo) {
            return response()->json(['message' => 'Condomínio não encontrado.'], 404);
        }

        $condo->forceFill([
            'convention_text' => $validated['convention_text'] ?? null,
            'internal_rules_text' => $validated['internal_rules_text'] ?? null,
            'convention_updated_at' => now(),
        ])->save();

        AuditLogger::record(
            user: $user,
            module: 'Convenção',
            action: 'convention.updated',
            description: "Convenção e regimento interno de {$condo->name} atualizados.",
            condominiumId: $condo->id,
            request: $request,
        );

        return response()->json([
            'data' => [
                'id' => $condo->id,
                'convention_text' => $condo->convention_text,
                'internal_rules_text' => $condo->internal_rules_text,
                'convention_updated_at' => $condo->convention_updated_at,
            ],
        ]);
    }

    public function auditLogs(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode consultar logs de auditoria.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = AuditLog::query()
            ->with('condominium:id,name')
            ->latest()
            ->limit(100);

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if ($module = $request->string('module')->trim()->toString()) {
            $query->where('module', $module);
        }

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('user_name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('action', 'like', "%{$search}%");
            });
        }

        return response()->json(['data' => $query->get()]);
    }

    private function resolveCondominium(User $user, ?int $requestedId): ?Condominium
    {
        $id = $user->canSwitchCondominium()
            ? ($requestedId ?: $user->condominium_id ?: Condominium::query()->orderBy('name')->value('id'))
            : $user->condominium_id;

        if (! $id) {
            return null;
        }

        return Condominium::query()->find((int) $id);
    }
}
