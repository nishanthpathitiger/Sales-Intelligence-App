import React from "react";
import { Filter, RotateCcw, HelpCircle } from "lucide-react";
import { ActiveFilters, FilterState, MergedRetailRecord } from "../types";

interface FiltersSidebarProps {
  filterOptions: FilterState;
  activeFilters: ActiveFilters;
  onChangeFilter: (key: keyof ActiveFilters, value: string) => void;
  onResetFilters: () => void;
  filteredRecordsCount: number;
  totalRecordsCount: number;
}

export default function FiltersSidebar({
  filterOptions,
  activeFilters,
  onChangeFilter,
  onResetFilters,
  filteredRecordsCount,
  totalRecordsCount
}: FiltersSidebarProps) {
  return (
    <div className="bg-white text-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Analytical Filters</h3>
          </div>
          <button
            onClick={onResetFilters}
            id="btn-clear-filters"
            className="text-[10px] font-bold text-slate-400 hover:text-indigo-600 flex items-center gap-1 transition-colors cursor-pointer uppercase tracking-wider"
            title="Reset active filtering parameters"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Week Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Week Horizon
            </label>
            <select
              value={activeFilters.week}
              id="filter-week"
              onChange={(e) => onChangeFilter("week", e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 py-2 px-3 border border-slate-200 rounded-lg text-xs transition-all focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
            >
              <option value="All">All Weeks ({filterOptions.weeks.length})</option>
              {filterOptions.weeks.map((w) => (
                <option key={w} value={w}>
                  {w} Only
                </option>
              ))}
            </select>
          </div>

          {/* Region Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Region
            </label>
            <select
              value={activeFilters.region}
              id="filter-region"
              onChange={(e) => onChangeFilter("region", e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 py-2 px-3 border border-slate-200 rounded-lg text-xs transition-all focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
            >
              <option value="All">All Regions ({filterOptions.regions.length})</option>
              {filterOptions.regions.map((r) => (
                <option key={r} value={r}>
                  {r} Region
                </option>
              ))}
            </select>
          </div>

          {/* Product Category Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Product Division
            </label>
            <select
              value={activeFilters.productCategory}
              id="filter-category"
              onChange={(e) => onChangeFilter("productCategory", e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 py-2 px-3 border border-slate-200 rounded-lg text-xs transition-all focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
            >
              <option value="All">All Categories ({filterOptions.productCategories.length})</option>
              {filterOptions.productCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Store Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Target Store
            </label>
            <select
              value={activeFilters.storeId}
              id="filter-store"
              onChange={(e) => onChangeFilter("storeId", e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 py-2 px-3 border border-slate-200 rounded-lg text-xs transition-all focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
            >
              <option value="All">All Stores ({filterOptions.stores.length})</option>
              {filterOptions.stores.map((s) => (
                <option key={s} value={s}>
                  Store {s}
                </option>
              ))}
            </select>
          </div>

          {/* City Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Operational City
            </label>
            <select
              value={activeFilters.city}
              id="filter-city"
              onChange={(e) => onChangeFilter("city", e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 py-2 px-3 border border-slate-200 rounded-lg text-xs transition-all focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
            >
              <option value="All">All Cities ({filterOptions.cities.length})</option>
              {filterOptions.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Store Format Selector */}
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
              Store Format
            </label>
            <select
              value={activeFilters.storeFormat}
              id="filter-format"
              onChange={(e) => onChangeFilter("storeFormat", e.target.value)}
              className="w-full bg-slate-50 hover:bg-slate-100 text-slate-800 py-2 px-3 border border-slate-200 rounded-lg text-xs transition-all focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
            >
              <option value="All">All Formats ({filterOptions.storeFormats.length})</option>
              {filterOptions.storeFormats.map((f) => (
                <option key={f} value={f}>
                  {f} Format
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-4 border-t border-slate-200 text-[11px] text-slate-400 space-y-1.5">
        <div className="flex justify-between items-center text-slate-500">
          <span>Active Record Target Rate</span>
          <span className="font-mono text-indigo-600 font-bold">
            {totalRecordsCount > 0 ? Math.round((filteredRecordsCount / totalRecordsCount) * 100) : 0}%
          </span>
        </div>
        <div className="flex justify-between text-[10px]">
          <span>Segments Filtered</span>
          <span className="font-semibold text-slate-650">{filteredRecordsCount.toLocaleString()} / {totalRecordsCount.toLocaleString()} rows</span>
        </div>
        <div className="bg-slate-50 p-2.5 rounded-lg text-slate-500 leading-normal flex items-start gap-1.5 mt-2 border border-slate-100">
          <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <span>Calculations run on combined store dimensions dynamically.</span>
        </div>
      </div>
    </div>
  );
}
