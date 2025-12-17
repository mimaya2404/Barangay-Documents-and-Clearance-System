<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ResidentController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\RequestController;
use App\Http\Controllers\ContactMessageController;
use App\Http\Controllers\DocumentController;

Route::middleware('api')->group(function () {
    // Resident routes
    Route::post('/residents', [ResidentController::class, 'store']);
    Route::post('/residents/login', [ResidentController::class, 'login']);
    Route::put('/residents/{resident}', [ResidentController::class, 'update']);
    Route::put('/residents/{resident}/password', [ResidentController::class, 'updatePassword']);
    Route::get('/residents/{resident}/requests', [RequestController::class, 'residentRequests']);
    Route::get('/residents/{resident}/requests/summary', [RequestController::class, 'residentSummary']);

    // Admin routes
    Route::post('/admin/login', [AdminController::class, 'login']);
    Route::get('/admin/summary', [AdminController::class, 'summary']);
    Route::get('/admin/activities', [AdminController::class, 'activities']);
    Route::get('/admin/staff', [StaffController::class, 'index']);
    Route::post('/admin/staff', [StaffController::class, 'store']);
    Route::put('/admin/staff/{staff}/password', [StaffController::class, 'resetPassword']);
    Route::put('/admin/staff/{staff}/ban', [StaffController::class, 'ban']);
    Route::put('/admin/staff/{staff}/unban', [StaffController::class, 'unban']);
    Route::delete('/admin/staff/{staff}', [StaffController::class, 'destroy']);
    Route::get('/admin/residents', [ResidentController::class, 'index']);
    Route::put('/admin/residents/{resident}/password', [ResidentController::class, 'adminResetPassword']);
    Route::put('/admin/residents/{resident}/ban', [ResidentController::class, 'ban']);
    Route::put('/admin/residents/{resident}/unban', [ResidentController::class, 'unban']);
    Route::delete('/admin/residents/{resident}', [ResidentController::class, 'destroy']);

    // Staff routes
    Route::post('/staff/login', [StaffController::class, 'login']);
    Route::put('/staff/{staff}', [StaffController::class, 'update']);
    Route::put('/staff/{staff}/password', [StaffController::class, 'updatePassword']);
    Route::get('/staff/summary', [StaffController::class, 'summary']);

    // Request routes
    Route::get('/requests', [RequestController::class, 'index']);
    Route::post('/requests', [RequestController::class, 'store']);
    Route::put('/requests/{documentRequest}', [RequestController::class, 'updateStatus']);
    Route::post('/requests/{documentRequest}/claim', [RequestController::class, 'claim']);
    Route::get('/requests/requestant-names', [RequestController::class, 'requestantNames']);

    // Documents
    Route::get('/documents', [DocumentController::class, 'index']);
    Route::post('/documents', [DocumentController::class, 'store']);
    Route::post('/documents/import', [DocumentController::class, 'importDocx']);
    Route::post('/documents/{document}/generate', [DocumentController::class, 'generateDocx']);
    // Document management
    Route::put('/documents/{document}/disable', [DocumentController::class, 'disable']);
    Route::put('/documents/{document}/enable', [DocumentController::class, 'enable']);
    Route::delete('/documents/{document}', [DocumentController::class, 'destroy']);

    // Contact routes
    Route::post('/contact', [ContactMessageController::class, 'store']);
});


