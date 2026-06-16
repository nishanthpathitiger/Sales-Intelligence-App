import React from "react";
import { IndianRupee, Percent, TrendingUp, HandCoins, Repeat } from "lucide-react";
import { KPIStats } from "../types";

interface KPISectionProps {
  stats: KPIStats;
}

export default function KPISection({ stats }: KPISectionProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(val);
  };

  const getAchievementColor = (rate: number) => {
    if (rate >= 100) return "text-emerald-600 bg-emerald-50 border-emerald-100";
    if (rate >= 85) return "text-amber-600 bg-amber-50 border-amber-100";
    return "text-rose-600 bg-rose-50 border-rose-100";
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
      {/* Net Sales KPI */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all duration-200">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Net Sales Revenue</span>
          <div className="p-1.5 bg-slate-50 text-slate-800 rounded-lg">
            <IndianRupee className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-3.5">
          <span className="text-xl font-bold font-sans text-slate-900 tracking-tight">
            {formatCurrency(stats.netSales)}
          </span>
          <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
            <span>After returns</span>
          </div>
        </div>
      </div>

      {/* Target Achievement KPI */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all duration-200">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Plan Achievement</span>
          <div className={`p-1 px-2 rounded-md text-[10px] font-bold border ${getAchievementColor(stats.achievementRate)}`}>
            {stats.achievementRate.toFixed(1)}%
          </div>
        </div>
        <div className="mt-3.5">
          <span className="text-xl font-bold font-sans text-slate-900 tracking-tight">
            {stats.achievementRate.toFixed(1)}%
          </span>
          <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
            <span>Target Plan: <strong className="text-slate-500 font-semibold">{formatCurrency(stats.targetSales)}</strong></span>
          </div>
        </div>
      </div>

      {/* Average Transaction Value (ATV) KPI */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all duration-200">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Avg Ticket Size (ATV)</span>
          <div className="p-1.5 bg-slate-50 text-slate-800 rounded-lg">
            <TrendingUp className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-3.5">
          <span className="text-xl font-bold font-sans text-slate-900 tracking-tight">
            {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(stats.atv)}
          </span>
          <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
            <span>Average checkout spend</span>
          </div>
        </div>
      </div>

      {/* Return Rate KPI */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all duration-200">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Returns / Refunds</span>
          <div className="p-1.5 bg-rose-50 text-rose-700 rounded-lg">
            <Repeat className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-3.5">
          <span className="text-xl font-bold font-sans text-slate-900 tracking-tight">
            {stats.returnRate.toFixed(2)}%
          </span>
          <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
            <span>Claims: <strong className="text-rose-600 font-semibold">{formatCurrency(stats.returnSales)}</strong></span>
          </div>
        </div>
      </div>

      {/* Discount Rate KPI */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all duration-200">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Discount Rate</span>
          <div className="p-1.5 bg-amber-50 text-amber-700 rounded-lg">
            <HandCoins className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="mt-3.5">
          <span className="text-xl font-bold font-sans text-slate-900 tracking-tight">
            {stats.discountRate.toFixed(1)}%
          </span>
          <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400">
            <span>Markdown: <strong className="text-slate-500 font-semibold">{formatCurrency(stats.discountAmount)}</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
