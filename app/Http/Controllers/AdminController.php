<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\DocumentRequest;
use App\Models\Resident;
use App\Models\Staff;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    /**
     * Handle an admin login request.
     */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $admin = Admin::where('email', $credentials['email'])->first();

        if (! $admin || ! Hash::check($credentials['password'], $admin->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        return response()->json([
            'id' => $admin->id,
            'email' => $admin->email,
        ]);
    }

    /**
     * Provide dashboard summary metrics for the admin view.
     */
    public function summary(): JsonResponse
    {
        return response()->json([
            'staff_count' => Staff::count(),
            'resident_count' => Resident::count(),
            'pending_requests' => DocumentRequest::where('status', DocumentRequest::STATUS_PENDING)->count(),
        ]);
    }

    /**
     * Provide the latest activity for the admin view, including
     * processed document requests and newly created resident accounts.
     */
    public function activities(): JsonResponse
    {
        $documentActivities = DocumentRequest::with([
            'resident:id,first_name,middle_name,last_name',
            'document:id,name,slug',
        ])
            ->where('status', '!=', DocumentRequest::STATUS_PENDING)
            ->orderByDesc('updated_at')
            ->limit(10)
            ->get()
            ->map(function (DocumentRequest $request) {
                return [
                    'type' => 'request',
                    'id' => $request->id,
                    'request_type' => $request->request_type,
                    'status' => $request->status,
                    'staff_name' => $request->staff_name,
                    'requester_name' => $request->requester_name,
                    'document_name' => $request->document?->name ?? null,
                    'updated_at' => $request->updated_at?->toISOString(),
                ];
            });

        $registrationActivities = Resident::orderByDesc('created_at')
            ->limit(10)
            ->get([
                'id',
                'first_name',
                'middle_name',
                'last_name',
                'created_at',
            ])
            ->map(function (Resident $resident) {
                $fullName = trim(
                    sprintf(
                        '%s %s %s',
                        $resident->first_name,
                        $resident->middle_name ?? '',
                        $resident->last_name
                    )
                );

                return [
                    'type' => 'resident_signup',
                    'id' => $resident->id,
                    'request_type' => null,
                    'status' => 'created',
                    'staff_name' => null,
                    'requester_name' => $fullName,
                    'document_name' => null,
                    'updated_at' => $resident->created_at?->toISOString(),
                ];
            });

        $activities = $documentActivities
            ->merge($registrationActivities)
            ->sortByDesc('updated_at')
            ->take(10)
            ->values();

        return response()->json($activities);
    }
}


