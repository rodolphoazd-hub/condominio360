<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;

class DocumentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('documents.view')) {
            return response()->json(['message' => 'Sem permissão para visualizar documentos.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Document::query()
            ->with('condominium:id,name')
            ->orderByDesc('published_at')
            ->orderByDesc('id');

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if (! $user->isAdministrador() && ! $user->can('documents.manage')) {
            $query->where('visibility', 'public');
        }

        if ($category = trim((string) $request->string('category'))) {
            $query->where('category', $category);
        }

        if ($search = trim((string) $request->string('q'))) {
            $query->where(function ($sub) use ($search): void {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('summary', 'like', "%{$search}%");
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

        if (! $user->isAdministrador() && ! $user->can('documents.manage')) {
            return response()->json(['message' => 'Sem permissão para cadastrar documentos.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['required', 'integer', 'exists:condominiums,id'],
            'title' => ['required', 'string', 'max:180'],
            'category' => ['required', 'string', 'max:80'],
            'visibility' => ['required', 'in:public,management'],
            'summary' => ['nullable', 'string', 'max:2000'],
        ]);

        if (! $user->canSwitchCondominium() && (int) $validated['condominium_id'] !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado para cadastrar documento em outro condomínio.'], 403);
        }

        $document = Document::query()->create([
            'condominium_id' => $validated['condominium_id'],
            'title' => $validated['title'],
            'category' => $validated['category'],
            'visibility' => $validated['visibility'],
            'summary' => $validated['summary'] ?? null,
            'published_at' => now()->toDateString(),
        ]);

        $document->load('condominium:id,name');

        return response()->json(['data' => $document], 201);
    }

    public function download(Request $request, Document $document): Response|JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->canSwitchCondominium() && (int) $document->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao documento de outro condomínio.'], 403);
        }

        if (! $user->isAdministrador() && ! $user->can('documents.view')) {
            return response()->json(['message' => 'Sem permissão para baixar documentos.'], 403);
        }

        if (! $user->isAdministrador() && ! $user->can('documents.manage') && $document->visibility !== 'public') {
            return response()->json(['message' => 'Documento restrito à gestão.'], 403);
        }

        $document->load('condominium:id,name');
        $publishedAt = Carbon::parse($document->published_at)->toDateString();
        $content = implode("\n", [
            'Condo360 — Resumo de Documento',
            '==============================',
            "Título: {$document->title}",
            "Categoria: {$document->category}",
            "Condomínio: {$document->condominium->name}",
            "Visibilidade: {$document->visibility}",
            "Publicado em: {$publishedAt}",
            '',
            $document->summary ?: 'Sem resumo adicional cadastrado.',
        ]);

        return response($content, 200, [
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="documento-'.$document->id.'.txt"',
        ]);
    }
}
