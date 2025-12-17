<?php

namespace App\Http\Controllers;

use App\Models\DocumentRequest;
use App\Models\Staff;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class StaffController extends Controller
{
    /**
     * Display a listing of staff accounts.
     */
    public function index(): JsonResponse
    {
        $staff = Staff::orderBy('last_name')
            ->orderBy('first_name')
            ->get([
                'id',
                'first_name',
                'middle_name',
                'last_name',
                'phone_number',
                'email',
                'is_banned',
                'created_at',
            ]);

        return response()->json($staff);
    }

    /**
     * Store a newly created staff account.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'first_name'   => ['required', 'string', 'max:255'],
            'middle_name'  => ['nullable', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'],
            'last_name'    => ['required', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'],
            'phone_number' => ['required', 'digits:11'],
            'email'        => ['required', 'string', 'email', 'max:255', 'unique:staff,email'],
            'password'     => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $staff = Staff::create([
            ...$data,
            'password' => Hash::make($data['password']),
        ]);

        return response()->json($this->formatStaffResponse($staff), 201);
    }

    /**
     * Handle a staff login request.
     */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $staff = Staff::where('email', $credentials['email'])->first();

        if (! $staff || ! Hash::check($credentials['password'], $staff->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if ($staff->is_banned) {
            return response()->json([
                'message' => 'This account has been banned.',
            ], 403);
        }

        return response()->json($this->formatStaffResponse($staff));
    }

    /**
     * Update the specified staff profile (used by staff members).
     */
    public function update(Request $request, Staff $staff): JsonResponse
    {
        $data = $request->validate([
            'first_name'   => ['required', 'string', 'max:255'],
            'middle_name'  => ['nullable', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'],
            'last_name'    => ['required', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'],
            'phone_number' => ['required', 'digits:11'],
            'email'        => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('staff', 'email')->ignore($staff->id),
            ],
        ]);

        $staff->update($data);

        return response()->json($this->formatStaffResponse($staff));
    }

    /**
     * Update password for a staff member (requires current password).
     */
    public function updatePassword(Request $request, Staff $staff): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password'         => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        if (! Hash::check($data['current_password'], $staff->password)) {
            return response()->json([
                'message' => 'Current password is incorrect.',
            ], 422);
        }

        $staff->update([
            'password' => Hash::make($data['password']),
        ]);

        return response()->json([
            'message' => 'Password updated successfully.',
        ]);
    }

    /**
     * Reset a staff password without requiring current password (admin action).
     */
    public function resetPassword(Request $request, Staff $staff): JsonResponse
    {
        $data = $request->validate([
            'password' => ['required', 'string', 'min:8'],
        ]);

        $staff->update([
            'password' => Hash::make($data['password']),
        ]);

        return response()->json([
            'message' => 'Staff password reset successfully.',
        ]);
    }

    /**
     * Ban a staff account (admin action).
     */
    public function ban(Staff $staff): JsonResponse
    {
        $staff->update(['is_banned' => true]);

        return response()->json([
            'message' => 'Staff account has been banned.',
        ]);
    }

    /**
     * Unban a staff account (admin action).
     */
    public function unban(Staff $staff): JsonResponse
    {
        $staff->update(['is_banned' => false]);

        return response()->json([
            'message' => 'Staff account has been unbanned.',
        ]);
    }

    /**
     * Permanently delete a staff account.
     */
    public function destroy(Staff $staff): JsonResponse
    {
        $staff->delete();

        return response()->json([
            'message' => 'Staff account deleted.',
        ]);
    }

    /**
     * Shape staff data for API responses.
     */
    protected function formatStaffResponse(Staff $staff): array
    {
        return [
            'id' => $staff->id,
            'first_name' => $staff->first_name,
            'middle_name' => $staff->middle_name,
            'last_name' => $staff->last_name,
            'phone_number' => $staff->phone_number,
            'email' => $staff->email,
            'is_banned' => (bool) $staff->is_banned,
        ];
    }

    /**
     * Provide summary metrics for staff dashboard.
     */
    public function summary(Request $request): JsonResponse
    {
        $staffName = $request->query('staff_name');
        
        $summary = [
            'total_requests' => DocumentRequest::count(),
            'pending_requests' => DocumentRequest::where('status', DocumentRequest::STATUS_PENDING)->count(),
        ];
        
        if ($staffName) {
            $summary['todo_requests'] = DocumentRequest::where('status', DocumentRequest::STATUS_PENDING)
                ->where('staff_name', $staffName)
                ->count();
        }
        
        return response()->json($summary);
    }
}

