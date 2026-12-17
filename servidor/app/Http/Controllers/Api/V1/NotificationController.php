<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $items = $user->notifications()
            ->latest()
            ->limit(25)
            ->get()
            ->map(function (DatabaseNotification $notification): array {
                $data = $notification->data;

                return [
                    'id' => $notification->id,
                    'title' => (string) ($data['title'] ?? 'Notificação'),
                    'body' => (string) ($data['body'] ?? ''),
                    'category' => (string) ($data['category'] ?? 'geral'),
                    'action_url' => isset($data['action_url']) ? (string) $data['action_url'] : null,
                    'read_at' => $notification->read_at?->toIso8601String(),
                    'created_at' => $notification->created_at?->toIso8601String(),
                ];
            })
            ->values();

        return response()->json([
            'unread_count' => $user->unreadNotifications()->count(),
            'data' => $items,
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $unreadCount = $user->unreadNotifications()->count();
        /** @var DatabaseNotification|null $latest */
        $latest = $user->unreadNotifications()->latest()->first();
        $latestData = $latest ? $latest->data : [];

        return response()->json([
            'unread_count' => $unreadCount,
            'latest' => $latest ? [
                'id' => $latest->id,
                'title' => (string) ($latestData['title'] ?? 'Notificação'),
                'body' => (string) ($latestData['body'] ?? ''),
                'action_url' => isset($latestData['action_url']) ? (string) $latestData['action_url'] : null,
                'created_at' => $latest->created_at?->toIso8601String(),
            ] : null,
        ]);
    }

    public function markAsRead(Request $request, string $notificationId): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var DatabaseNotification|null $notification */
        $notification = $user->notifications()->whereKey($notificationId)->first();

        if (! $notification) {
            return response()->json(['message' => 'Notificação não encontrada.'], 404);
        }

        if ($notification->read_at === null) {
            $notification->markAsRead();
        }

        return response()->json([
            'unread_count' => $user->unreadNotifications()->count(),
        ]);
    }

    public function markAllAsRead(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $user->unreadNotifications()->update(['read_at' => now()]);

        return response()->json([
            'unread_count' => 0,
        ]);
    }
}
