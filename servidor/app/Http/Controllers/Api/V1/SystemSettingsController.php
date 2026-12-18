<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Condominium;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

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
            'data' => $this->formatCondominiumPayload($condo),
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
            'short_name' => ['nullable', 'string', 'max:24'],
            'city' => ['required', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'size:2'],
            'zip_code' => ['nullable', 'string', 'max:15'],
            'ibge_code' => ['nullable', 'string', 'max:15'],
            'cnpj' => ['nullable', 'string', 'max:30'],
            'building_type' => ['sometimes', Rule::in(['vertical', 'horizontal', 'misto', 'comercial'])],
            'municipal_registration' => ['nullable', 'string', 'max:60'],
            'land_area_m2' => ['nullable', 'numeric', 'min:0'],
            'address' => ['nullable', 'string', 'max:255'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:140'],
            'billing_due_day' => ['nullable', 'integer', 'min:1', 'max:28'],
            'reserve_fund_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'individual_utilities' => ['nullable', 'array'],
            'individual_utilities.*' => ['string', Rule::in(['agua', 'gas', 'energia'])],
        ]);

        $condo = $this->resolveCondominium($user, isset($validated['condominium_id']) ? (int) $validated['condominium_id'] : null);
        if (! $condo) {
            return response()->json(['message' => 'Condomínio não encontrado.'], 404);
        }

        $condo->forceFill([
            'name' => trim((string) $validated['name']),
            'short_name' => isset($validated['short_name']) ? trim((string) $validated['short_name']) ?: null : null,
            'city' => trim((string) $validated['city']),
            'state' => isset($validated['state']) ? strtoupper(trim((string) $validated['state'])) ?: null : null,
            'zip_code' => isset($validated['zip_code']) ? trim((string) $validated['zip_code']) ?: null : null,
            'ibge_code' => isset($validated['ibge_code']) ? trim((string) $validated['ibge_code']) ?: null : null,
            'cnpj' => isset($validated['cnpj']) ? trim((string) $validated['cnpj']) ?: null : null,
            'building_type' => $validated['building_type'] ?? ($condo->building_type ?: 'vertical'),
            'municipal_registration' => isset($validated['municipal_registration']) ? trim((string) $validated['municipal_registration']) ?: null : null,
            'land_area_m2' => $validated['land_area_m2'] ?? null,
            'address' => isset($validated['address']) ? trim((string) $validated['address']) ?: null : null,
            'contact_name' => isset($validated['contact_name']) ? trim((string) $validated['contact_name']) ?: null : null,
            'phone' => isset($validated['phone']) ? trim((string) $validated['phone']) ?: null : null,
            'email' => isset($validated['email']) ? trim((string) $validated['email']) ?: null : null,
            'billing_due_day' => $validated['billing_due_day'] ?? null,
            'reserve_fund_percent' => $validated['reserve_fund_percent'] ?? null,
            'individual_utilities' => array_values(array_unique($validated['individual_utilities'] ?? [])),
        ])->save();

        $changedFields = array_values(array_diff(array_keys($condo->getChanges()), ['updated_at']));

        AuditLogger::record(
            user: $user,
            module: 'Condomínio',
            action: 'condominium.updated',
            description: "Dados cadastrais de {$condo->name} atualizados.",
            condominiumId: $condo->id,
            request: $request,
            targetType: Condominium::class,
            targetId: $condo->id,
            metadata: $changedFields !== [] ? ['changed_fields' => $changedFields] : null,
        );

        /** @var Condominium $fresh */
        $fresh = $condo->fresh();

        return response()->json([
            'data' => $this->formatCondominiumPayload($fresh),
        ]);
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

        $changedFields = array_values(array_diff(array_keys($condo->getChanges()), ['updated_at', 'convention_updated_at']));

        AuditLogger::record(
            user: $user,
            module: 'Convenção',
            action: 'convention.updated',
            description: "Convenção e regimento interno de {$condo->name} atualizados.",
            condominiumId: $condo->id,
            request: $request,
            targetType: Condominium::class,
            targetId: $condo->id,
            metadata: $changedFields !== [] ? ['changed_fields' => $changedFields] : null,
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

        $baseQuery = AuditLog::query();

        if ($condominiumId !== null) {
            $baseQuery->where('condominium_id', $condominiumId);
        }

        $modules = (clone $baseQuery)
            ->select('module')
            ->distinct()
            ->orderBy('module')
            ->pluck('module')
            ->values()
            ->all();

        $query = (clone $baseQuery)
            ->with('condominium:id,name')
            ->latest()
            ->limit(100);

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

        return response()->json([
            'data' => $query->get(),
            'modules' => $modules,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatCondominiumPayload(Condominium $condo): array
    {
        $unitsCount = $condo->units()->count();
        $blocksSummary = DB::table('units')
            ->where('condominium_id', $condo->id)
            ->select('block', DB::raw('COUNT(*) as units_count'))
            ->groupBy('block')
            ->orderBy('block')
            ->get()
            ->map(fn (object $row): array => [
                'block' => isset($row->block) && is_string($row->block) && $row->block !== '' ? $row->block : 'Sem bloco',
                'units_count' => isset($row->units_count) ? (int) $row->units_count : 0,
            ])
            ->values()
            ->all();

        $sindicoName = User::query()
            ->where('condominium_id', $condo->id)
            ->role('sindico')
            ->value('name');

        $administradoraName = User::query()
            ->where('condominium_id', $condo->id)
            ->role('administradora_condominio')
            ->value('name');

        $utilities = $condo->getAttribute('individual_utilities');

        return [
            'id' => $condo->id,
            'name' => $condo->name,
            'short_name' => $condo->short_name,
            'code' => $condo->code,
            'city' => $condo->city,
            'state' => $condo->state,
            'zip_code' => $condo->zip_code,
            'ibge_code' => $condo->ibge_code,
            'cnpj' => $condo->cnpj,
            'building_type' => $condo->building_type ?: 'vertical',
            'municipal_registration' => $condo->municipal_registration,
            'land_area_m2' => $condo->land_area_m2 !== null ? (float) $condo->land_area_m2 : null,
            'address' => $condo->address,
            'contact_name' => $condo->contact_name,
            'phone' => $condo->phone,
            'email' => $condo->email,
            'billing_due_day' => $condo->billing_due_day !== null ? (int) $condo->billing_due_day : null,
            'reserve_fund_percent' => $condo->reserve_fund_percent !== null ? (float) $condo->reserve_fund_percent : null,
            'individual_utilities' => is_array($utilities) ? $utilities : [],
            'convention_text' => $condo->convention_text,
            'internal_rules_text' => $condo->internal_rules_text,
            'convention_updated_at' => $condo->convention_updated_at !== null
                ? Carbon::parse($condo->convention_updated_at)->toIso8601String()
                : null,
            'created_at' => $condo->created_at?->toIso8601String(),
            'units_count' => $unitsCount,
            'common_areas_count' => $condo->commonAreas()->count(),
            'floors_per_block' => $condo->floors_per_block,
            'units_per_floor' => $condo->units_per_floor,
            'sindico_name' => $sindicoName,
            'administradora_name' => $administradoraName,
            'blocks_summary' => $blocksSummary,
        ];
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
