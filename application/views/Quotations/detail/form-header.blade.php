<section class="bg-base-100 shadow-sm border border-base-300">
    <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">description</span>
            <h2 class="text-base font-bold text-primary uppercase">Quotation Header</h2>
        </div>
        <span id="qt-lock-indicator" class="badge badge-sm badge-outline font-mono hidden">
            READ-ONLY (LOCKED)
        </span>
    </div>

    <form id="form-quotation-header" class="p-space-lg grid grid-cols-1 md:grid-cols-12 gap-space-md" novalidate>
        <fieldset class="fieldset md:col-span-4">
            <label for="qt-no" class="label text-sm font-semibold text-primary">
                Quotation No <span class="text-error">*</span>
            </label>
            <input
                type="text"
                id="qt-no"
                name="QUOTATION_NO"
                class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm"
                placeholder="e.g. QT-2026-0001"
                maxlength="100"
                required
            />
        </fieldset>

        <fieldset class="fieldset md:col-span-4">
            <label for="qt-vendor-code" class="label text-sm font-semibold text-primary">
                Vendor Code <span class="text-error">*</span>
            </label>
            <select id="qt-vendor-code" name="VENDOR_CODE" class="select select-sm select-bordered w-full req text-sm" required>
                <option value="">-- Select or Type Vendor Code --</option>
            </select>
        </fieldset>

        <fieldset class="fieldset md:col-span-4">
            <label for="qt-vendor-name" class="label text-sm font-semibold text-primary">
                Vendor Name
            </label>
            <input
                type="text"
                id="qt-vendor-name"
                name="VENDOR_NAME"
                class="input input-sm input-bordered w-full bg-base-100 text-sm"
                placeholder="Vendor company name..."
                maxlength="255"
            />
        </fieldset>

        <fieldset class="fieldset md:col-span-4">
            <label for="qt-date" class="label text-sm font-semibold text-primary">
                Quotation Date <span class="text-error">*</span>
            </label>
            <input
                type="text"
                id="qt-date"
                name="QUOTATION_DATE"
                class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm"
                placeholder="YYYY-MM-DD"
                required
            />
        </fieldset>

        <fieldset class="fieldset md:col-span-4">
            <label for="qt-valid-from" class="label text-sm font-semibold text-primary">
                Valid From <span class="text-error">*</span>
            </label>
            <input
                type="text"
                id="qt-valid-from"
                name="VALID_FROM"
                class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm"
                placeholder="YYYY-MM-DD"
                required
            />
        </fieldset>

        <fieldset class="fieldset md:col-span-4">
            <label for="qt-valid-to" class="label text-sm font-semibold text-primary">
                Valid To <span class="text-error">*</span>
            </label>
            <input
                type="text"
                id="qt-valid-to"
                name="VALID_TO"
                class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm"
                placeholder="YYYY-MM-DD"
                required
            />
        </fieldset>

        <fieldset id="qt-ocr-dropzone-section" class="fieldset md:col-span-12">
            <label class="label text-sm font-semibold text-primary">
                Upload &amp; Scan Quotation (OpenThai OCR + AI Product Mapping)
            </label>
            <div id="qt-ocr-dropzone-container" class="w-full bg-base-100"></div>
            <p class="text-xs text-mute mt-1">
                Tip: เลือก <strong>Vendor Code</strong> ก่อนลากหรือเลือกไฟล์ เพื่อให้ AI จับคู่สินค้าของ Vendor นั้นได้แม่นยำขึ้น — ไฟล์จะถูกบันทึกเก็บไว้อ้างอิงทันทีโดยไม่ต้องอัปโหลดซ้ำ (รองรับ PDF, JPG, PNG, WEBP สูงสุด 15 MB)
            </p>
        </fieldset>

        <fieldset class="fieldset md:col-span-8">
            <label for="qt-document-url" class="label text-sm font-semibold text-primary">
                Reference Quotation Document (PDF / Image URL)
            </label>
            <div class="flex flex-wrap items-center gap-2">
                <input
                    type="url"
                    id="qt-document-url"
                    name="DOCUMENT_URL"
                    class="input input-sm input-bordered grow font-mono bg-base-100 text-sm"
                    placeholder="Auto-filled after OCR upload, or paste document URL..."
                    maxlength="500"
                />
                <button type="button" id="btn-preview-qt-pdf" class="btn btn-sm btn-outline border-primary gap-1.5" disabled>
                    <span class="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                    <span>Preview</span>
                </button>
            </div>
        </fieldset>

        <fieldset class="fieldset md:col-span-4">
            <label class="label text-sm font-semibold text-primary">
                Approval Metadata
            </label>
            <div id="qt-approval-meta" class="input input-sm input-bordered w-full bg-base-200 font-mono text-sm flex items-center text-mute">
                Not yet approved
            </div>
        </fieldset>

        <div id="qt-ocr-summary-banner" class="md:col-span-12 hidden bg-base-200 border border-base-300 border-l-4 border-l-primary p-space-md">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2 text-sm">
                    <span class="material-symbols-outlined text-[20px] text-primary">auto_awesome</span>
                    <strong class="text-primary">OCR &amp; AI Mapping Summary</strong>
                    <span id="qt-ocr-meta-text" class="text-xs font-mono text-mute"></span>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <span id="qt-ocr-stat-matched" class="badge badge-sm badge-success font-mono">Matched: 0</span>
                    <span id="qt-ocr-stat-review" class="badge badge-sm badge-warning font-mono">Review: 0</span>
                    <span id="qt-ocr-stat-new" class="badge badge-sm badge-error font-mono">New/Unmatched: 0</span>
                    <button type="button" id="btn-rematch-qt-items" class="btn btn-sm btn-outline border-primary gap-1">
                        <span class="material-symbols-outlined text-[16px]">sync</span>
                        <span>Re-match Vendor Products</span>
                    </button>
                </div>
            </div>
        </div>

        <fieldset class="fieldset md:col-span-12">
            <label for="qt-remarks" class="label text-sm font-semibold text-primary">
                Remarks / Terms
            </label>
            <textarea
                id="qt-remarks"
                name="REMARKS"
                rows="2"
                class="textarea textarea-sm textarea-bordered w-full bg-base-100 text-sm"
                placeholder="Payment terms, delivery conditions, or rejection notes..."
            ></textarea>
        </fieldset>
    </form>
</section>
