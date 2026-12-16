<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Condominium;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CondominiumController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();

        if ($user && ! $user->canSwitchCondominium()) {
            $list = $user->condominium ? [$user->condominium] : [];

            return response()->json(['data' => $list]);
        }

        return response()->json([
            'data' => Condominium::query()->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->canSwitchCondominium()) {
            return response()->json(['message' => 'Apenas Administrador ou Administradora do Condomínio podem cadastrar condomínios.'], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'code' => ['required', 'string', 'max:40', 'unique:condominiums,code'],
            'city' => ['required', 'string', 'max:120'],
            'units_count' => ['sometimes', 'integer', 'min:0'],
        ]);

        $condo = Condominium::query()->create([
            'name' => $validated['name'],
            'code' => $validated['code'],
            'city' => $validated['city'],
            'units_count' => $validated['units_count'] ?? 0,
        ]);

        return response()->json(['data' => $condo], 201);
    }
}
