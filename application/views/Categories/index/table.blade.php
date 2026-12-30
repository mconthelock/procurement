<section class="lg:col-span-8 bg-base-100 shadow-sm border border-base-300 flex flex-col overflow-hidden">
    {{-- <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">table_rows</span>
            <h2 class="text-base font-bold text-primary uppercase">Category Directory</h2>
            <span id="active-tree-filter-label" class="badge badge-sm badge-outline font-mono hidden"></span>
        </div>
        <div class="flex items-center gap-2">
            <label class="input input-sm input-bordered flex items-center gap-2 bg-base-100 focus-within:border-accent">
                <span class="material-symbols-outlined text-[18px] text-mute">search</span>
                <input type="text" id="category-table-search" class="grow text-sm" placeholder="Search category..." />
            </label>
        </div>
    </div> --}}

    <div class="tableArea relative">
        <table id="categories-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="font-mono w-20">ID</th>
                    <th>Category Name &amp; Hierarchy Path</th>
                    <th class="w-44">Parent Category</th>
                    <th class="w-40">Owners</th>
                    <th class="w-20 text-right font-mono">Children</th>
                    <th class="w-40 text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
