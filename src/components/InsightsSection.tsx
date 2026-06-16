import React, { useState } from "react";
import { Sparkles, FileDown, Table, RefreshCw, AlertCircle, ArrowUpRight, ArrowDownRight, BadgePercent } from "lucide-react";
import { KPIStats, MergedRetailRecord, ActiveFilters } from "../types";
import ReactMarkdown from "react-markdown";

interface InsightsSectionProps {
  stats: KPIStats;
  filteredRecords: MergedRetailRecord[];
  activeFilters: ActiveFilters;
}

export default function InsightsSection({ stats, filteredRecords, activeFilters }: InsightsSectionProps) {
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  // Dynamic calculations for rule-based summaries
  const ruleInsights = React.useMemo(() => {
    // 1. Regional
    const regionSales: Record<string, { region: string; sales: number; target: number }> = {};
    const storeWeekMap = new Set<string>();

    filteredRecords.forEach((r) => {
      const reg = r.region;
      if (!regionSales[reg]) {
        regionSales[reg] = { region: reg, sales: 0, target: 0 };
      }
      regionSales[reg].sales += r.netSales;

      const swcKey = `${r.storeId}-${r.weekStartDate}-${r.productCategory || ""}`;
      if (!storeWeekMap.has(swcKey)) {
        storeWeekMap.add(swcKey);
        regionSales[reg].target += r.salesTarget;
      }
    });

    const regionsSorted = Object.values(regionSales)
      .map(r => ({
        ...r,
        achievement: r.target > 0 ? (r.sales / r.target) * 100 : 0
      }))
      .sort((a, b) => b.sales - a.sales);

    const bestRegion = regionsSorted.length > 0 ? regionsSorted[0] : null;
    const worstRegion = regionsSorted.length > 1 ? regionsSorted[regionsSorted.length - 1] : null;

    // 2. Underperforming Stores (Achievement Rate < 100)
    const storeMap: Record<string, { storeId: string; storeName: string; city: string; sales: number; target: number }> = {};
    const swStoreSet = new Set<string>();

    filteredRecords.forEach((r) => {
      if (!storeMap[r.storeId]) {
        storeMap[r.storeId] = { storeId: r.storeId, storeName: r.storeName, city: r.city, sales: 0, target: 0 };
      }
      storeMap[r.storeId].sales += r.netSales;

      const swcKey = `${r.storeId}-${r.weekStartDate}-${r.productCategory || ""}`;
      if (!swStoreSet.has(swcKey)) {
        swStoreSet.add(swcKey);
        storeMap[r.storeId].target += r.salesTarget;
      }
    });

    const failingStores = Object.values(storeMap)
      .map(s => ({
        ...s,
        achievement: s.target > 0 ? (s.sales / s.target) * 100 : 0,
        gap: s.target - s.sales
      }))
      .filter(s => s.achievement < 100 && s.gap > 0)
      .sort((a, b) => b.gap - a.gap); // Highlight biggest deficiency first

    // 3. High Return Categories (sorted by return rate)
    const catMap: Record<string, { category: string; sales: number; returns: number }> = {};
    filteredRecords.forEach((r) => {
      const cat = r.productCategory;
      if (!catMap[cat]) {
        catMap[cat] = { category: cat, sales: 0, returns: 0 };
      }
      catMap[cat].sales += r.netSales;
      catMap[cat].returns += r.returnsAmount;
    });

    const highReturnCats = Object.values(catMap)
      .map(c => ({
        category: c.category,
        sales: c.sales,
        returns: c.returns,
        returnRate: c.sales > 0 ? (c.returns / c.sales) * 100 : 0
      }))
      .filter(c => c.returnRate > 1) // strictly more than 1%
      .sort((a, b) => b.returnRate - a.returnRate);

    return {
      bestRegion,
      worstRegion,
      failingStores,
      highReturnCats,
      allRegions: regionsSorted
    };
  }, [filteredRecords]);

  // Loading indicator loop
  const loadingSteps = [
    "Compiling active retail ledger filters...",
    "Correlating regional target frameworks...",
    "Formatting transaction analytics context...",
    "Invoking server-side Gemini intelligence models...",
    "Reviewing pricing markdown leakages...",
    "Synthesizing C-suite strategic highlights..."
  ];

  // Request Generative Analyst
  const generateAdvisory = async () => {
    setLoading(true);
    setError(null);
    setLoadingStep(0);

    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % loadingSteps.length);
    }, 1200);

    try {
      const response = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kpis: stats,
          regionalPerformance: ruleInsights.allRegions,
          categoryPerformance: ruleInsights.highReturnCats,
          underperformingStores: ruleInsights.failingStores.slice(0, 8),
          highReturnRefundCategories: ruleInsights.highReturnCats.slice(0, 4),
          filters: activeFilters
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned status code ${response.status}`);
      }

      const raw = await response.json();
      setAiReport(raw.insights);
    } catch (err: any) {
      console.error(err);
      setError("Unable to generate analysis. Confirm that your dev server is active and the network is clear.");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  };

  // Download insights MD file
  const downloadInsightsFile = () => {
    const reportText = aiReport || `
# Retail Sales Intelligence Report
Generated: ${new Date().toLocaleDateString()}

## Overall Store Performance
- Total Net Sales: ₹${Math.round(stats.netSales).toLocaleString("en-IN")}
- Plan Achievement: ${stats.achievementRate.toFixed(1)}%
- ATV Metrics: ₹${stats.atv.toFixed(2)}
- Average Return Performance: ${stats.returnRate.toFixed(2)}%
- System Discount Burden: ${stats.discountRate.toFixed(1)}%

## Core Regional Performance
${ruleInsights.allRegions.map(r => `* ${r.region} Region: Sales of ₹${Math.round(r.sales).toLocaleString("en-IN")} (${r.achievement.toFixed(1)}% of Target Plan)`).join("\n")}

## Critical Store Level Warnings
${ruleInsights.failingStores.map(s => `* Store S${s.storeId} in ${s.city} (${s.achievement.toFixed(1)}% target achieved) - Deficit: ₹${Math.round(s.gap).toLocaleString("en-IN")}`).join("\n")}
    `;

    const blob = new Blob([reportText], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `retail_sales_executive_briefing.md`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export filtered ledger as CSV spreadsheet
  const exportActiveLEDGER = () => {
    const headers = [
      "week_start_date", "region", "store_id", "store_name", "city",
      "store_format", "product_category", "footfall", "transactions", "units_sold",
      "gross_sales", "discount_amount", "net_sales", "sales_target", "inventory_on_hand",
      "stockouts", "returns_amount", "customer_rating", "marketing_spend"
    ];

    const rows = filteredRecords.map(r => [
      r.weekStartDate, r.region, r.storeId, r.storeName, r.city,
      r.storeFormat, r.productCategory, r.footfall, r.transactions, r.unitsSold,
      r.grossSales, r.discountAmount, r.netSales, r.salesTarget, r.inventoryOnHand,
      r.stockouts, r.returnsAmount, r.customerRating, r.marketingSpend
    ]);

    // Safety mapping to prevent comma errors in CSV values
    const safeRows = rows.map(row => 
      row.map(val => {
        if (typeof val === "string") {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      }).join(",")
    );

    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(","), ...safeRows].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `filtered_retail_intelligence_ledger.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Left: Computed Business Rule Insights */}
        <div className="md:col-span-5 bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-slate-800" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Regional & Store Outliers</h3>
              </div>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">Calculated</span>
            </div>

            <div className="space-y-5">
              {/* Region performance */}
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">Regional Extremes</span>
                <div className="space-y-2">
                  {ruleInsights.bestRegion && (
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100/60">
                      <div className="flex items-center gap-2">
                        <div className="p-1 bg-emerald-50 text-emerald-600 rounded-lg">
                          <ArrowUpRight className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-slate-700">{ruleInsights.bestRegion.region} Region</span>
                          <span className="text-[10px] text-slate-400 block leading-tight">Leading sales sector</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-900 block">₹{Math.round(ruleInsights.bestRegion.sales).toLocaleString("en-IN")}</span>
                        <span className="text-[10px] font-medium text-emerald-600">{ruleInsights.bestRegion.achievement.toFixed(1)}% of Plan</span>
                      </div>
                    </div>
                  )}

                  {ruleInsights.worstRegion && (
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100/60">
                      <div className="flex items-center gap-2">
                        <div className="p-1 bg-amber-50 text-amber-600 rounded-lg">
                          <ArrowDownRight className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-slate-700">{ruleInsights.worstRegion.region} Region</span>
                          <span className="text-[10px] text-slate-400 block leading-tight">Lagging sector</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-slate-900 block">₹{Math.round(ruleInsights.worstRegion.sales).toLocaleString("en-IN")}</span>
                        <span className="text-[10px] font-medium text-amber-600">{ruleInsights.worstRegion.achievement.toFixed(1)}% of Plan</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Stores Missing Target */}
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">Stores Missing Targets</span>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {ruleInsights.failingStores.length > 0 ? (
                    ruleInsights.failingStores.slice(0, 4).map((s) => (
                      <div key={s.storeId} className="flex justify-between items-center text-xs p-2 bg-rose-50/30 text-slate-700 rounded-lg border border-rose-100/40">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800">{s.storeName} ({s.city})</span>
                          <span className="text-[10px] text-slate-400">Achieved Plan: {s.achievement.toFixed(1)}%</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-rose-600 block">-₹{Math.round(s.gap).toLocaleString("en-IN")}</span>
                          <span className="text-[9px] text-slate-400 uppercase tracking-wider">Deficiency Gap</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 text-center text-emerald-600 bg-emerald-50 rounded-lg text-xs font-medium">
                      ✓ All stores are meeting target objectives!
                    </div>
                  )}
                </div>
              </div>

              {/* High Return Divisions */}
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">High Return Divisions</span>
                <div className="space-y-1.5">
                  {ruleInsights.highReturnCats.slice(0, 3).map((c) => (
                    <div key={c.category} className="flex justify-between items-center text-xs p-2 bg-slate-50 rounded-lg">
                      <span className="font-semibold text-slate-700">{c.category}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400">₹{Math.round(c.returns).toLocaleString("en-IN")} returned</span>
                        <span className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                          c.returnRate > 10 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                        }`}>
                          {c.returnRate.toFixed(1)}% rate
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-2">
            <button
              onClick={exportActiveLEDGER}
              id="btn-export-ledger"
              className="flex-1 py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer border border-slate-200"
            >
              <Table className="w-4 h-4" />
              Export Sheet (CSV)
            </button>
            <button
              onClick={downloadInsightsFile}
              id="btn-download- dossier"
              className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200 transition-colors cursor-pointer"
              title="Download local report"
            >
              <FileDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Server-side Gemini Analytical Report */}
        <div className="md:col-span-7 bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">AI Sales IntelligenceBrief</h3>
              </div>
              <span className="text-[10px] font-bold tracking-wider uppercase text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded">
                Gemini Active
              </span>
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                <RefreshCw className="w-10 h-10 text-indigo-500 animate-spin" />
                <div className="space-y-1.5 animate-pulse max-w-[320px]">
                  <p className="text-sm font-semibold text-slate-800">Compiling Intelligence Dossier</p>
                  <p className="text-xs text-indigo-600/85 font-mono">{loadingSteps[loadingStep]}</p>
                </div>
              </div>
            ) : error ? (
              <div className="py-12 text-center text-rose-600 px-4">
                <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
                <p className="text-xs font-semibold">{error}</p>
                <button
                  onClick={generateAdvisory}
                  id="btn-retry-ai"
                  className="mt-4 text-xs font-medium bg-slate-150 py-1.5 px-4 text-slate-700 hover:bg-slate-200 border border-slate-250 rounded-lg transition-colors cursor-pointer"
                >
                  Retry API Influx
                </button>
              </div>
            ) : aiReport ? (
              <div className="max-h-[340px] overflow-y-auto pr-2">
                <div className="markdown-body p-5 bg-indigo-50/35 border border-indigo-100/75 rounded-xl text-slate-800 break-words font-sans prose prose-indigo max-w-none text-xs leading-relaxed">
                  <ReactMarkdown>{aiReport}</ReactMarkdown>
                </div>
              </div>
            ) : (
              <div className="py-14 text-center text-slate-400 space-y-4">
                <Sparkles className="w-12 h-12 text-slate-300 mx-auto animate-bounce" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-800">No Advisory Formulated</p>
                  <p className="text-[11px] max-w-[320px] mx-auto text-slate-400">
                    Run the server-side machine intelligence compiler to synthesize executive recommendations based on your active filters.
                  </p>
                </div>
                <button
                  onClick={generateAdvisory}
                  id="btn-trigger-ai"
                  className="py-2.5 px-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md flex items-center justify-center gap-2 mx-auto transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Request AI Executive Advisory
                </button>
              </div>
            )}
          </div>

          {aiReport && (
            <div className="mt-4 pt-3 border-t border-slate-50 flex justify-between items-center text-xs text-slate-400">
              <span>Report verified under principal model context</span>
              <div className="flex gap-2">
                <button
                  onClick={generateAdvisory}
                  id="btn-recomp-ai"
                  className="text-slate-500 hover:text-indigo-600 font-medium flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Re-Compile
                </button>
                <span className="text-slate-200">|</span>
                <button
                  onClick={downloadInsightsFile}
                  id="btn-save-ai"
                  className="text-slate-500 hover:text-indigo-600 font-medium cursor-pointer"
                >
                  Download Dossier (.md)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
