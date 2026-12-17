<?php

use App\Http\Controllers\Api\V1\AclController;
use App\Http\Controllers\Api\V1\AnnouncementController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CondominiumController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\DocumentController;
use App\Http\Controllers\Api\V1\EmployeeController;
use App\Http\Controllers\Api\V1\MaintenanceOrderController;
use App\Http\Controllers\Api\V1\MatrixController;
use App\Http\Controllers\Api\V1\MoveRequestController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\OccurrenceController;
use App\Http\Controllers\Api\V1\PetController;
use App\Http\Controllers\Api\V1\ProfileSecurityController;
use App\Http\Controllers\Api\V1\ReservationController;
use App\Http\Controllers\Api\V1\SupplierController;
use App\Http\Controllers\Api\V1\SystemSettingsController;
use App\Http\Controllers\Api\V1\TicketController;
use App\Http\Controllers\Api\V1\UnitController;
use App\Http\Controllers\Api\V1\UsefulContactController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\VehicleController;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', fn (): JsonResponse => response()->json([
        'status' => 'ok',
        'service' => 'condo360-api',
        'framework' => 'Laravel '.app()->version(),
    ]))->name('api.v1.health');

    Route::post('/auth/login', [AuthController::class, 'login'])->name('api.v1.auth.login');
    Route::post('/auth/resident-code/request', [AuthController::class, 'requestResidentCode'])->name('api.v1.auth.resident-code.request');
    Route::post('/auth/resident-code/verify', [AuthController::class, 'verifyResidentCode'])->name('api.v1.auth.resident-code.verify');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/condominiums', [CondominiumController::class, 'index'])->name('api.v1.condominiums.index');
        Route::post('/condominiums', [CondominiumController::class, 'store'])->name('api.v1.condominiums.store');

        Route::middleware('role:administrador')->group(function (): void {
            Route::get('/users', [UserController::class, 'index'])->name('api.v1.users.index');
            Route::post('/users', [UserController::class, 'store'])->name('api.v1.users.store');
            Route::patch('/users/{user}', [UserController::class, 'update'])->name('api.v1.users.update');
            Route::delete('/users/{user}', [UserController::class, 'destroy'])->name('api.v1.users.destroy');

            Route::get('/acl', [AclController::class, 'index'])->name('api.v1.acl.index');
            Route::put('/acl/roles/{roleName}', [AclController::class, 'updateRole'])->name('api.v1.acl.roles.update');
        });
        Route::get('/auth/me', [AuthController::class, 'me'])->name('api.v1.auth.me');
        Route::post('/auth/logout', [AuthController::class, 'logout'])->name('api.v1.auth.logout');

        Route::post('/profile/photo', [ProfileSecurityController::class, 'uploadPhoto'])->name('api.v1.profile.photo.upload');
        Route::delete('/profile/photo', [ProfileSecurityController::class, 'deletePhoto'])->name('api.v1.profile.photo.delete');
        Route::post('/profile/two-factor/app/setup', [ProfileSecurityController::class, 'setupAppTwoFactor'])->name('api.v1.profile.2fa.app.setup');
        Route::post('/profile/two-factor/app/confirm', [ProfileSecurityController::class, 'confirmAppTwoFactor'])->name('api.v1.profile.2fa.app.confirm');
        Route::post('/profile/two-factor/email/setup', [ProfileSecurityController::class, 'setupEmailTwoFactor'])->name('api.v1.profile.2fa.email.setup');
        Route::post('/profile/two-factor/email/confirm', [ProfileSecurityController::class, 'confirmEmailTwoFactor'])->name('api.v1.profile.2fa.email.confirm');
        Route::delete('/profile/two-factor', [ProfileSecurityController::class, 'disableTwoFactor'])->name('api.v1.profile.2fa.disable');

        Route::get('/notifications', [NotificationController::class, 'index'])
            ->name('api.v1.notifications.index');
        Route::patch('/notifications/{notificationId}/read', [NotificationController::class, 'markAsRead'])
            ->name('api.v1.notifications.read');
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead'])
            ->name('api.v1.notifications.read-all');
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount'])
            ->middleware('ability:notifications:read')
            ->name('api.v1.notifications.unread-count');

        Route::middleware('permission:matrix.manage')->group(function (): void {
            Route::get('/matrix', [MatrixController::class, 'show'])->name('api.v1.matrix.show');
            Route::post('/matrix/generate', [MatrixController::class, 'generate'])->name('api.v1.matrix.generate');
            Route::post('/matrix/areas', [MatrixController::class, 'storeArea'])->name('api.v1.matrix.areas.store');
            Route::delete('/matrix/areas/{commonArea}', [MatrixController::class, 'destroyArea'])->name('api.v1.matrix.areas.destroy');
            Route::delete('/matrix/units/{unit}', [MatrixController::class, 'destroyUnit'])->name('api.v1.matrix.units.destroy');
        });

        Route::get('/dashboard', [DashboardController::class, 'index'])->name('api.v1.dashboard');

        Route::get('/announcements', [AnnouncementController::class, 'index'])->name('api.v1.announcements.index');
        Route::get('/announcements/audience-preview', [AnnouncementController::class, 'audiencePreview'])->name('api.v1.announcements.audience-preview');
        Route::post('/announcements', [AnnouncementController::class, 'store'])->name('api.v1.announcements.store');
        Route::patch('/announcements/{announcement}', [AnnouncementController::class, 'update'])->name('api.v1.announcements.update');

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

        Route::get('/vehicles', [VehicleController::class, 'index'])->name('api.v1.vehicles.index');
        Route::post('/vehicles', [VehicleController::class, 'store'])->name('api.v1.vehicles.store');
        Route::patch('/vehicles/{vehicle}', [VehicleController::class, 'update'])->name('api.v1.vehicles.update');
        Route::delete('/vehicles/{vehicle}', [VehicleController::class, 'destroy'])->name('api.v1.vehicles.destroy');

        Route::get('/occurrences', [OccurrenceController::class, 'index'])->name('api.v1.occurrences.index');
        Route::post('/occurrences', [OccurrenceController::class, 'store'])->name('api.v1.occurrences.store');
        Route::patch('/occurrences/{occurrence}', [OccurrenceController::class, 'update'])->name('api.v1.occurrences.update');

        Route::get('/useful-contacts', [UsefulContactController::class, 'index'])->name('api.v1.useful-contacts.index');
        Route::post('/useful-contacts', [UsefulContactController::class, 'store'])->name('api.v1.useful-contacts.store');
        Route::patch('/useful-contacts/{usefulContact}', [UsefulContactController::class, 'update'])->name('api.v1.useful-contacts.update');
        Route::delete('/useful-contacts/{usefulContact}', [UsefulContactController::class, 'destroy'])->name('api.v1.useful-contacts.destroy');

        Route::get('/move-requests', [MoveRequestController::class, 'index'])->name('api.v1.move-requests.index');
        Route::post('/move-requests', [MoveRequestController::class, 'store'])->name('api.v1.move-requests.store');
        Route::patch('/move-requests/{moveRequest}', [MoveRequestController::class, 'update'])->name('api.v1.move-requests.update');
        Route::delete('/move-requests/{moveRequest}', [MoveRequestController::class, 'destroy'])->name('api.v1.move-requests.destroy');

        Route::get('/units', [UnitController::class, 'index'])->name('api.v1.units.index');
        Route::post('/units', [UnitController::class, 'store'])->name('api.v1.units.store');
        Route::delete('/units/{unit}', [UnitController::class, 'destroy'])->name('api.v1.units.destroy');

        Route::get('/suppliers', [SupplierController::class, 'index'])->name('api.v1.suppliers.index');
        Route::post('/suppliers', [SupplierController::class, 'store'])->name('api.v1.suppliers.store');
        Route::patch('/suppliers/{supplier}', [SupplierController::class, 'update'])->name('api.v1.suppliers.update');
        Route::delete('/suppliers/{supplier}', [SupplierController::class, 'destroy'])->name('api.v1.suppliers.destroy');

        Route::get('/employees', [EmployeeController::class, 'index'])->name('api.v1.employees.index');
        Route::post('/employees', [EmployeeController::class, 'store'])->name('api.v1.employees.store');
        Route::patch('/employees/{employee}', [EmployeeController::class, 'update'])->name('api.v1.employees.update');
        Route::delete('/employees/{employee}', [EmployeeController::class, 'destroy'])->name('api.v1.employees.destroy');

        Route::get('/pets', [PetController::class, 'index'])->name('api.v1.pets.index');
        Route::post('/pets', [PetController::class, 'store'])->name('api.v1.pets.store');
        Route::patch('/pets/{pet}', [PetController::class, 'update'])->name('api.v1.pets.update');
        Route::delete('/pets/{pet}', [PetController::class, 'destroy'])->name('api.v1.pets.destroy');

        Route::get('/system/condominium', [SystemSettingsController::class, 'showCondominium'])->name('api.v1.system.condominium.show');
        Route::patch('/system/condominium', [SystemSettingsController::class, 'updateCondominium'])->name('api.v1.system.condominium.update');
        Route::patch('/system/convention', [SystemSettingsController::class, 'updateConvention'])->name('api.v1.system.convention.update');
        Route::get('/system/audit-logs', [SystemSettingsController::class, 'auditLogs'])->name('api.v1.system.audit-logs');
    });
});
