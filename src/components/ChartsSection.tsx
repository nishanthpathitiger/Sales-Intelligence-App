import React, { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { MergedRetailRecord, KPIStats, ActiveFilters } from "../types";
import {
  TrendingUp,
  MapPin,
  Layers,
  Award,
  Sparkles,
  RefreshCw,
  FileDown,
  Table,
  Calendar,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  BadgePercent,
  TrendingDown,
  Activity,
  CheckCircle2,
  PackageCheck
} from "lucide-react";

interface ChartsSectionProps {
  filteredRecords: MergedRetailRecord[];
  stats: KPIStats;
  activeFilters: ActiveFilters;
  visibleTabs?: Array<"weekly" | "regional" | "division" | "stores">;
  defaultTab?: "weekly" | "regional" | "division" | "stores";
}

const REGION_COLORS = {
  "East": "#4f46e5",    // Indigo
  "West": "#10b981",    // Emerald
  "South": "#f59e0b",   // Amber
  "North": "#3b82f6",   // Blue
  "Central": "#ec4899", // Pink
  "Other": "#64748b"    // Gray
};

const CATEGORY_COLORS = ["#0f172a", "#0284c7", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

export default function ChartsSection({
  filteredRecords,
  stats,
  activeFilters,
  visibleTabs = ["weekly", "regional", "division", "stores"],
  defaultTab
}: ChartsSectionProps) {
  // Tab State: weekly | regional | division | stores
  const [activeTab, setActiveTab] = useState<"weekly" | "regional" | "division" | "stores">(defaultTab || visibleTabs[0] || "weekly");

  React.useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    } else if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0] || "weekly");
    }
  }, [defaultTab, visibleTabs]);
  
  // Tab-specific division display settings
  const [divisionChartType, setDivisionChartType] = useState<"sales" | "stockout">("sales");

  // Gemini AI text memories
  const [aiReports, setAiReports] = useState<Record<string, string>>({});
  const [loadingTab, setLoadingTab] = useState<Record<string, boolean>>({});
  const [errorTab, setErrorTab] = useState<Record<string, string>>({});
  const [loadingStep, setLoadingStep] = useState<Record<string, string>>({});

  // ---------------------------------------------------------
  // 1. DATA PREPARATIONS (MAPPED EXACTLY FROM RETAIL METRICS)
  // ---------------------------------------------------------

  // Weekly Net Sales Trend Data
  const weeklyData = useMemo(() => {
    const map: Record<string, { week: string; sales: number; transactions: number; return: number }> = {};
    filteredRecords.forEach((r) => {
      const wk = r.weekStartDate || "N/A";
      if (!map[wk]) {
        map[wk] = { week: wk, sales: 0, transactions: 0, return: 0 };
      }
      map[wk].sales += r.netSales;
      map[wk].transactions += r.transactions;
      map[wk].return += r.returnsAmount;
    });
    return Object.values(map).sort((a, b) => a.week.localeCompare(b.week));
  }, [filteredRecords]);

  // Sales by Region Data
  const regionalData = useMemo(() => {
    const uniqueStoresWeeks = new Set<string>();
    const calculatedMap: Record<string, { region: string; sales: number; targets: number }> = {};

    filteredRecords.forEach((r) => {
      const reg = r.region || "Other";
      if (!calculatedMap[reg]) {
        calculatedMap[reg] = { region: reg, sales: 0, targets: 0 };
      }
      calculatedMap[reg].sales += r.netSales;

      const storeWeekCatKey = `${r.storeId}-${r.weekStartDate}-${r.productCategory || ""}`;
      if (!uniqueStoresWeeks.has(storeWeekCatKey)) {
        uniqueStoresWeeks.add(storeWeekCatKey);
        calculatedMap[reg].targets += r.salesTarget;
      }
    });

    return Object.values(calculatedMap).sort((a, b) => b.sales - a.sales);
  }, [filteredRecords]);

  // Category Performance Data
  const categoryData = useMemo(() => {
    const map: Record<string, { category: string; sales: number; returns: number; discounts: number }> = {};
    filteredRecords.forEach((r) => {
      const cat = r.productCategory || "General";
      if (!map[cat]) {
        map[cat] = { category: cat, sales: 0, returns: 0, discounts: 0 };
      }
      map[cat].sales += r.netSales;
      map[cat].returns += r.returnsAmount;
      map[cat].discounts += r.discountAmount;
    });
    return Object.values(map).sort((a, b) => b.sales - a.sales);
  }, [filteredRecords]);

  // Store Leaderboard
  const storeLeaderboard = useMemo(() => {
    const storeSales: Record<string, { storeId: string; storeName: string; city: string; sales: number; targets: number; format: string }> = {};
    const uniqueStoreWeeks = new Set<string>();

    filteredRecords.forEach((r) => {
      if (!storeSales[r.storeId]) {
        storeSales[r.storeId] = {
          storeId: r.storeId,
          storeName: r.storeName || r.storeId,
          city: r.city || "Corporate",
          format: r.storeFormat || "Standard",
          sales: 0,
          targets: 0
        };
      }
      storeSales[r.storeId].sales += r.netSales;

      const swcKey = `${r.storeId}-${r.weekStartDate}-${r.productCategory || ""}`;
      if (!uniqueStoreWeeks.has(swcKey)) {
        uniqueStoreWeeks.add(swcKey);
        storeSales[r.storeId].targets += r.salesTarget;
      }
    });

    return Object.values(storeSales)
      .map(s => ({
        ...s,
        achievementRate: s.targets > 0 ? (s.sales / s.targets) * 100 : 0
      }))
      .sort((a, b) => b.sales - a.sales);
  }, [filteredRecords]);

  // Stockout Risk data
  const stockoutRiskData = useMemo(() => {
    const map: Record<string, { segment: string; stockoutCount: number; inventoryCount: number }> = {};
    filteredRecords.forEach((r) => {
      const seg = r.productCategory || "Other";
      if (!map[seg]) {
        map[seg] = { segment: seg, stockoutCount: 0, inventoryCount: 0 };
      }
      map[seg].stockoutCount += r.stockouts;
      map[seg].inventoryCount += r.inventoryOnHand;
    });

    return Object.values(map)
      .map(item => {
        const totalStock = item.inventoryCount + item.stockoutCount;
        return {
          segment: item.segment,
          stockoutRate: totalStock > 0 ? parseFloat(((item.stockoutCount / totalStock) * 100).toFixed(1)) : 0,
          stockoutCount: item.stockoutCount,
          totalSkus: totalStock
        };
      })
      .sort((a, b) => b.stockoutRate - a.stockoutRate);
  }, [filteredRecords]);


  // ---------------------------------------------------------
  // 2. CLIENT-SIDE TARGETED DYNAMIC RULE BUSINESS INTELLIGENCE
  // ---------------------------------------------------------

  // A. Weekly computed rule intelligence
  const weeklySummaryStats = useMemo(() => {
    if (weeklyData.length === 0) return null;
    const maxWeek = weeklyData.reduce((prev, curr) => (prev.sales > curr.sales) ? prev : curr, weeklyData[0]);
    const minWeek = weeklyData.reduce((prev, curr) => (prev.sales < curr.sales) ? prev : curr, weeklyData[0]);
    const avgSales = stats.netSales / weeklyData.length;
    
    // Growth Trend directional analysis
    let trendDirection: "rising" | "dropping" | "stable" = "stable";
    if (weeklyData.length > 1) {
      const first = weeklyData[0].sales;
      const last = weeklyData[weeklyData.length - 1].sales;
      const diffPct = ((last - first) / (first || 1)) * 100;
      if (diffPct > 5) trendDirection = "rising";
      else if (diffPct < -5) trendDirection = "dropping";
    }

    return { maxWeek, minWeek, avgSales, trendDirection };
  }, [weeklyData, stats]);

  // B. Regional computed rule intelligence
  const regionalSummaryStats = useMemo(() => {
    if (regionalData.length === 0) return null;
    const leadingReg = regionalData[0];
    const laggingReg = regionalData[regionalData.length - 1];
    
    const leadingRegAchievement = leadingReg.targets > 0 ? (leadingReg.sales / leadingReg.targets) * 100 : 0;
    const laggingRegAchievement = laggingReg.targets > 0 ? (laggingReg.sales / laggingReg.targets) * 100 : 0;

    return { leadingReg, laggingReg, leadingRegAchievement, laggingRegAchievement };
  }, [regionalData]);

  // C. Division / Merchandise computed rule intelligence
  const divisionSummaryStats = useMemo(() => {
    if (categoryData.length === 0) return null;
    const leadingCat = categoryData[0];
    const highestLossCat = categoryData.reduce((prev, curr) => (prev.returns > curr.returns) ? prev : curr, categoryData[0]);
    const highestRiskStockout = stockoutRiskData[0] || null;

    return { leadingCat, highestLossCat, highestRiskStockout };
  }, [categoryData, stockoutRiskData]);

  // D. Store execution computed rule intelligence
  const storesSummaryStats = useMemo(() => {
    if (storeLeaderboard.length === 0) return null;
    const flagshipstore = storeLeaderboard[0];
    
    const activeFailedStores = storeLeaderboard
      .map(s => ({
        ...s,
        gap: s.targets - s.sales
      }))
      .filter(s => s.gap > 0)
      .sort((a, b) => b.gap - a.gap);

    const successfulStoresCount = storeLeaderboard.filter(s => s.achievementRate >= 100).length;

    return { flagshipstore, activeFailedStores, successfulStoresCount };
  }, [storeLeaderboard]);


  // ---------------------------------------------------------
  // 3. SERVER-SIDE GRANULAR GEMINI ADVISORY GENERATOR
  // ---------------------------------------------------------

  const requestGeminiAdvisory = async (tabKey: "weekly" | "regional" | "division" | "stores") => {
    setLoadingTab(prev => ({ ...prev, [tabKey]: true }));
    setErrorTab(prev => ({ ...prev, [tabKey]: "" }));

    const steps = {
      weekly: [
        "Auditing weekly net sales volumes...",
        "Identifying markdown/returned velocity anomalies...",
        "Formatting transaction database registers...",
        "Calling server-side financial models..."
      ],
      regional: [
        "Correlating geographical weight ratios...",
        "Checking regional plan target levels...",
        "Summoning regional expansion advisors..."
      ],
      division: [
        "Analyzing SKU category sales index...",
        "Computing markdown margin frictions...",
        "Estimating OOS out-of-stock risk percentages...",
        "Summoning warehouse logs and operations modules..."
      ],
      stores: [
        "Compiling individual store quota reports...",
        "Calculating store target gaps in dollars...",
        "Invoking VP of Retail Store Execution models..."
      ]
    }[tabKey];

    let stepIdx = 0;
    setLoadingStep(prev => ({ ...prev, [tabKey]: steps[0] }));
    const stepInterval = setInterval(() => {
      stepIdx = (stepIdx + 1) % steps.length;
      setLoadingStep(prev => ({ ...prev, [tabKey]: steps[stepIdx] }));
    }, 1200);

    try {
      const response = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chartContext: {
            weekly: "weekly_trend",
            regional: "regional_share",
            division: "division_inventory",
            stores: "store_leaderboard"
          }[tabKey],
          kpis: stats,
          regionalPerformance: regionalData.map(r => ({
            region: r.region,
            sales: r.sales,
            achievementRate: r.targets > 0 ? (r.sales / r.targets) * 100 : 0
          })),
          categoryPerformance: categoryData.map(c => ({
            category: c.category,
            sales: c.sales,
            returns: c.returns,
            returnRate: c.sales > 0 ? (c.returns / c.sales) * 100 : 0
          })),
          underperformingStores: storeLeaderboard
            .filter(s => s.achievementRate < 100)
            .map(s => ({
              storeId: s.storeId,
              storeName: s.storeName,
              city: s.city,
              sales: s.sales,
              target: s.targets,
              achievement: s.achievementRate,
              gap: s.targets - s.sales
            })),
          highReturnRefundCategories: categoryData
            .map(c => ({
              category: c.category,
              sales: c.sales,
              returns: c.returns,
              returnRate: c.sales > 0 ? (c.returns / c.sales) * 100 : 0
            }))
            .filter(c => c.returnRate > 1)
            .sort((a, b) => b.returnRate - a.returnRate),
          filters: activeFilters,
          extraData: {
            weeklyData,
            stockoutRiskData: stockoutRiskData.map(s => ({
              segment: s.segment,
              stockoutRate: s.stockoutRate,
              stockoutCount: s.stockoutCount,
              totalSkus: s.totalSkus
            })),
            storeLeaderboard: storeLeaderboard.slice(0, 8)
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Cloud query returned error code ${response.status}`);
      }

      const rawJSON = await response.json();
      setAiReports(prev => ({ ...prev, [tabKey]: rawJSON.insights }));
    } catch (err: any) {
      console.error(err);
      setErrorTab(prev => ({ ...prev, [tabKey]: "Unable to synthesize intelligence. Verify backend services connection." }));
    } finally {
      clearInterval(stepInterval);
      setLoadingTab(prev => ({ ...prev, [tabKey]: false }));
    }
  };


  // ---------------------------------------------------------
  // 4. DOWNLOADING & EXPORT UTILITIES
  // ---------------------------------------------------------

  // Download insights MD file
  const downloadInsightsFile = (tabKey: string) => {
    const reportText = aiReports[tabKey] || `
# Retail Sales Intelligence Report - Dedicated Section
Generated: ${new Date().toLocaleDateString()}
Active Tab Area: ${tabKey.toUpperCase()}

## Calculated Metrics Recap in This Realm
- Total Net Sales: ₹${stats.netSales.toLocaleString("en-IN")}
- Plan Achievement: ${stats.achievementRate.toFixed(1)}%
- returnRate: ${stats.returnRate.toFixed(1)}%
- discountRate: ${stats.discountRate.toFixed(1)}%
- Total records audited: ${filteredRecords.length}
    `;

    const blob = new Blob([reportText], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `retail_scope_${tabKey}_briefing.md`);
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

  // Axis Formatter helper
  const formatYAxis = (value: number) => {
    if (value >= 1e7) return `₹${(value / 1e7).toFixed(1)}Cr`;
    if (value >= 1e5) return `₹${(value / 1e5).toFixed(1)}L`;
    if (value >= 1e3) return `₹${(value / 1e3).toFixed(0)}k`;
    return `₹${value}`;
  };

  // Custom tooltips
  const CustomTooltipCurrency = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-slate-100 p-3 rounded-xl shadow-lg border border-slate-800 text-xs leading-5">
          <p className="font-semibold text-slate-300 border-b border-slate-800 pb-1 mb-1.5">{label}</p>
          {payload.map((entry: any, index: number) => {
            // Keep tooltip value text bright and contrasty for dark tooltip mode
            let textColor = entry.color;
            if (entry.name === "Net Sales" || entry.color === "#0f172a" || entry.color === "#0F172A") {
              textColor = "#6366f1"; // Elegant indigo highlight
            }
            return (
              <div key={index} className="flex justify-between gap-6">
                <span className="text-slate-400 capitalize">{entry.name}:</span>
                <span className="font-mono font-semibold" style={{ color: textColor || "#6366f1" }}>
                  {entry.value >= 0 ? `₹${Math.round(entry.value).toLocaleString("en-IN")}` : entry.value}
                </span>
              </div>
            );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* 1. PRIMARY WORKSTATION BAR (TAB BUTTONS) */}
      {visibleTabs.length > 1 && (
        <div className="bg-slate-50 border-b border-slate-200 px-5 pt-3 flex flex-wrap gap-1">
          {visibleTabs.includes("weekly") && (
            <button
              onClick={() => setActiveTab("weekly")}
              className={`flex items-center gap-2.5 px-4 py-3.5 border-b-2 font-bold text-xs tracking-wider uppercase transition-all cursor-pointer ${
                activeTab === "weekly"
                  ? "border-indigo-600 text-indigo-600 bg-white shadow-xs rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              }`}
            >
              <Calendar className="w-4 h-4" />
              Weekly Trend Velocity
            </button>
          )}

          {visibleTabs.includes("regional") && (
            <button
              onClick={() => setActiveTab("regional")}
              className={`flex items-center gap-2.5 px-4 py-3.5 border-b-2 font-bold text-xs tracking-wider uppercase transition-all cursor-pointer ${
                activeTab === "regional"
                  ? "border-indigo-600 text-indigo-600 bg-white shadow-xs rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              }`}
            >
              <MapPin className="w-4 h-4" />
              Regional Share Share
            </button>
          )}

          {visibleTabs.includes("division") && (
            <button
              onClick={() => setActiveTab("division")}
              className={`flex items-center gap-2.5 px-4 py-3.5 border-b-2 font-bold text-xs tracking-wider uppercase transition-all cursor-pointer ${
                activeTab === "division"
                  ? "border-indigo-600 text-indigo-600 bg-white shadow-xs rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              }`}
            >
              <Layers className="w-4 h-4" />
              Merchandise & Stockouts
            </button>
          )}

          {visibleTabs.includes("stores") && (
            <button
              onClick={() => setActiveTab("stores")}
              className={`flex items-center gap-2.5 px-4 py-3.5 border-b-2 font-bold text-xs tracking-wider uppercase transition-all cursor-pointer ${
                activeTab === "stores"
                  ? "border-indigo-600 text-indigo-600 bg-white shadow-xs rounded-t-lg"
                  : "border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300"
              }`}
            >
              <Award className="w-4 h-4" />
              Store Leaderboard Quota
            </button>
          )}
        </div>
      )}

      {/* 2. RECONCILED TAB CONTENT VIEWPORTS */}
      <div className="p-5 sm:p-6 bg-white">
        
        {/* TAB 1: WEEKLY SALES PACING VIEWPORT */}
        {activeTab === "weekly" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Chart: col-span-8 */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Weekly Net Sales Momentum</h3>
                  <p className="text-xs text-slate-400 font-medium">Time-series tracking of total net transactions vs returned claims</p>
                </div>
                <span className="text-[10px] bg-slate-100 font-semibold tracking-wider px-2 py-0.5 text-slate-500 rounded font-mono uppercase">
                  Time Series Plot
                </span>
              </div>

              <div className="h-80 w-full">
                {weeklyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weeklyData} margin={{ top: 10, right: -20, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="week" stroke="#94a3b8" fontSize={11} tickLine={false} />
                      <YAxis yAxisId="left" stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={formatYAxis} />
                      <YAxis yAxisId="right" orientation="right" stroke="#f43f5e" fontSize={11} tickLine={false} tickFormatter={formatYAxis} />
                      <Tooltip content={<CustomTooltipCurrency />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="sales"
                        name="Net Sales Output"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        activeDot={{ r: 6 }}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="return"
                        name="Returned Claim Value"
                        stroke="#f43f5e"
                        strokeWidth={1.5}
                        strokeDasharray="4 4"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs py-20 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Activity className="w-8 h-8 text-slate-350 stroke-1 animate-pulse mb-2" />
                    No active week records detected in filters
                  </div>
                )}
              </div>
            </div>

            {/* Business Intelligence Side Panel: col-span-4 */}
            <div className="lg:col-span-5 xl:col-span-4 bg-slate-50/50 p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between self-stretch min-h-[380px]">
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2.5 border-b border-slate-200">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Weekly trend intelligence</h4>
                    <span className="text-[10px] text-slate-400 block font-medium">Automatic quantitative breakdown</span>
                  </div>
                </div>

                {weeklySummaryStats ? (
                  <div className="space-y-3.5 text-xs">
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-150">
                        <span className="text-[10px] text-slate-400 block font-semibold leading-tight">High Peak Week</span>
                        <span className="font-bold text-slate-800 font-mono text-[11px] block mt-0.5">{weeklySummaryStats.maxWeek.week}</span>
                        <span className="font-black text-indigo-600 text-xs block mt-1">₹{Math.round(weeklySummaryStats.maxWeek.sales).toLocaleString("en-IN")}</span>
                      </div>
                      
                      <div className="bg-white p-2.5 rounded-lg border border-slate-150">
                        <span className="text-[10px] text-slate-400 block font-semibold leading-tight">Trough Week</span>
                        <span className="font-bold text-slate-800 font-mono text-[11px] block mt-0.5">{weeklySummaryStats.minWeek.week}</span>
                        <span className="font-black text-rose-600 text-xs block mt-1">₹{Math.round(weeklySummaryStats.minWeek.sales).toLocaleString("en-IN")}</span>
                      </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-1.5">
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Paced Weeks:</span>
                        <span className="font-bold text-slate-800">{weeklyData.length}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Weekly Sales Avg:</span>
                        <span className="font-bold text-slate-800">₹{Math.round(weeklySummaryStats.avgSales).toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Trend Signal:</span>
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase font-mono ${
                          weeklySummaryStats.trendDirection === "rising" ? "bg-emerald-50 text-emerald-600"
                          : weeklySummaryStats.trendDirection === "dropping" ? "bg-rose-50 text-rose-605"
                          : "bg-slate-100 text-slate-600"
                        }`}>
                          {weeklySummaryStats.trendDirection}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] leading-relaxed text-slate-500 bg-white/40 p-2.5 rounded-lg italic">
                      💡 Analysis indicates our dynamic returns volume of <strong className="text-slate-700 font-semibold">{stats.returnRate.toFixed(1)}%</strong> is pulling cumulative margins down by <strong className="text-rose-600 font-bold">₹{Math.round(stats.returnSales).toLocaleString("en-IN")}</strong>. Keep returns low to preserve liquidity.
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-6">Insufficient weeks datasets to construct rule diagnostics.</p>
                )}

                {/* Gemini AI advisory portion */}
                <div className="pt-3 border-t border-slate-200">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Gemini Sales Assistant</span>
                  </div>

                  {loadingTab["weekly"] ? (
                    <div className="p-4 bg-indigo-50/20 border border-indigo-100 rounded-xl space-y-2.5 text-center animate-pulse">
                      <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin mx-auto" />
                      <p className="text-[10px] font-mono text-indigo-700 font-bold">{loadingStep["weekly"]}</p>
                    </div>
                  ) : errorTab["weekly"] ? (
                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-rose-700 text-[10px]">
                      <p>{errorTab["weekly"]}</p>
                      <button onClick={() => requestGeminiAdvisory("weekly")} className="mt-1.5 font-bold hover:underline cursor-pointer">Retry connection</button>
                    </div>
                  ) : aiReports["weekly"] ? (
                    <div className="p-3 bg-indigo-50/30 border border-indigo-100/60 rounded-xl text-[11px] leading-relaxed max-h-48 overflow-y-auto pr-1 whitespace-pre-wrap font-sans text-slate-700 shadow-xs">
                      {aiReports["weekly"]}
                    </div>
                  ) : (
                    <button
                      onClick={() => requestGeminiAdvisory("weekly")}
                      className="w-full py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3 h-3" />
                      Request Gemini AI Advisory
                    </button>
                  )}
                </div>
              </div>

              {/* Operations row actions */}
              <div className="pt-4 border-t border-slate-200 flex gap-2">
                <button
                  onClick={exportActiveLEDGER}
                  className="flex-1 py-1.5 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Table className="w-3 h-3" />
                  Excel CSV
                </button>
                {aiReports["weekly"] && (
                  <button
                    onClick={() => downloadInsightsFile("weekly")}
                    className="py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    title="Download weekly memo as markdown dossier"
                  >
                    <FileDown className="w-3 h-3" />
                    Dossier
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGIONAL FOOTPRINT SHARE VIEWPORT */}
        {activeTab === "regional" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Chart: col-span-8 */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Regional Footprint Distribution</h3>
                  <p className="text-xs text-slate-400 font-medium">Topline Net Sales share contribution by business geographical division</p>
                </div>
                <span className="text-[10px] bg-slate-100 font-semibold tracking-wider px-2 py-0.5 text-slate-500 rounded font-mono uppercase">
                  Pie Distribution
                </span>
              </div>

              <div className="h-80 w-full flex items-center justify-center">
                {regionalData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={regionalData}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={4}
                        dataKey="sales"
                        nameKey="region"
                      >
                        {regionalData.map((entry, index) => {
                          const color = REGION_COLORS[entry.region as keyof typeof REGION_COLORS] || REGION_COLORS.Other;
                          return <Cell key={`cell-${index}`} fill={color} />;
                        })}
                      </Pie>
                      <Tooltip formatter={(value: any) => [`₹${Math.round(value).toLocaleString("en-IN")}`, "Net Sales Output"]} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs py-20 bg-slate-50 rounded-xl border border-dashed border-slate-200 w-full">
                    <MapPin className="w-8 h-8 text-slate-350 stroke-1 animate-pulse mb-2" />
                    No active regional records available
                  </div>
                )}
              </div>
            </div>

            {/* Business Intelligence Side Panel: col-span-4 */}
            <div className="lg:col-span-5 xl:col-span-4 bg-slate-50/50 p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between self-stretch min-h-[380px]">
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2.5 border-b border-slate-200">
                  <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Territorial Metrics Analysis</h4>
                    <span className="text-[10px] text-slate-400 block font-medium">Automatic geographical footprint</span>
                  </div>
                </div>

                {regionalSummaryStats ? (
                  <div className="space-y-3.5 text-xs">
                    {/* Winner regional stats */}
                    <div className="p-3 bg-white rounded-lg border border-slate-150 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Leading Division</span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold uppercase">{regionalSummaryStats.leadingReg.region}</span>
                      </div>
                      <div className="flex justify-between items-end">
                        <span className="text-xs font-medium text-slate-500">Sales:</span>
                        <span className="font-black text-slate-800 font-mono text-[11px] block mt-0.5">₹{Math.round(regionalSummaryStats.leadingReg.sales).toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-slate-400">Target Achieved:</span>
                        <span className="font-bold text-emerald-600">{regionalSummaryStats.leadingRegAchievement.toFixed(1)}%</span>
                      </div>
                    </div>

                    {/* Regional lists table comparison */}
                    <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-2">
                      <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider block">Full Regional Share</span>
                      <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1 text-[10px]">
                        {regionalData.map((reg) => {
                          const percentage = stats.netSales > 0 ? (reg.sales / stats.netSales) * 100 : 0;
                          const bulletColor = REGION_COLORS[reg.region as keyof typeof REGION_COLORS] || REGION_COLORS.Other;
                          return (
                            <div key={reg.region} className="flex justify-between items-center border-b border-slate-50 pb-1">
                              <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: bulletColor }}></span>
                                <span className="font-semibold text-slate-700">{reg.region}</span>
                              </div>
                              <div className="flex gap-2">
                                <span className="text-slate-400 font-mono font-medium">{percentage.toFixed(0)}% share</span>
                                <span className="font-bold text-slate-800">₹{Math.round(reg.sales).toLocaleString("en-IN")}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <p className="text-[11px] leading-relaxed text-slate-500 bg-white/40 p-2.5 rounded-lg italic">
                      💡 Analysis indicates geographical lag in the <strong className="text-slate-700 font-semibold">{regionalSummaryStats.laggingReg.region}</strong> region. It achieves only <strong className="text-amber-600 font-bold">{regionalSummaryStats.laggingRegAchievement.toFixed(0)}%</strong> of its allocation target limit.
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-6">Insufficient regional database to formulate map breakdowns.</p>
                )}

                {/* Gemini AI advisory portion */}
                <div className="pt-3 border-t border-slate-200">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Gemini Sales Assistant</span>
                  </div>

                  {loadingTab["regional"] ? (
                    <div className="p-4 bg-indigo-50/20 border border-indigo-100 rounded-xl space-y-2.5 text-center animate-pulse">
                      <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin mx-auto" />
                      <p className="text-[10px] font-mono text-indigo-700 font-bold">{loadingStep["regional"]}</p>
                    </div>
                  ) : errorTab["regional"] ? (
                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-rose-700 text-[10px]">
                      <p>{errorTab["regional"]}</p>
                      <button onClick={() => requestGeminiAdvisory("regional")} className="mt-1.5 font-bold hover:underline cursor-pointer">Retry connection</button>
                    </div>
                  ) : aiReports["regional"] ? (
                    <div className="p-3 bg-indigo-50/30 border border-indigo-100/60 rounded-xl text-[11px] leading-relaxed max-h-48 overflow-y-auto pr-1 whitespace-pre-wrap font-sans text-slate-700 shadow-xs">
                      {aiReports["regional"]}
                    </div>
                  ) : (
                    <button
                      onClick={() => requestGeminiAdvisory("regional")}
                      className="w-full py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3 h-3" />
                      Request Gemini AI Advisory
                    </button>
                  )}
                </div>
              </div>

              {/* Operations row actions */}
              <div className="pt-4 border-t border-slate-200 flex gap-2">
                <button
                  onClick={exportActiveLEDGER}
                  className="flex-1 py-1.5 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Table className="w-3 h-3" />
                  Excel CSV
                </button>
                {aiReports["regional"] && (
                  <button
                    onClick={() => downloadInsightsFile("regional")}
                    className="py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    title="Download regional analysis as markdown dossier"
                  >
                    <FileDown className="w-3 h-3" />
                    Dossier
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DIVISION MIX & STOCKOUT RISK VIEWPORT */}
        {activeTab === "division" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Chart: col-span-8 */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Division Merchandise Mix</h3>
                  <p className="text-xs text-slate-400 font-medium">Filter by product segments to review net sales, discount costs, margin returned, or inventory risk level</p>
                </div>
                
                {/* Secondary division subtabs */}
                <div className="flex bg-slate-100 rounded-lg p-0.5 text-[10px]">
                  <button
                    onClick={() => setDivisionChartType("sales")}
                    className={`px-3 py-1 rounded-sm font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      divisionChartType === "sales" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    Net Sales / Leakage
                  </button>
                  <button
                    onClick={() => setDivisionChartType("stockout")}
                    className={`px-3 py-1 rounded-sm font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      divisionChartType === "stockout" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    SKU Stockout Risk
                  </button>
                </div>
              </div>

              <div className="h-80 w-full">
                {divisionChartType === "sales" ? (
                  categoryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={formatYAxis} />
                        <Tooltip content={<CustomTooltipCurrency />} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                        <Bar dataKey="sales" name="Net Sales" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="discounts" name="Discount Cost" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="returns" name="Returns Cost" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs py-20 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No category metrics found
                    </div>
                  )
                ) : (
                  stockoutRiskData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stockoutRiskData} layout="vertical" margin={{ top: 10, right: 15, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis type="number" unit="%" stroke="#94a3b8" fontSize={11} tickLine={false} />
                        <YAxis type="category" dataKey="segment" stroke="#94a3b8" fontSize={11} tickLine={false} width={100} />
                        <Tooltip formatter={(value: any) => [`${value}%`, "OOS Stockout Risk Rate"]} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                        <Bar dataKey="stockoutRate" name="Out-of-Stock Risk Rate" fill="#ea580c" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-xs py-20 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      No matching SKU inventories reported
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Business Intelligence Side Panel: col-span-4 */}
            <div className="lg:col-span-5 xl:col-span-4 bg-slate-50/50 p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between self-stretch min-h-[380px]">
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2.5 border-b border-slate-200">
                  <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Catalog & Inventory Risk</h4>
                    <span className="text-[10px] text-slate-400 block font-medium">Automatic merchandise summary</span>
                  </div>
                </div>

                {divisionSummaryStats ? (
                  <div className="space-y-3.5 text-xs">
                    {/* Winner and worst items */}
                    <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-2 text-[11px]">
                      <div className="flex justify-between items-center pb-1 border-b border-slate-50">
                        <span className="text-slate-400 font-medium">Champion Category:</span>
                        <span className="font-bold text-slate-800">{divisionSummaryStats.leadingCat.category}</span>
                      </div>
                      <div className="flex justify-between items-center pb-1 border-b border-slate-50">
                        <span className="text-slate-400 font-medium">Highest Return Division:</span>
                        <span className="font-semibold text-rose-600">{divisionSummaryStats.highestLossCat.category}</span>
                      </div>
                      {divisionSummaryStats.highestRiskStockout && (
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400 font-medium">Highest Stockout Risk:</span>
                          <span className="font-bold text-amber-600 font-mono">{divisionSummaryStats.highestRiskStockout.segment} ({divisionSummaryStats.highestRiskStockout.stockoutRate}%)</span>
                        </div>
                      )}
                    </div>

                    <div className="p-3 bg-white rounded-lg border border-slate-150 space-y-1.5 animate-fade-in">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold animate-pulse">Logistics Alert</span>
                        <span className="text-[9px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded font-black font-mono">STOCKOUT RISK</span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium leading-relaxed">
                        The division <strong className="text-slate-800 font-semibold">{divisionSummaryStats.highestRiskStockout?.segment || "General"}</strong> records an Out-of-Stock Risk Rate of <strong className="text-amber-600 font-bold font-mono">{divisionSummaryStats.highestRiskStockout?.stockoutRate || 0}%</strong>, with <strong className="text-slate-800 font-semibold">{divisionSummaryStats.highestRiskStockout?.stockoutCount || 0}</strong> product items suffering stocking vacancies relative to total expected shelf targets.
                      </p>
                      <div className="pt-2 border-t border-slate-100/60 mt-1 flex flex-col gap-0.5">
                        <span className="text-[9px] text-slate-400 font-mono font-medium">
                          Formula: <span className="text-slate-500">[Stockouts ÷ (Inventory on Hand + Stockouts)] × 100</span>
                        </span>
                        <span className="text-[9px] text-slate-400 font-sans leading-tight">
                          Indicates the proportion of total expected product placements currently vacant.
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-6">Insufficient category indicators to generate reports.</p>
                )}

                {/* Gemini AI advisory portion */}
                <div className="pt-3 border-t border-slate-200">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Gemini Sales Assistant</span>
                  </div>

                  {loadingTab["division"] ? (
                    <div className="p-4 bg-indigo-50/20 border border-indigo-100 rounded-xl space-y-2.5 text-center animate-pulse">
                      <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin mx-auto" />
                      <p className="text-[10px] font-mono text-indigo-700 font-bold">{loadingStep["division"]}</p>
                    </div>
                  ) : errorTab["division"] ? (
                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-rose-700 text-[10px]">
                      <p>{errorTab["division"]}</p>
                      <button onClick={() => requestGeminiAdvisory("division")} className="mt-1.5 font-bold hover:underline cursor-pointer">Retry connection</button>
                    </div>
                  ) : aiReports["division"] ? (
                    <div className="p-3 bg-indigo-50/30 border border-indigo-100/60 rounded-xl text-[11px] leading-relaxed max-h-48 overflow-y-auto pr-1 whitespace-pre-wrap font-sans text-slate-700 shadow-xs">
                      {aiReports["division"]}
                    </div>
                  ) : (
                    <button
                      onClick={() => requestGeminiAdvisory("division")}
                      className="w-full py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3 h-3" />
                      Request Gemini AI Advisory
                    </button>
                  )}
                </div>
              </div>

              {/* Operations row actions */}
              <div className="pt-4 border-t border-slate-200 flex gap-2">
                <button
                  onClick={exportActiveLEDGER}
                  className="flex-1 py-1.5 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Table className="w-3 h-3" />
                  Excel CSV
                </button>
                {aiReports["division"] && (
                  <button
                    onClick={() => downloadInsightsFile("division")}
                    className="py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    title="Download divisional stockout memorandum"
                  >
                    <FileDown className="w-3 h-3" />
                    Dossier
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STORE EXECUTION LEADERBOARD VIEWPORT */}
        {activeTab === "stores" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Chart: col-span-8 */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Store Leaderboard & Plan Achievement</h3>
                  <p className="text-xs text-slate-400 font-medium">Contrasting top stores Net Sales output against designated target quotas</p>
                </div>
                <span className="text-[10px] bg-slate-100 font-semibold tracking-wider px-2 py-0.5 text-slate-500 rounded font-mono uppercase">
                  Comparative Quota
                </span>
              </div>

              <div className="h-80 w-full animate-fade-in">
                {storeLeaderboard.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={storeLeaderboard.slice(0, 8)} layout="vertical" margin={{ top: 10, right: 15, left: -5, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={formatYAxis} />
                      <YAxis type="category" dataKey="storeName" stroke="#94a3b8" fontSize={11} tickLine={false} width={90} />
                      <Tooltip content={<CustomTooltipCurrency />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                      <Bar dataKey="sales" name="Logged Net Sales" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="targets" name="Design Target Quota" fill="#e2e8f0" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs py-20 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <Award className="w-8 h-8 text-slate-350 stroke-1 animate-pulse mb-2" />
                    No active store metrics encountered
                  </div>
                )}
              </div>
            </div>

            {/* Business Intelligence Side Panel: col-span-4 */}
            <div className="lg:col-span-5 xl:col-span-4 bg-slate-50/50 p-5 rounded-xl border border-slate-200/80 flex flex-col justify-between self-stretch min-h-[380px]">
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2.5 border-b border-slate-200">
                  <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">Store Operations Diagnostics</h4>
                    <span className="text-[10px] text-slate-400 block font-medium">Automatic performance audit</span>
                  </div>
                </div>

                {storesSummaryStats ? (
                  <div className="space-y-3.5 text-xs">
                    {/* Standout store */}
                    <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-1.5 text-[11px]">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-400 font-semibold">Elite Performer:</span>
                        <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded font-black tracking-wide uppercase text-[9px]">{storesSummaryStats.flagshipstore.storeName}</span>
                      </div>
                      <div className="flex justify-between items-center pt-1 text-slate-600">
                        <span>Quota Achieved:</span>
                        <span className="font-bold text-slate-900 font-mono">{storesSummaryStats.flagshipstore.achievementRate.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Net Volume:</span>
                        <span className="font-bold text-indigo-600">₹{Math.round(storesSummaryStats.flagshipstore.sales).toLocaleString("en-IN")}</span>
                      </div>
                    </div>

                    {/* Deficit warning stores */}
                    <div className="bg-white p-3 rounded-lg border border-slate-150 space-y-2">
                      <div className="flex justify-between items-center font-bold">
                        <span className="text-[9px] text-slate-400 uppercase tracking-wider">Stores Missing Targets</span>
                        <span className="text-[9px] text-rose-600 uppercase font-mono">{storesSummaryStats.activeFailedStores.length} ALERT(S)</span>
                      </div>
                      <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1 text-[10px]">
                        {storesSummaryStats.activeFailedStores.length > 0 ? (
                          storesSummaryStats.activeFailedStores.slice(0, 3).map((st) => (
                            <div key={st.storeId} className="flex justify-between items-center border-b border-slate-55 pb-1">
                              <div>
                                <span className="font-bold text-slate-700 block leading-tight">{st.storeName}</span>
                                <span className="text-[9px] text-slate-400 block">{st.city} ({st.format})</span>
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-rose-600 block">-₹{Math.round(st.gap).toLocaleString("en-IN")}</span>
                                <span className="text-[8px] text-slate-400 block">Achieved {st.achievementRate.toFixed(0)}%</span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="bg-emerald-50 text-emerald-700 p-2.5 rounded text-center font-bold text-[10px] shadow-xs">
                            ✓ All stores exceed targeted quotas!
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-6">Insufficient store indicators to compile compliance logs.</p>
                )}

                {/* Gemini AI advisory portion */}
                <div className="pt-3 border-t border-slate-200">
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Gemini Sales Assistant</span>
                  </div>

                  {loadingTab["stores"] ? (
                    <div className="p-4 bg-indigo-50/20 border border-indigo-100 rounded-xl space-y-2.5 text-center animate-pulse">
                      <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin mx-auto" />
                      <p className="text-[10px] font-mono text-indigo-700 font-bold">{loadingStep["stores"]}</p>
                    </div>
                  ) : errorTab["stores"] ? (
                    <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-rose-700 text-[10px]">
                      <p>{errorTab["stores"]}</p>
                      <button onClick={() => requestGeminiAdvisory("stores")} className="mt-1.5 font-bold hover:underline cursor-pointer">Retry connection</button>
                    </div>
                  ) : aiReports["stores"] ? (
                    <div className="p-3 bg-indigo-50/30 border border-indigo-100/60 rounded-xl text-[11px] leading-relaxed max-h-48 overflow-y-auto pr-1 whitespace-pre-wrap font-sans text-slate-700 shadow-xs">
                      {aiReports["stores"]}
                    </div>
                  ) : (
                    <button
                      onClick={() => requestGeminiAdvisory("stores")}
                      className="w-full py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    >
                      <Sparkles className="w-3 h-3" />
                      Request Gemini AI Advisory
                    </button>
                  )}
                </div>
              </div>

              {/* Operations row actions */}
              <div className="pt-4 border-t border-slate-200 flex gap-2">
                <button
                  onClick={exportActiveLEDGER}
                  className="flex-1 py-1.5 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Table className="w-3 h-3" />
                  Excel CSV
                </button>
                {aiReports["stores"] && (
                  <button
                    onClick={() => downloadInsightsFile("stores")}
                    className="py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-750 border border-slate-200 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    title="Download store diagnostics as markdown dossier"
                  >
                    <FileDown className="w-3 h-3" />
                    Dossier
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
