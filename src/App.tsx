import React, { useState, useMemo } from "react";
import { StoreMaster, WeeklySales, MergedRetailRecord, FilterState, ActiveFilters, KPIStats } from "./types";
import { SAMPLE_STORES, SAMPLE_SALES } from "./sampleData";
import { FileSpreadsheet, TrendingUp, Calendar, RefreshCw, Database, BarChart3, HelpCircle, CheckCircle } from "lucide-react";
import UploadSection from "./components/UploadSection";
import FiltersSidebar from "./components/FiltersSidebar";
import KPISection from "./components/KPISection";
import ChartsSection from "./components/ChartsSection";

const PROCESSED_SAMPLE_SALES: WeeklySales[] = SAMPLE_SALES.map(s => ({
  ...s,
  netSales: s.grossSales - s.returnsAmount - s.discountAmount
}));

export default function App() {
  // Loaded arrays (default to high-fidelity sample datasets)
  const [stores, setStores] = useState<StoreMaster[]>(SAMPLE_STORES);
  const [sales, setSales] = useState<WeeklySales[]>(PROCESSED_SAMPLE_SALES);
  const [isUsingSample, setIsUsingSample] = useState(true);

  // Top-Level Navigation State: upload | analytics | weekly
  const [currentMainTab, setCurrentMainTab] = useState<"upload" | "analytics" | "weekly">("analytics");

  // Filter States
  const [activeFilters, setActiveFilters] = useState<ActiveFilters>({
    week: "All",
    region: "All",
    storeId: "All",
    city: "All",
    storeFormat: "All",
    productCategory: "All"
  });

  // Load custom handlers
  const handleStoreMasterLoaded = (data: StoreMaster[]) => {
    setStores(data);
    setIsUsingSample(false);
    // Reset filters of other categories that might be stale
    setActiveFilters({
      week: "All",
      region: "All",
      storeId: "All",
      city: "All",
      storeFormat: "All",
      productCategory: "All"
    });
  };

  const handleWeeklySalesLoaded = (data: WeeklySales[]) => {
    setSales(data);
    setIsUsingSample(false);
    setActiveFilters({
      week: "All",
      region: "All",
      storeId: "All",
      city: "All",
      storeFormat: "All",
      productCategory: "All"
    });
  };

  const handleResetToSample = () => {
    setStores(SAMPLE_STORES);
    setSales(PROCESSED_SAMPLE_SALES);
    setIsUsingSample(true);
    setActiveFilters({
      week: "All",
      region: "All",
      storeId: "All",
      city: "All",
      storeFormat: "All",
      productCategory: "All"
    });
  };

  // Merge datasets to map Week Sales to Store Masters
  const mergedRecords: MergedRetailRecord[] = useMemo(() => {
    const storeMap = new Map<string, StoreMaster>();
    if (stores && stores.length > 0) {
      stores.forEach((s) => s?.storeId && storeMap.set(s.storeId, s));
    }

    const filteredSales = sales.filter((sale) => {
      if (!sale) return false;
      const dateVal = sale.weekStartDate;
      if (!dateVal) return false;
      const trimmed = String(dateVal).trim().toLowerCase();
      if (!trimmed || trimmed === "undefined" || trimmed === "null" || trimmed === "n/a" || trimmed === "") {
        return false;
      }
      return true;
    });

    return filteredSales.map((sale) => {
      const store = storeMap.get(sale.storeId);

      return {
        ...sale,
        storeName: store?.storeName || sale.storeName || `Store ${sale.storeId}`,
        region: store?.region || sale.region || "Other",
        city: store?.city || sale.city || "Other",
        storeFormat: store?.storeFormat || sale.storeFormat || "Standard"
      };
    });
  }, [stores, sales]);

  // Derive unique filter options from the composite active dataset
  const filterOptions: FilterState = useMemo(() => {
    const weeksSet = new Set<string>();
    const regionsSet = new Set<string>();
    const storesSet = new Set<string>();
    const citiesSet = new Set<string>();
    const formatsSet = new Set<string>();
    const categoriesSet = new Set<string>();

    mergedRecords.forEach((r) => {
      if (r.weekStartDate) weeksSet.add(r.weekStartDate);
      if (r.region) regionsSet.add(r.region);
      if (r.storeId) storesSet.add(r.storeId);
      if (r.city) citiesSet.add(r.city);
      if (r.storeFormat) formatsSet.add(r.storeFormat);
      if (r.productCategory) categoriesSet.add(r.productCategory);
    });

    return {
      weeks: Array.from(weeksSet).sort((a, b) => a.localeCompare(b)),
      regions: Array.from(regionsSet).sort(),
      stores: Array.from(storesSet).sort(),
      cities: Array.from(citiesSet).sort(),
      storeFormats: Array.from(formatsSet).sort(),
      productCategories: Array.from(categoriesSet).sort()
    };
  }, [mergedRecords]);

  // Apply sequential cascading filters on records
  const filteredRecords = useMemo(() => {
    return mergedRecords.filter((r) => {
      if (activeFilters.week !== "All" && r.weekStartDate !== activeFilters.week) return false;
      if (activeFilters.region !== "All" && r.region !== activeFilters.region) return false;
      if (activeFilters.storeId !== "All" && r.storeId !== activeFilters.storeId) return false;
      if (activeFilters.city !== "All" && r.city !== activeFilters.city) return false;
      if (activeFilters.storeFormat !== "All" && r.storeFormat !== activeFilters.storeFormat) return false;
      if (activeFilters.productCategory !== "All" && r.productCategory !== activeFilters.productCategory) return false;
      return true;
    });
  }, [mergedRecords, activeFilters]);

  // Calculate dynamic Consolidated KPI Stats safely
  const stats: KPIStats = useMemo(() => {
    let salesSum = 0;       // Net sales sum directly
    let grossSum = 0;       // Gross sales sum
    let transactionsSum = 0;
    let returnsSum = 0;
    let discountsSum = 0;
    let footfallSum = 0;
    let unitsSoldSum = 0;
    let ratingSum = 0;
    let ratedCount = 0;

    filteredRecords.forEach((r) => {
      salesSum += r.netSales;
      grossSum += r.grossSales;
      transactionsSum += r.transactions;
      returnsSum += r.returnsAmount;
      discountsSum += r.discountAmount;
      footfallSum += r.footfall;
      unitsSoldSum += r.unitsSold;
      if (r.customerRating > 0) {
        ratingSum += r.customerRating;
        ratedCount++;
      }
    });

    // Plan Target Deduplication Step:
    // To prevent duplicate target aggregation, we sum category-specific targets strictly once per unique Week, Store, and Category.
    const uniqueStoreWeekCategories = new Set<string>();
    let targetSalesSum = 0;

    filteredRecords.forEach((r) => {
      const swcKey = `${r.storeId}-${r.weekStartDate}-${r.productCategory}`;
      if (!uniqueStoreWeekCategories.has(swcKey)) {
        uniqueStoreWeekCategories.add(swcKey);
        targetSalesSum += r.salesTarget;
      }
    });

    const preciseAchievement = targetSalesSum > 0 ? (salesSum / targetSalesSum) * 100 : 0;
    const atvVal = transactionsSum > 0 ? salesSum / transactionsSum : 0;
    const returnRateVal = salesSum > 0 ? (returnsSum / salesSum) * 100 : 0;
    const discountRateVal = salesSum > 0 ? (discountsSum / salesSum) * 100 : 0;
    const avgRating = ratedCount > 0 ? ratingSum / ratedCount : 4.5;

    return {
      netSales: salesSum,
      targetSales: targetSalesSum,
      achievementRate: preciseAchievement,
      atv: atvVal,
      returnSales: returnsSum,
      returnRate: returnRateVal,
      discountAmount: discountsSum,
      discountRate: discountRateVal,
      footfall: footfallSum,
      unitsSold: unitsSoldSum,
      customerRating: avgRating
    };
  }, [filteredRecords]);

  const handleChangeFilter = (key: keyof ActiveFilters, value: string) => {
    setActiveFilters((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleResetFilters = () => {
    setActiveFilters({
      week: "All",
      region: "All",
      storeId: "All",
      city: "All",
      storeFormat: "All",
      productCategory: "All"
    });
  };

  const formattedDateString = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 pb-16 font-sans">
      {/* Premium Dashboard Header Banner */}
      <header className="bg-white border-b border-slate-200 text-slate-800 py-5 px-6 sm:px-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-xl">
              <TrendingUp className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 font-display uppercase tracking-widest">
                SALES INTELLIGENCE
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                Business Intelligence for Executives
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            <Calendar className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-mono font-bold text-slate-600">
              {formattedDateString}
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 space-y-5">
        {/* Top-Level Modern Tabs Workstation */}
        <div className="bg-slate-100 p-1 rounded-xl flex flex-col sm:flex-row gap-1 shadow-inner border border-slate-200">
          <button
            id="tab-schema-upload"
            onClick={() => setCurrentMainTab("upload")}
            className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg font-bold text-xs tracking-wider uppercase transition-all cursor-pointer ${
              currentMainTab === "upload"
                ? "bg-white text-indigo-700 shadow-sm border border-slate-200/50"
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <Database className="w-4 h-4" />
            Schema & Upload
          </button>
          
          <button
            id="tab-analytics-dashboard"
            onClick={() => setCurrentMainTab("analytics")}
            className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg font-bold text-xs tracking-wider uppercase transition-all cursor-pointer ${
              currentMainTab === "analytics"
                ? "bg-white text-indigo-700 shadow-sm border border-slate-200/50"
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Analytics Dashboard
          </button>

          <button
            id="tab-weekly-trend"
            onClick={() => setCurrentMainTab("weekly")}
            className={`flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg font-bold text-xs tracking-wider uppercase transition-all cursor-pointer ${
              currentMainTab === "weekly"
                ? "bg-white text-indigo-700 shadow-sm border border-slate-200/50"
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Weekly Trend Intelligence
          </button>
        </div>

        {/* Tab Context Switcher */}
        {currentMainTab === "upload" && (
          <div className="space-y-6">
            <UploadSection
              onStoreMasterLoaded={handleStoreMasterLoaded}
              onWeeklySalesLoaded={handleWeeklySalesLoaded}
              storesCount={stores.length}
              salesCount={sales.length}
              onResetToSample={handleResetToSample}
              isUsingSample={isUsingSample}
            />

            {/* Premium Schema Reference Guide */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="w-4 h-4 text-indigo-600" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-800">Standard Ledger Schema Guide</h2>
                    <p className="text-[11px] text-slate-400 font-medium">Automatic row diagnostics and Indian Rupee valuation columns</p>
                  </div>
                </div>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full font-bold font-mono tracking-wider uppercase">
                  Active Validator
                </span>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <p className="text-xs text-slate-500 leading-relaxed">
                  The uploader checks your spreadsheets against standard key structures. 
                  Any rows containing <strong className="text-slate-700 font-semibold">null or empty cells</strong> will be dropped automatically to ensure high data integrity. 
                  Below are key columns mapped and processed:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-800 font-mono">week_start_date</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Date field indicating the start of the week (Format: <strong className="text-slate-700">DD-MM-YYYY</strong>). 
                      The system automatically interprets it and aligns the record to the nearest <strong className="text-indigo-600">Monday</strong>. 
                      Rows with literal text like "String" are discarded.
                    </p>
                  </div>

                  <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-800 font-mono">store_id & store_name</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Unique ID and name key mapping. Used to merge transaction sales statistics back into specified store locations, regions, and formats.
                    </p>
                  </div>

                  <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-800 font-mono">gross_sales & returns_amount</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Financial values represented in <strong className="text-slate-750">Indian Rupees (₹)</strong>. 
                      Net Sales is automatically calculated as: <code className="bg-slate-50 px-1 py-0.5 rounded font-mono text-indigo-600 font-semibold">Gross Sales - Returns Amount</code>.
                    </p>
                  </div>

                  <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-800 font-mono">sales_target</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Target planning metrics (₹ Rupees). Aggregated cleanly on a week-and-store basis to compute precise, un-duplicated Plan Achievement Rates.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Premium Formula Guide */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Database className="w-4 h-4 text-indigo-600" />
                  <div>
                    <h2 className="text-sm font-bold text-slate-800">Executive Formula & Calculation Guide</h2>
                    <p className="text-[11px] text-slate-400 font-medium">Mathematical definitions of Business Intelligence ledger equations</p>
                  </div>
                </div>
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold font-mono tracking-wider uppercase">
                  BI Specifications
                </span>
              </div>

              <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase font-mono block">1. Net Sales</span>
                  <p className="text-xs font-semibold text-slate-800">Calculation Formula:</p>
                  <code className="block bg-slate-50 p-2.5 rounded text-[11px] font-mono text-indigo-700 leading-relaxed">
                    Net Sales = Gross Sales - Returns Amount - Discount Amount
                  </code>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Computed dynamically for each record in the ledger as Gross Sales minus Returns minus Discounts, then aggregated across applied filters.
                  </p>
                </div>

                <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase font-mono block">2. Plan Achievement Rate</span>
                  <p className="text-xs font-semibold text-slate-800">Calculation Formula:</p>
                  <code className="block bg-slate-50 p-2.5 rounded text-[11px] font-mono text-indigo-700 leading-relaxed">
                    Plan Achievement % = (Total Net Sales / Total Category-level Sales Target) * 100
                  </code>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Prevents target double-counting. The target values are summed once per unique Week-Store-Category combination to perfectly align with the Excel budget splits.
                  </p>
                </div>

                <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase font-mono block">3. Average Transaction Value (ATV)</span>
                  <p className="text-xs font-semibold text-slate-800">Calculation Formula:</p>
                  <code className="block bg-slate-50 p-2.5 rounded text-[11px] font-mono text-indigo-700 leading-relaxed">
                    ATV = Total Net Sales / Total Transactions
                  </code>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Measures average premium basket size per transaction invoice. Handled safely to yield zero if transactions are unrecorded or baseline empty.
                  </p>
                </div>

                <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase font-mono block">4. Return & Discount Rates</span>
                  <p className="text-xs font-semibold text-slate-800">Calculation Formulas:</p>
                  <code className="block bg-slate-50 p-2.5 rounded text-[11px] font-mono text-indigo-700 leading-relaxed">
                    Return Rate % = (Returns Amount / Net Sales) * 100<br />
                    Discount Rate % = (Discount Amount / Net Sales) * 100
                  </code>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Assesses proportional volume margin leakage (due to commercial returns or marks downs) over accomplished net revenues.
                  </p>
                </div>

                <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase font-mono block">5. Secondary Axis Chart Matrix (Weekly Net Sales vs Claims)</span>
                  <p className="text-xs font-semibold text-slate-800">Plotting System:</p>
                  <code className="block bg-slate-50 p-2.5 rounded text-[11px] font-mono text-indigo-700 leading-relaxed">
                    Y-Axis Left (Primary): Net Sales Output (Scale: Lakhs/Millions)<br />
                    Y-Axis Right (Secondary): Returned Claim Value (Scale: Exact Leakage)
                  </code>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Separates the volume of net sales lines from the much smaller volume of returns to prevent scaling distortion, allowing direct overlay tracking of claim pattern changes.
                  </p>
                </div>

                <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase font-mono block">6. Ingestion Reconciliation Formula</span>
                  <p className="text-xs font-semibold text-slate-800">Reconciliation Logic:</p>
                  <code className="block bg-slate-50 p-2.5 rounded text-[11px] font-mono text-indigo-700 leading-relaxed">
                    If "net_sales" column exists in Sheet: Net Sales = cell_value (blank cells = 0)<br />
                    Else: Fallback Net Sales = Gross Sales - Returns - Discounts
                  </code>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Guarantees perfect alignment with Excel files. Even if a sheet has incomplete or uncalculated rows, the app matches your exact spreadsheet sum by preserving the blank cells as 0 instead of overriding them.
                  </p>
                </div>

                <div className="border border-slate-100 rounded-lg p-4 space-y-2">
                  <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase font-mono block">7. SKU Out-of-Stock (OOS) Risk/Vacancy Rate</span>
                  <p className="text-xs font-semibold text-slate-800">Calculation Formula:</p>
                  <code className="block bg-slate-100 p-2.5 rounded text-[11px] font-mono text-amber-700 font-semibold leading-relaxed">
                    Stockout Risk Rate % = [Stockouts / (Inventory on Hand + Stockouts)] * 100
                  </code>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Measures stock vacancy levels. The formula determines what percentage of your total expected shelf inventory slots are currently vacant (represented by active empty slots or stockouts). For example, a rate of <strong className="text-amber-600 font-semibold">1.6%</strong> means that out of every 1,000 expected product stocking positions, 16 are out of stock.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentMainTab === "analytics" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Filters Column */}
            <div className="lg:col-span-3">
              <FiltersSidebar
                filterOptions={filterOptions}
                activeFilters={activeFilters}
                onChangeFilter={handleChangeFilter}
                onResetFilters={handleResetFilters}
                filteredRecordsCount={filteredRecords.length}
                totalRecordsCount={mergedRecords.length}
              />
            </div>

            {/* Results Analytics Group */}
            <div className="lg:col-span-9 space-y-5">
              {/* KPI widgets */}
              <KPISection stats={stats} />

              {/* Dynamic Analytical Core with Tabbed Chart Contexts & Right-Side Summaries */}
              <ChartsSection
                filteredRecords={filteredRecords}
                stats={stats}
                activeFilters={activeFilters}
                visibleTabs={["regional", "division", "stores"]}
                defaultTab="regional"
              />
            </div>
          </div>
        )}

        {currentMainTab === "weekly" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Filters Column */}
            <div className="lg:col-span-3">
              <FiltersSidebar
                filterOptions={filterOptions}
                activeFilters={activeFilters}
                onChangeFilter={handleChangeFilter}
                onResetFilters={handleResetFilters}
                filteredRecordsCount={filteredRecords.length}
                totalRecordsCount={mergedRecords.length}
              />
            </div>

            {/* Results Analytics Group */}
            <div className="lg:col-span-9 space-y-5">
              {/* KPI widgets */}
              <KPISection stats={stats} />

              {/* Dynamic Analytical Core with Tabbed Chart Contexts & Right-Side Summaries */}
              <ChartsSection
                filteredRecords={filteredRecords}
                stats={stats}
                activeFilters={activeFilters}
                visibleTabs={["weekly"]}
                defaultTab="weekly"
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
