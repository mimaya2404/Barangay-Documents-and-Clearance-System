<?php

namespace App\Http\Controllers;

use App\Models\Resident;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;

class ResidentController extends Controller
{
    /**
     * Display a listing of all residents (admin view).
     */
    public function index(): JsonResponse
    {
        $residents = Resident::orderBy('last_name')
            ->orderBy('first_name')
            ->get([
                'id',
                'first_name',
                'middle_name',
                'last_name',
                'sex',
                'civil_status',
                'place_of_birth',
                'citizenship',
                'birthday',
                'age',
                'zone',
                'phone_number',
                'email',
                'is_banned',
                'created_at',
            ]);

        return response()->json($residents);
    }

    /**
     * Store a newly created resident in storage.
     */
    public function store(Request $request): Response
    {
        $data = $request->validate([
            'first_name'    => ['required', 'string', 'max:50', 'regex:/^[A-Za-z\s]+$/'],
            'middle_name'   => ['nullable', 'string', 'max:50', 'regex:/^[A-Za-z\s]+$/'],
            'last_name'     => ['required', 'string', 'max:50', 'regex:/^[A-Za-z\s]+$/'],
            'sex'           => ['required', 'string', 'in:male,female,other'],
            'civil_status'  => ['required', 'string', 'max:30'],
            'place_of_birth'=> ['required', 'string', 'max:255'],
            'citizenship'   => ['required', 'string', 'max:100'],
            'birthday'      => ['required', 'date', 'before:today'],
            'zone'          => ['required', 'integer', 'min:1', 'max:7'],
            'phone_number'  => ['required', 'digits:11'],
            'email'         => ['required', 'string', 'email', 'max:255', 'unique:residents,email'],
            'password'      => ['required', 'string', 'min:8', 'max:50'],
        ]);

        $age = Carbon::parse($data['birthday'])->age;

        Resident::create([
            ...$data,
            'age' => $age,
            'password' => Hash::make($data['password']),
        ]);

        return response()->noContent(201);
    }

    /**
     * Handle a resident login request.
     */
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $resident = Resident::where('email', $credentials['email'])->first();

        if (! $resident || ! Hash::check($credentials['password'], $resident->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if ($resident->is_banned) {
            return response()->json([
                'message' => 'This account has been banned.',
            ], 403);
        }

        return response()->json([
            'id' => $resident->id,
            'first_name' => $resident->first_name,
            'middle_name' => $resident->middle_name,
            'last_name' => $resident->last_name,
            'sex' => $resident->sex,
            'civil_status' => $resident->civil_status,
            'place_of_birth' => $resident->place_of_birth,
            'citizenship' => $resident->citizenship,
            'birthday' => $resident->birthday,
            'age' => $resident->age,
            'zone' => $resident->zone,
            'phone_number' => $resident->phone_number,
            'email' => $resident->email,
            'is_banned' => (bool) $resident->is_banned,
        ]);
    }

    /**
     * Update the specified resident's profile.
     */
    public function update(Request $request, Resident $resident): JsonResponse
    {
        $data = $request->validate([
            'first_name'   => ['required', 'string', 'max:50', 'regex:/^[A-Za-z\s]+$/'],
            'middle_name'  => ['nullable', 'string', 'max:50', 'regex:/^[A-Za-z\s]+$/'],
            'last_name'    => ['required', 'string', 'max:50', 'regex:/^[A-Za-z\s]+$/'],
            'sex'          => ['required', 'string', 'in:male,female,other'],
            'civil_status' => ['required', 'string', 'max:30'],
            'place_of_birth' => ['required', 'string', 'max:255'],
            'citizenship'   => ['required', 'string', 'max:100'],
            'birthday'     => ['required', 'date', 'before:today'],
            'zone'         => ['required', 'integer', 'min:1', 'max:7'],
            'phone_number' => ['required', 'digits:11'],
            'email'        => ['required', 'string', 'email', 'max:255', 'unique:residents,email,'.$resident->id],
        ]);

        $age = Carbon::parse($data['birthday'])->age;

        $resident->update([
            ...$data,
            'age' => $age,
        ]);

        return response()->json([
            'id' => $resident->id,
            'first_name' => $resident->first_name,
            'middle_name' => $resident->middle_name,
            'last_name' => $resident->last_name,
            'sex' => $resident->sex,
            'civil_status' => $resident->civil_status,
            'place_of_birth' => $resident->place_of_birth,
            'citizenship' => $resident->citizenship,
            'birthday' => $resident->birthday,
            'age' => $resident->age,
            'zone' => $resident->zone,
            'phone_number' => $resident->phone_number,
            'email' => $resident->email,
        ]);
    }

    /**
     * Update the specified resident's password.
     */
    public function updatePassword(Request $request, Resident $resident): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        if (! Hash::check($data['current_password'], $resident->password)) {
            return response()->json([
                'message' => 'Current password is incorrect.',
            ], 422);
        }

        $resident->update([
            'password' => Hash::make($data['password']),
        ]);

        return response()->json([
            'message' => 'Password updated successfully.',
        ]);
    }

    /**
     * Allow an admin to reset a resident password without the current password.
     */
    public function adminResetPassword(Request $request, Resident $resident): JsonResponse
    {
        $data = $request->validate([
            'password' => ['required', 'string', 'min:8'],
        ]);

        $resident->update([
            'password' => Hash::make($data['password']),
        ]);

        return response()->json([
            'message' => 'Resident password reset successfully.',
        ]);
    }

    /**
     * Ban a resident account (admin action).
     */
    public function ban(Resident $resident): JsonResponse
    {
        $resident->update(['is_banned' => true]);

        return response()->json([
            'message' => 'Resident account has been banned.',
        ]);
    }

    /**
     * Unban a resident account (admin action).
     */
    public function unban(Resident $resident): JsonResponse
    {
        $resident->update(['is_banned' => false]);

        return response()->json([
            'message' => 'Resident account has been unbanned.',
        ]);
    }

    /**
     * Delete a resident account (admin action).
     */
    public function destroy(Resident $resident): JsonResponse
    {
        $resident->delete();

        return response()->json([
            'message' => 'Resident account deleted.',
        ]);
    }
}


