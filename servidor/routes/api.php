<?php

use App\Http\Controllers\Api\V1\AnnouncementController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CondominiumController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\DocumentController;
use App\Http\Controllers\Api\V1\MaintenanceOrderController;
use App\Http\Controllers\Api\V1\ReservationController;
use App\Http\Controllers\Api\V1\TicketController;
use App\Http\Controllers\Api\V1\UserController;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', fn (): JsonResponse => response()->json([
        'status' => 'ok',
        'service' => 'condo360-api',
        'framework' => 'Laravel '.app()->version(),
    ]))->name('api.v1.health');

    Route::post('/auth/register', [AuthController::class, 'register'])->name('api.v1.auth.register');
    Route::post('/auth/login', [AuthController::class, 'login'])->name('api.v1.auth.login');
    Route::get('/condominiums', [CondominiumController::class, 'index'])->name('api.v1.condominiums.index');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::post('/condominiums', [CondominiumController::class, 'store'])->name('api.v1.condominiums.store');

        Route::middleware('role:administrador')->group(function (): void {
            Route::get('/users', [UserController::class, 'index'])->name('api.v1.users.index');
            Route::post('/users', [UserController::class, 'store'])->name('api.v1.users.store');
            Route::patch('/users/{user}', [UserController::class, 'update'])->name('api.v1.users.update');
            Route::delete('/users/{user}', [UserController::class, 'destroy'])->name('api.v1.users.destroy');
        });
        Route::get('/auth/me', [AuthController::class, 'me'])->name('api.v1.auth.me');
        Route::post('/auth/logout', [AuthController::class, 'logout'])->name('api.v1.auth.logout');

        Route::get('/notifications/unread-count', function (Request $request): JsonResponse {
            /** @var User $user */
            $user = $request->user();

            return response()->json([
                'unread_count' => $user->unreadNotifications()->count(),
            ]);
        })->middleware('ability:notifications:read')->name('api.v1.notifications.unread-count');

        Route::get('/dashboard', [DashboardController::class, 'index'])->name('api.v1.dashboard');

        Route::get('/announcements', [AnnouncementController::class, 'index'])->name('api.v1.announcements.index');
        Route::post('/announcements', [AnnouncementController::class, 'store'])->name('api.v1.announcements.store');

        Route::get('/tickets', [TicketController::class, 'index'])->name('api.v1.tickets.index');
        Route::post('/tickets', [TicketController::class, 'store'])->name('api.v1.tickets.store');
        Route::patch('/tickets/{ticket}', [TicketController::class, 'update'])->name('api.v1.tickets.update');

        Route::get('/reservations', [ReservationController::class, 'index'])->name('api.v1.reservations.index');
        Route::post('/reservations', [ReservationController::class, 'store'])->name('api.v1.reservations.store');
        Route::delete('/reservations/{reservation}', [ReservationController::class, 'cancel'])->name('api.v1.reservations.cancel');

        Route::get('/documents', [DocumentController::class, 'index'])->name('api.v1.documents.index');
        Route::post('/documents', [DocumentController::class, 'store'])->name('api.v1.documents.store');
        Route::get('/documents/{document}/download', [DocumentController::class, 'download'])->name('api.v1.documents.download');

        Route::get('/maintenance-orders', [MaintenanceOrderController::class, 'index'])->name('api.v1.maintenance.index');
        Route::post('/maintenance-orders', [MaintenanceOrderController::class, 'store'])->name('api.v1.maintenance.store');
        Route::patch('/maintenance-orders/{maintenanceOrder}', [MaintenanceOrderController::class, 'update'])->name('api.v1.maintenance.update');
    });
});
