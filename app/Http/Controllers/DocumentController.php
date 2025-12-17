<?php

namespace App\Http\Controllers;

use App\Models\Document;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use PhpOffice\PhpWord\IOFactory;
use PhpOffice\PhpWord\TemplateProcessor;
use Throwable;
use DOMDocument;
use ZipArchive;

class DocumentController extends Controller
{
    /**
     * List all available document templates.
     */
    public function index(): JsonResponse
    {
        $documents = Document::orderBy('name')
            ->get([
                'id',
                'name',
                'slug',
                'category',
                'description',
                'price',
                'template_html',
                'docx_path',
                'placeholders',
                'bold_placeholders',
                'disabled',
                'updated_at',
            ]);

        return response()->json($documents);
    }

    /**
     * Store a newly created document template.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'price' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'template_html' => ['required', 'string'],
            'placeholders' => ['nullable', 'array'],
            'placeholders.*' => ['string', 'max:120'],
            'bold_placeholders' => ['nullable', 'boolean'],
            'created_by' => ['nullable', 'integer', 'exists:admins,id'],
        ]);

        $slugBase = Str::slug($data['name']);
        $slug = $this->ensureUniqueSlug($slugBase ?: Str::random(12));

        $document = Document::create([
            'name' => $data['name'],
            'slug' => $slug,
            'category' => $data['category'] ?? null,
            'description' => $data['description'] ?? null,
            'price' => $data['price'] ?? 0,
            'template_html' => $data['template_html'],
            'placeholders' => $data['placeholders'] ?? $this->detectPlaceholders($data['template_html']),
            'bold_placeholders' => $request->boolean('bold_placeholders'),
            'created_by' => $data['created_by'] ?? null,
        ]);

        return response()->json($document, 201);
    }

    /**
     * Import a .docx file, convert it to HTML, and store as a template.
     */
    public function importDocx(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],
            'price' => ['nullable', 'numeric', 'min:0', 'max:999999.99'],
            'created_by' => ['nullable', 'integer', 'exists:admins,id'],
            'bold_placeholders' => ['nullable', 'boolean'],
            'docx_file' => ['required', 'file', 'mimes:docx', 'max:10240'], // 10MB limit
        ]);

        $uploaded = $request->file('docx_file');

        // Prefer using the uploaded temp path; fall back to storing if missing.
        $tempPath = null;
        $fullPath = $uploaded->getRealPath();
        if (!$fullPath || !file_exists($fullPath)) {
            $tempPath = $uploaded->store('document-imports');
            $fullPath = Storage::path($tempPath);
        }

        if (!$uploaded->isValid()) {
            return response()->json([
                'message' => 'Upload failed. Please try again with a valid .docx file.',
                'error' => $uploaded->getErrorMessage(),
            ], 422);
        }

        if (!file_exists($fullPath)) {
            return response()->json([
                'message' => 'The uploaded file could not be found on the server. Please re-upload the .docx file.',
            ], 422);
        }

        if (filesize($fullPath) <= 0) {
            return response()->json([
                'message' => 'The uploaded file is empty. Please re-save the document as .docx and upload again.',
            ], 422);
        }

        $html = '';
        $tempHtmlFile = null;
        $storedDocxPath = null;
        $slugBase = Str::slug($data['name']);

        try {
            // If ZipArchive is missing, PhpWord cannot read .docx files.
            if (!class_exists(\ZipArchive::class)) {
                throw new \RuntimeException('PHP ZipArchive extension is not enabled. Please enable it in php.ini.');
            }

            $phpWord = IOFactory::load($fullPath, 'Word2007');
            $tempHtmlFile = tempnam(sys_get_temp_dir(), 'docx-html-');
            $htmlWriter = IOFactory::createWriter($phpWord, 'HTML');
            $htmlWriter->save($tempHtmlFile);
            $rawHtml = file_get_contents($tempHtmlFile) ?: '';

            // Embed images as base64 so size/position remain intact when staff generate.
            $baseDir = dirname($tempHtmlFile);
            $html = $this->embedImagesAsDataUri($rawHtml, $baseDir);

            // Persist the original docx for faithful rendering during staff generation.
            $storedDocxPath = $request->file('docx_file')->storeAs(
                'document-templates',
                ($slugBase ?: Str::random(8)) . '-' . Str::random(6) . '.docx'
            );
        } catch (Throwable $e) {
            return response()->json([
                'message' => 'Unable to process the uploaded Word file. Please ensure it is a valid .docx document.',
                'error' => $e->getMessage(),
            ], 422);
        } finally {
            if ($tempHtmlFile && file_exists($tempHtmlFile)) {
                @unlink($tempHtmlFile);
            }
            if ($tempPath) {
                Storage::delete($tempPath);
            }
        }

        if ($html === '') {
            return response()->json([
                'message' => 'The uploaded file could not be converted to HTML.',
            ], 422);
        }

        $slugBase = Str::slug($data['name']);
        $slug = $this->ensureUniqueSlug($slugBase ?: Str::random(12));
        $placeholders = $this->detectPlaceholders($html);

        $document = Document::create([
            'name' => $data['name'],
            'slug' => $slug,
            'category' => $data['category'] ?? null,
            'description' => $data['description'] ?? null,
            'price' => $data['price'] ?? 0,
            'template_html' => $html,
            'docx_path' => $storedDocxPath ?? null,
            'placeholders' => $placeholders,
            'bold_placeholders' => $request->boolean('bold_placeholders'),
            'created_by' => $data['created_by'] ?? null,
        ]);

        return response()->json($document, 201);
    }

    /**
     * Generate a DOCX with placeholders filled, using the original imported docx to preserve layout.
     */
    public function generateDocx(Request $request, Document $document)
    {
        if (!$document->docx_path || !Storage::exists($document->docx_path)) {
            return response()->json(['message' => 'Template file not found for this document.'], 404);
        }

        $data = $request->validate([
            'requestant_name' => ['required', 'string', 'max:255'],
            'staff_name' => ['required', 'string', 'max:255'],
            'timestamp' => ['required', 'string', 'max:255'],
            'age' => ['nullable', 'string', 'max:50'],
            'zone' => ['nullable', 'string', 'max:50'],
            'purpose' => ['nullable', 'string'],
            'sex' => ['nullable', 'string', 'max:50'],
            'dob' => ['nullable', 'string', 'max:100'],
            'pob' => ['nullable', 'string', 'max:255'],
            'civil_status' => ['nullable', 'string', 'max:100'],
            'citizenship' => ['nullable', 'string', 'max:100'],
        ]);

        $placeholderMap = [
            '[RESIDENT_NAME]' => $data['requestant_name'],
            '[PREPARED_BY]' => $data['staff_name'],
            '[ISSUE_DATE]' => $data['timestamp'],
            '[ISSUED_DATE]' => $data['timestamp'],
            '[AGE]' => $data['age'] ?? '',
            '[ZONE]' => $data['zone'] ?? '',
            '[PURPOSE]' => $data['purpose'] ?? '',
            '[SEX]' => $data['sex'] ?? '',
            '[DOB]' => $data['dob'] ?? '',
            '[POB]' => $data['pob'] ?? '',
            '[CIVIL_STATUS]' => $data['civil_status'] ?? '',
            '[CITIZENSHIP]' => $data['citizenship'] ?? '',
        ];

        $tempOutput = $this->replacePlaceholdersDirectly(
            Storage::path($document->docx_path),
            $placeholderMap,
            (bool) $document->bold_placeholders
        );

        return response()->download($tempOutput, $document->slug . '.docx')->deleteFileAfterSend(true);
    }

    /**
     * Permanently delete a document and its stored docx file if present.
     */
    public function destroy(Document $document)
    {
        if ($document->docx_path && Storage::exists($document->docx_path)) {
            Storage::delete($document->docx_path);
        }

        $document->delete();

        return response()->json(null, 204);
    }

    /**
     * Disable a document (so it won't appear in staff/resident dropdowns).
     */
    public function disable(Document $document)
    {
        $document->disabled = true;
        $document->save();

        return response()->json($document);
    }

    /**
     * Re-enable a previously disabled document.
     */
    public function enable(Document $document)
    {
        $document->disabled = false;
        $document->save();

        return response()->json($document);
    }

    /**
     * Ensure we always return a unique slug even for duplicate names.
     */
    protected function ensureUniqueSlug(string $base): string
    {
        $slug = $base;
        $suffix = 1;

        while (Document::where('slug', $slug)->exists()) {
            $slug = $base . '-' . $suffix;
            $suffix++;
        }

        return $slug;
    }

    /**
     * Detect supported placeholders inside the template HTML.
     */
    protected function detectPlaceholders(string $html): array
    {
        preg_match_all('/\[(RESIDENT_NAME|PREPARED_BY|ISSUE_DATE|ISSUED_DATE|AGE|ZONE|PURPOSE|SEX|DOB|POB|CIVIL_STATUS|CITIZENSHIP)\]/', $html, $matches);
        return array_values(array_unique($matches[0] ?? []));
    }

    /**
     * Embed local images as data URIs so size/position remain when re-downloaded by staff.
     */
    protected function embedImagesAsDataUri(string $html, string $basePath): string
    {
        if (trim($html) === '') {
            return $html;
        }

        libxml_use_internal_errors(true);
        $dom = new DOMDocument();
        $loaded = $dom->loadHTML($html, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        if (!$loaded) {
            return $html;
        }

        $images = $dom->getElementsByTagName('img');
        /** @var \DOMElement $img */
        foreach ($images as $img) {
            $src = $img->getAttribute('src');
            if (!$src || str_starts_with($src, 'data:') || preg_match('/^https?:\/\//i', $src)) {
                continue;
            }

            // Resolve relative path
            $candidate = $src;
            if (!str_starts_with($candidate, '/')) {
                $candidate = rtrim($basePath, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . $src;
            }

            if (!file_exists($candidate)) {
                continue;
            }

            $mime = mime_content_type($candidate) ?: 'application/octet-stream';
            $data = base64_encode(file_get_contents($candidate));
            if ($data) {
                $img->setAttribute('src', 'data:' . $mime . ';base64,' . $data);
            }
        }

        return $dom->saveHTML();
    }

    /**
     * Convert [PLACEHOLDER] tokens inside the DOCX to ${PLACEHOLDER} so TemplateProcessor can replace them.
     */
    protected function replacePlaceholdersDirectly(string $docxPath, array $map, bool $bold = false): string
    {
        $zip = new ZipArchive();
        if ($zip->open($docxPath) !== true) {
            return $docxPath;
        }

        $documentXml = $zip->getFromName('word/document.xml');
        if ($documentXml === false) {
            $zip->close();
            return $docxPath;
        }

        // Join adjacent w:t runs so placeholders split across runs become contiguous.
        $normalized = preg_replace('/<\/w:t>\s*<w:t[^>]*>/', '', $documentXml);
        if ($normalized === null) {
            $normalized = $documentXml;
        }

        $replaced = $normalized;
        foreach ($map as $token => $value) {
            $escapedValue = htmlspecialchars($value, ENT_QUOTES | ENT_XML1);
            $replacement = $bold
                ? $this->wrapValueWithBoldRun($escapedValue)
                : $escapedValue;

            // $token is like [RESIDENT_NAME]; ensure string replace
            $replaced = str_replace($token, $replacement, $replaced);
        }

        $tempCopy = tempnam(sys_get_temp_dir(), 'docx-template-') . '.docx';
        copy($docxPath, $tempCopy);

        if ($zip->open($tempCopy) === true) {
            $zip->addFromString('word/document.xml', $replaced);
            $zip->close();
            return $tempCopy;
        }

        $zip->close();
        return $docxPath;
    }

    /**
     * Wrap a plain text value into a bold run for direct XML replacement.
     * Produces a new <w:r> so the inserted text renders bold even when the placeholder
     * was inside an existing run.
     */
    protected function wrapValueWithBoldRun(string $value): string
    {
        return '</w:t></w:r><w:r><w:rPr><w:b w:val="1"/></w:rPr><w:t xml:space="preserve">' .
            $value .
            '</w:t></w:r><w:r><w:t>';
    }
}


