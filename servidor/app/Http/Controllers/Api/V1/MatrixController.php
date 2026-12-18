<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\CommonArea;
use App\Models\Condominium;
use App\Models\Unit;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MatrixController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $condominiumId = $this->resolveTargetCondominiumId($user, $request->integer('condominium_id') ?: null);

        if ($condominiumId === null) {
            return response()->json([
                'condominium' => null,
                'units' => [],
                'common_areas' => [],
            ]);
        }

        $condominium = Condominium::query()->findOrFail($condominiumId);

        if (! $user->isAdministrador() && (int) $user->condominium_id !== (int) $condominium->id) {
            return response()->json(['message' => 'Você só pode gerenciar a matriz do condomínio em que está cadastrada.'], 403);
        }

        $units = Unit::query()
            ->where('condominium_id', $condominium->id)
            ->orderBy('block')
            ->orderBy('number')
            ->get(['id', 'condominium_id', 'code', 'block', 'number']);

        $areas = CommonArea::query()
            ->where('condominium_id', $condominium->id)
            ->orderBy('name')
            ->get(['id', 'condominium_id', 'name', 'capacity', 'opening_hours', 'description']);

        return response()->json([
            'condominium' => $condominium,
            'units' => $units,
            'common_areas' => $areas,
        ]);
    }

    public function generate(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'blocks' => ['required', 'array', 'min:1', 'max:20'],
            'blocks.*' => ['required', 'string', 'max:40'],
            'floors_per_block' => ['required', 'integer', 'min:1', 'max:50'],
            'units_per_floor' => ['required', 'integer', 'min:1', 'max:20'],
            'matrix_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $condominiumId = $this->resolveTargetCondominiumId(
            $user,
            isset($validated['condominium_id']) ? (int) $validated['condominium_id'] : null,
        );

        if ($condominiumId === null) {
            return response()->json(['message' => 'Selecione o condomínio para gerar a matriz.'], 422);
        }

        $condominium = Condominium::query()->findOrFail($condominiumId);

        if (! $user->isAdministrador() && (int) $user->condominium_id !== (int) $condominium->id) {
            return response()->json(['message' => 'Você só pode criar a matriz do condomínio em que está cadastrada.'], 403);
        }

        DB::transaction(function () use ($condominium, $validated): void {
            $blocks = array_values(array_unique(array_filter(array_map('trim', $validated['blocks']))));
            $now = now();
            $rows = [];

            foreach ($blocks as $block) {
                for ($floor = 1; $floor <= (int) $validated['floors_per_block']; $floor++) {
                    for ($apt = 1; $apt <= (int) $validated['units_per_floor']; $apt++) {
                        $number = sprintf('%d%02d', $floor, $apt);
                        $rows[] = [
                            'condominium_id' => $condominium->id,
                            'code' => "{$block} - {$number}",
                            'block' => $block,
                            'number' => $number,
                            'created_at' => $now,
                            'updated_at' => $now,
                        ];
                    }
                }
            }

            foreach (array_chunk($rows, 200) as $chunk) {
                Unit::query()->insertOrIgnore($chunk);
            }

            $condominium->update([
                'blocks_count' => count($blocks),
                'floors_per_block' => (int) $validated['floors_per_block'],
                'units_per_floor' => (int) $validated['units_per_floor'],
                'units_count' => Unit::query()->where('condominium_id', $condominium->id)->count(),
                'matrix_notes' => $validated['matrix_notes'] ?? $condominium->matrix_notes,
            ]);
        });

        $condominium->refresh();
        $blocks = array_values(array_unique(array_filter(array_map('trim', $validated['blocks']))));
        $floorsPerBlock = (int) $validated['floors_per_block'];
        $unitsPerFloor = (int) $validated['units_per_floor'];
        $generatedUnits = count($blocks) * $floorsPerBlock * $unitsPerFloor;

        AuditLogger::record(
            user: $user,
            module: 'Matriz',
            action: 'matrix.generated',
            description: "Matriz do condomínio {$condominium->name} gerada: ".count($blocks)." bloco(s), {$floorsPerBlock} andar(es), {$unitsPerFloor} unidade(s) por andar e {$generatedUnits} unidade(s) no total.",
            condominiumId: $condominium->id,
            request: $request,
            targetType: Condominium::class,
            targetId: $condominium->id,
            metadata: [
                'blocks' => $blocks,
                'floors_per_block' => $floorsPerBlock,
                'units_per_floor' => $unitsPerFloor,
                'generated_units' => $generatedUnits,
            ],
        );

        $units = Unit::query()
            ->where('condominium_id', $condominium->id)
            ->orderBy('block')
            ->orderBy('number')
            ->get(['id', 'condominium_id', 'code', 'block', 'number']);

        return response()->json([
            'condominium' => $condominium,
            'units' => $units,
        ], 201);
    }

    public function storeArea(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'name' => ['required', 'string', 'max:120'],
            'capacity' => ['required', 'integer', 'min:1', 'max:5000'],
            'opening_hours' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $condominiumId = $this->resolveTargetCondominiumId(
            $user,
            isset($validated['condominium_id']) ? (int) $validated['condominium_id'] : null,
        );

        if ($condominiumId === null) {
            return response()->json(['message' => 'Selecione o condomínio para cadastrar a área comum.'], 422);
        }

        if (! $user->isAdministrador() && (int) $user->condominium_id !== $condominiumId) {
            return response()->json(['message' => 'Você só pode cadastrar áreas comuns no condomínio em que está cadastrada.'], 403);
        }

        $area = CommonArea::query()->create([
            'condominium_id' => $condominiumId,
            'name' => $validated['name'],
            'capacity' => $validated['capacity'],
            'opening_hours' => $validated['opening_hours'],
            'description' => $validated['description'] ?? null,
        ]);

        return response()->json(['data' => $area], 201);
    }

    public function destroyArea(Request $request, CommonArea $commonArea): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && (int) $user->condominium_id !== (int) $commonArea->condominium_id) {
            return response()->json(['message' => 'Acesso negado à área comum de outro condomínio.'], 403);
        }

        $commonArea->delete();

        return response()->json(['message' => 'Área comum removida com sucesso.']);
    }

    public function destroyUnit(Request $request, Unit $unit): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && (int) $user->condominium_id !== (int) $unit->condominium_id) {
            return response()->json(['message' => 'Acesso negado à unidade de outro condomínio.'], 403);
        }

        $condominiumId = $unit->condominium_id;
        $unit->delete();

        Condominium::query()
            ->where('id', $condominiumId)
            ->update(['units_count' => Unit::query()->where('condominium_id', $condominiumId)->count()]);

        return response()->json(['message' => 'Unidade removida com sucesso.']);
    }

    private function resolveTargetCondominiumId(User $user, ?int $requested): ?int
    {
        if ($user->isAdministrador()) {
            return $requested;
        }

        if ($requested !== null && (int) $user->condominium_id !== $requested) {
            return $requested;
        }

        return $user->condominium_id;
    }
}
