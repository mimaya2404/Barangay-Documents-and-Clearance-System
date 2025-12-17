<?php

namespace App\Http\Controllers;

use App\Mail\RequestDeclinedNotification;
use App\Mail\RequestDoneNotification;
use App\Models\DocumentRequest;
use App\Models\Document;
use App\Models\Resident;
use Carbon\CarbonInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request as HttpRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class RequestController extends Controller
{
    /**
     * Display a listing of all resident requests (staff view).
     */
    public function index(HttpRequest $request): JsonResponse
    {
        $mode = $request->query('mode');
        $staffName = $request->query('staff_name');

        $query = DocumentRequest::with([
            'resident:id,first_name,middle_name,last_name',
            'document:id,name,slug,price',
        ])->orderByDesc('created_at');

        if ($mode === 'available') {
            $query->where('status', DocumentRequest::STATUS_PENDING)->whereNull('staff_name');
        } elseif ($mode === 'mine' && $staffName) {
            $query->where('status', DocumentRequest::STATUS_PENDING)->where('staff_name', $staffName);
        }

        $requests = $query->get();

        return response()->json(
            $requests->map(fn (DocumentRequest $request) => $this->formatRequest($request))
        );
    }

    /**
     * Display requests for a specific resident.
     */
    public function residentRequests(Resident $resident): JsonResponse
    {
        $requests = $resident->requests()
            ->orderByDesc('created_at')
            ->with([
                'resident:id,first_name,middle_name,last_name',
                'document:id,name,slug,price',
            ])
            ->get();

        return response()->json(
            $requests->map(fn (DocumentRequest $request) => $this->formatRequest($request))
        );
    }

    /**
     * Provide resident-specific counts and recent activity.
     */
    public function residentSummary(Resident $resident): JsonResponse
    {
        $pending = DocumentRequest::where('resident_id', $resident->id)
            ->where('status', DocumentRequest::STATUS_PENDING)
            ->count();
        $done = DocumentRequest::where('resident_id', $resident->id)
            ->where('status', DocumentRequest::STATUS_DONE)
            ->count();
        $rejected = DocumentRequest::where('resident_id', $resident->id)
            ->where('status', DocumentRequest::STATUS_REJECTED)
            ->count();

        $activities = DocumentRequest::where('resident_id', $resident->id)
            ->orderByDesc('updated_at')
            ->limit(5)
            ->get()
            ->map(fn (DocumentRequest $request) => [
                'id' => $request->id,
                'request_type' => $request->request_type,
                'status' => $request->status,
                'message' => $this->formatResidentActivity($request),
                'updated_at' => $this->formatTimestamp($request->updated_at),
            ]);

        return response()->json([
            'counts' => [
                'pending' => $pending,
                'done' => $done,
                'rejected' => $rejected,
            ],
            'activities' => $activities,
        ]);
    }

    /**
     * Store a newly created document request.
     */
    public function store(HttpRequest $request): JsonResponse
    {
        $data = $request->validate([
            'resident_id' => ['required', 'integer', 'exists:residents,id'],
            'document_id' => ['required', 'integer', 'exists:documents,id'],
            'requester_name' => ['required', 'string', 'max:255'],
            'purpose' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'integer', 'min:1', 'max:10'],
        ]);

        $residentId = $data['resident_id'];
        $document = Document::findOrFail($data['document_id']);

        $hasPending = DocumentRequest::where('resident_id', $residentId)
            ->where('document_id', $document->id)
            ->where('status', DocumentRequest::STATUS_PENDING)
            ->exists();

        if ($hasPending) {
            return response()->json([
                'message' => 'You already have a pending request for this document.',
            ], 422);
        }

        $documentRequest = DocumentRequest::create([
            'resident_id' => $residentId,
            'document_id' => $document->id,
            'request_type' => $document->slug,
            'requester_name' => trim($data['requester_name']),
            'purpose' => trim($data['purpose']),
            'quantity' => $data['quantity'],
            'content' => null,
            'status' => DocumentRequest::STATUS_PENDING,
            'staff_name' => null,
        ]);

        return response()->json(
            $this->formatRequest(
                $documentRequest            ->load([
                'resident:id,first_name,middle_name,last_name',
                'document:id,name,slug,price',
            ])
            ),
            201
        );
    }

    /**
     * Get unique requestant names from all requests.
     */
    public function requestantNames(): JsonResponse
    {
        $names = DocumentRequest::whereNotNull('requester_name')
            ->where('requester_name', '!=', '')
            ->distinct()
            ->orderBy('requester_name')
            ->pluck('requester_name')
            ->toArray();

        return response()->json($names);
    }

    /**
     * Update the status of a document request.
     */
    public function updateStatus(HttpRequest $request, DocumentRequest $documentRequest): JsonResponse
    {
        $data = $request->validate([
            'status' => [
                'required',
                Rule::in([
                    DocumentRequest::STATUS_PENDING,
                    DocumentRequest::STATUS_DONE,
                    DocumentRequest::STATUS_REJECTED,
                    DocumentRequest::STATUS_CLAIMED,
                    DocumentRequest::STATUS_NO_ARRIVAL,
                ]),
            ],
            'staff_name' => [
                'nullable',
                'string',
                'max:255',
                Rule::requiredIf(fn () => $request->input('status') !== DocumentRequest::STATUS_PENDING),
            ],
        ]);

        $documentRequest->update([
            'status' => $data['status'],
            'staff_name' => $data['status'] === DocumentRequest::STATUS_PENDING
                ? null
                : trim((string) $data['staff_name']),
        ]);

        // Load relationships including resident with email
        $documentRequest->load([
            'resident:id,first_name,middle_name,last_name,email',
            'document:id,name,slug,price',
        ]);

        // Send email notification for done or rejected status
        if (in_array($data['status'], [DocumentRequest::STATUS_DONE, DocumentRequest::STATUS_REJECTED])) {
            // Refresh to ensure we have the latest data
            $documentRequest->refresh();
            $documentRequest->load([
                'resident:id,first_name,middle_name,last_name,email',
                'document:id,name,slug,price',
            ]);
            
            $resident = $documentRequest->resident;
            
            if ($resident && $resident->email) {
                try {
                    Log::info('Attempting to send email notification', [
                        'request_id' => $documentRequest->id,
                        'resident_email' => $resident->email,
                        'status' => $data['status'],
                        'document_name' => $documentRequest->document?->name,
                    ]);
                    
                    if ($data['status'] === DocumentRequest::STATUS_DONE) {
                        Mail::to($resident->email)->send(new RequestDoneNotification($documentRequest));
                        Log::info('Email sent successfully for done status', [
                            'request_id' => $documentRequest->id,
                            'resident_email' => $resident->email,
                        ]);
                    } elseif ($data['status'] === DocumentRequest::STATUS_REJECTED) {
                        Mail::to($resident->email)->send(new RequestDeclinedNotification($documentRequest));
                        Log::info('Email sent successfully for rejected status', [
                            'request_id' => $documentRequest->id,
                            'resident_email' => $resident->email,
                        ]);
                    }
                } catch (\Exception $e) {
                    // Log the error but don't fail the request update
                    Log::error('Failed to send email notification: ' . $e->getMessage(), [
                        'request_id' => $documentRequest->id,
                        'resident_email' => $resident->email,
                        'status' => $data['status'],
                        'error_trace' => $e->getTraceAsString(),
                    ]);
                }
            } else {
                Log::warning('Email not sent - resident or email not found', [
                    'request_id' => $documentRequest->id,
                    'has_resident' => $resident !== null,
                    'has_email' => $resident && $resident->email ? true : false,
                ]);
            }
        }

        return response()->json(
            $this->formatRequest($documentRequest)
        );
    }

    /**
     * Claim a pending request so only the acquiring staff will see it.
     */
    public function claim(HttpRequest $request, DocumentRequest $documentRequest): JsonResponse
    {
        if ($documentRequest->status !== DocumentRequest::STATUS_PENDING) {
            return response()->json([
                'message' => 'Only pending requests can be acquired.',
            ], 422);
        }

        if ($documentRequest->staff_name) {
            return response()->json([
                'message' => 'This request is already acquired by another staff.',
            ], 422);
        }

        $data = $request->validate([
            'staff_name' => ['required', 'string', 'max:255'],
        ]);

        $documentRequest->update([
            'staff_name' => trim($data['staff_name']),
        ]);

        return response()->json(
            $this->formatRequest($documentRequest            ->load([
                'resident:id,first_name,middle_name,last_name',
                'document:id,name,slug,price',
            ]))
        );
    }

    protected function formatRequest(DocumentRequest $request): array
    {
        return [
            'id' => $request->id,
            'resident_id' => $request->resident_id,
            'request_type' => $request->request_type,
            'requester_name' => $request->requester_name,
            'purpose' => $request->purpose,
            'quantity' => $request->quantity,
            'content' => $request->content,
            'status' => $request->status,
            'staff_name' => $request->staff_name,
            'created_at' => $this->formatTimestamp($request->created_at),
            'updated_at' => $this->formatTimestamp($request->updated_at),
            'document' => $request->document ? [
                'id' => $request->document->id,
                'name' => $request->document->name,
                'slug' => $request->document->slug,
                'price' => $request->document->price ?? 0,
            ] : null,
            'resident' => $request->resident ? [
                'id' => $request->resident->id,
                'first_name' => $request->resident->first_name,
                'middle_name' => $request->resident->middle_name,
                'last_name' => $request->resident->last_name,
            ] : null,
        ];
    }

    protected function formatTimestamp(?CarbonInterface $timestamp): ?string
    {
        return $timestamp?->toISOString();
    }

    protected function formatResidentActivity(DocumentRequest $request): string
    {
        $label = $request->document?->name ?? 'Request';

        return match ($request->status) {
            DocumentRequest::STATUS_DONE => "{$label} was marked as done by barangay staff. (You can claim it now)",
            DocumentRequest::STATUS_REJECTED => "Your request {$label} is declined, request again.",
            DocumentRequest::STATUS_CLAIMED => "Your {$label} has been claimed.",
            DocumentRequest::STATUS_NO_ARRIVAL => "Your {$label} was marked as no arrival.",
            default => "{$label} is awaiting review.",
        };
    }
}


