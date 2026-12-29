<section class="bg-base-100 shadow-sm border border-base-300 overflow-hidden">
    <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">tune</span>
            <h2 class="text-base font-bold text-primary uppercase">Dynamic Attributes (CATEGORY_ATTRIBUTES)</h2>
            <span id="attr-count-badge" class="badge badge-sm badge-primary font-mono">0</span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
            <label class="label cursor-pointer gap-2 py-0">
                <input type="checkbox" id="toggle-show-inherited" class="checkbox checkbox-sm checkbox-primary" checked />
                <span class="text-sm text-primary font-medium">Include Inherited Parent Attributes</span>
            </label>
            <button type="button" id="btn-open-create-attribute" class="btn btn-sm btn-primary gap-1.5 category-write-any">
                <span class="material-symbols-outlined text-[18px]">add</span>
                <span>Add Attribute</span>
            </button>
        </div>
    </div>

    <div class="tableArea relative">
        <table id="attributes-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Attribute Name</th>
                    <th class="w-28">Data Type</th>
                    <th class="w-24">Required</th>
                    <th class="w-32">Option Source</th>
                    <th>Options / Function</th>
                    <th class="w-44">Source Category</th>
                    <th class="w-36 text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
