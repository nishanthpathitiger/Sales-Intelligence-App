import React, { useState, useRef } from "react";
import { Upload, FileSpreadsheet, Download, CheckCircle, AlertTriangle } from "lucide-react";
import * as XLSX from "xlsx";
import { StoreMaster, WeeklySales } from "../types";
import { downloadStoreMasterTemplate, downloadWeeklySalesTemplate } from "../sampleData";

interface UploadSectionProps {
  onStoreMasterLoaded: (data: StoreMaster[]) => void;
  onWeeklySalesLoaded: (data: WeeklySales[]) => void;
  storesCount: number;
  salesCount: number;
  onResetToSample: () => void;
  isUsingSample: boolean;
}

export default function UploadSection({
  onStoreMasterLoaded,
  onWeeklySalesLoaded,
  storesCount,
  salesCount,
  onResetToSample,
  isUsingSample
}: UploadSectionProps) {
  const [dragActiveStore, setDragActiveStore] = useState(false);
  const [dragActiveSales, setDragActiveSales] = useState(false);

  const [storeStatus, setStoreStatus] = useState<{ type: "success" | "error" | "none"; message: string }>({
    type: "none",
    message: ""
  });
  const [salesStatus, setSalesStatus] = useState<{ type: "success" | "error" | "none"; message: string }>({
    type: "none",
    message: ""
  });

  const storeInputRef = useRef<HTMLInputElement>(null);
  const salesInputRef = useRef<HTMLInputElement>(null);

  // Normalization Helpers
  const findKey = (row: any, candidates: string[]): string | null => {
    const keys = Object.keys(row);
    
    // First pass: exact clean match
    for (const c of candidates) {
      const match = keys.find(k => k.toLowerCase().replace(/[\s_-]/g, "") === c.toLowerCase().replace(/[\s_-]/g, ""));
      if (match) return match;
    }
    
    // Second pass: loose fuzzy contains match. 
    // We only match if the column header in the sheet is a superstring of our candidate 
    // (e.g. "weekly_net_sales" contains "netsales"). We strictly DO NOT match if the candidate 
    // is a superstring of the column header (e.g. "netsales" contains "sales"), because 
    // generic terms like "sales" should never be misidentified as specific metrics like net sales.
    for (const c of candidates) {
      const cleanedCandidate = c.toLowerCase().replace(/[\s_-]/g, "");
      const match = keys.find(k => {
        const cleanedKey = k.toLowerCase().replace(/[\s_-]/g, "");
        return cleanedKey.includes(cleanedCandidate);
      });
      if (match) return match;
    }
    
    return null;
  };

  const parseExcelDate = (val: any): string | null => {
    if (val === undefined || val === null) return null;

    let res: string | null = null;

    // Direct Date object
    if (val instanceof Date) {
      if (!isNaN(val.getTime())) {
        // Shift by 12 hours to safely move any timezone-biased midnight into the center of the same local day,
        // making the UTC extraction timezone-neutral and fully consistent.
        const midDay = new Date(val.getTime() + 12 * 60 * 60 * 1000);
        const y = midDay.getUTCFullYear();
        const m = String(midDay.getUTCMonth() + 1).padStart(2, "0");
        const d = String(midDay.getUTCDate()).padStart(2, "0");
        res = `${y}-${m}-${d}`;
      }
    }

    // Number (excel serial date)
    if (!res && typeof val === "number") {
      // Excel serial date to JS date representing midnight
      const date = new Date(Math.round((val - 25569) * 86400 * 1000));
      if (!isNaN(date.getTime())) {
        const midDay = new Date(date.getTime() + 12 * 60 * 60 * 1000);
        const y = midDay.getUTCFullYear();
        const m = String(midDay.getUTCMonth() + 1).padStart(2, "0");
        const d = String(midDay.getUTCDate()).padStart(2, "0");
        res = `${y}-${m}-${d}`;
      }
    }

    if (!res) {
      const str = String(val).trim();
      if (!str) return null;

      const lower = str.toLowerCase();
      if (lower === "undefined" || lower === "null" || lower === "n/a" || lower === "nan" || lower === "" || lower === "string") {
        return null;
      }

      // Is it a serial number string? e.g. "45123"
      if (/^\d+(\.\d+)?$/.test(str)) {
        const num = parseFloat(str);
        const date = new Date(Math.round((num - 25569) * 86400 * 1000));
        if (!isNaN(date.getTime())) {
          const midDay = new Date(date.getTime() + 12 * 60 * 60 * 1000);
          const y = midDay.getUTCFullYear();
          const m = String(midDay.getUTCMonth() + 1).padStart(2, "0");
          const d = String(midDay.getUTCDate()).padStart(2, "0");
          res = `${y}-${m}-${d}`;
        }
      }

      // Custom split handling if date has / or - or .
      if (!res) {
        const parts = str.split(/[/\-.]/);
        if (parts.length === 3) {
          const part0 = parts[0].trim();
          const part1 = parts[1].trim();
          const part2 = parts[2].trim();

          // Check if first part is 4-digit year (YYYY-MM-DD)
          if (part0.length === 4 && /^\d+$/.test(part0)) {
            const y = parseInt(part0, 10);
            const m = parseInt(part1, 10);
            const d = parseInt(part2, 10);
            if (y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
              const pad = (n: number) => String(n).padStart(2, "0");
              res = `${y}-${pad(m)}-${pad(d)}`;
            }
          }

          // Check if last part is year (DD-MM-YYYY or MM-DD-YYYY or DD-MM-YY)
          if (!res && /^\d+$/.test(part0) && /^\d+$/.test(part1) && /^\d+$/.test(part2)) {
            let y = parseInt(part2, 10);
            if (y < 100 && y >= 0) {
              y += y >= 50 ? 1900 : 2000;
            }

            const first = parseInt(part0, 10);
            const second = parseInt(part1, 10);

            let d = first;
            let m = second;

            if (first <= 12 && second > 12) {
              m = first;
              d = second;
            } else {
              d = first;
              m = second;
            }

            if (y > 0 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
              const pad = (n: number) => String(n).padStart(2, "0");
              res = `${y}-${pad(m)}-${pad(d)}`;
            }
          }
        }
      }

      // Try direct JS Date parsing, extracting in a timezone-neutral style
      if (!res) {
        const parsed = new Date(str);
        if (!isNaN(parsed.getTime())) {
          const hasHyphen = str.includes("-");
          const y = hasHyphen ? parsed.getUTCFullYear() : parsed.getFullYear();
          const m = String((hasHyphen ? parsed.getUTCMonth() : parsed.getMonth()) + 1).padStart(2, "0");
          const d = String(hasHyphen ? parsed.getUTCDate() : parsed.getDate()).padStart(2, "0");
          res = `${y}-${m}-${d}`;
        }
      }
    }

    if (!res) {
      return null;
    }

    // Return the parsed date exactly as defined in the spreadsheet, preserving the user's specific weekly boundaries
    return res;
  };

  const handleStoreMasterFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
          throw new Error("The spreadsheet is empty.");
        }

        // Validate and normalize headers
        const normalized: StoreMaster[] = jsonData.map((row: any, idx) => {
          const idKey = findKey(row, ["store_id", "storeid", "id", "store_code"]);
          const nameKey = findKey(row, ["store_name", "storename", "name", "title"]);
          const regionKey = findKey(row, ["region", "reg"]);
          const cityKey = findKey(row, ["city", "location", "town"]);
          const formatKey = findKey(row, ["store_format", "storeformat", "format", "type"]);

          if (!idKey) {
            throw new Error(`Row ${idx + 1} is missing critical store_id.`);
          }

          return {
            storeId: String(row[idKey]).trim(),
            storeName: nameKey ? String(row[nameKey]).trim() : `Store ${row[idKey]}`,
            region: regionKey ? String(row[regionKey]).trim() : "Other",
            city: cityKey ? String(row[cityKey]).trim() : "Other",
            storeFormat: formatKey ? String(row[formatKey]).trim() : "Standard"
          };
        });

        onStoreMasterLoaded(normalized);
        setStoreStatus({
          type: "success",
          message: `Successfully loaded ${normalized.length} store profiles.`
        });
      } catch (err: any) {
        setStoreStatus({
          type: "error",
          message: err.message || "Failed to parse Store Master spreadsheet."
        });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleWeeklySalesFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array", cellDates: true });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        if (jsonData.length === 0) {
          throw new Error("The spreadsheet is empty.");
        }

        const normalized: WeeklySales[] = [];

        jsonData.forEach((row: any, idx) => {
          const weekStartDateKey = findKey(row, ["week_start_date", "weekstartdate", "week", "wk", "date"]);
          if (!weekStartDateKey) {
            // Drop row if no date header can be mapped
            return;
          }

          const rawDate = row[weekStartDateKey];
          const parsedDate = parseExcelDate(rawDate);
          if (!parsedDate) {
            // Drop row if date value is missing or unparseable
            return;
          }

          const storeIdKey = findKey(row, ["store_id", "storeid", "id", "storecode"]);
          const productCategoryKey = findKey(row, ["product_category", "productcategory", "category", "dept"]);

          if (!storeIdKey || !productCategoryKey) {
            // Drop row if critical keys are missing
            return;
          }

          const storeIdRaw = String(row[storeIdKey]).trim();
          const productCategoryRaw = String(row[productCategoryKey]).trim();

          if (!storeIdRaw || storeIdRaw.toLowerCase() === "undefined" || storeIdRaw.toLowerCase() === "null") {
            // Drop row if storeId is missing
            return;
          }
          if (!productCategoryRaw || productCategoryRaw.toLowerCase() === "undefined" || productCategoryRaw.toLowerCase() === "null") {
            // Drop row if product category is missing
            return;
          }

          const regionKey = findKey(row, ["region", "reg"]);
          const storeNameKey = findKey(row, ["store_name", "storename", "name", "store"]);
          const cityKey = findKey(row, ["city", "location", "town"]);
          const formatKey = findKey(row, ["store_format", "storeformat", "format", "type"]);
          
          const footfallKey = findKey(row, ["footfall", "traffic", "visitors", "footfalls"]);
          const transactionsKey = findKey(row, ["transactions", "transaction_count", "transactioncount", "orders", "bills"]);
          const unitsSoldKey = findKey(row, ["units_sold", "unitssold", "units", "quantity", "qty", "volume"]);
          const grossSalesKey = findKey(row, ["gross_sales", "grosssales", "sales_amount", "salesamount", "gross", "sales", "gross_revenue", "grossrevenue"]);
          const discountAmountKey = findKey(row, ["discount_amount", "discountamount", "discounts", "discount", "disc", "markdowns"]);
          const netSalesKey = findKey(row, ["net_sales", "netsales", "net_revenue", "netrevenue", "net"]);
          const salesTargetKey = findKey(row, ["sales_target", "salestarget", "target", "plan", "quota", "budget"]);
          const inventoryOnHandKey = findKey(row, ["inventory_on_hand", "inventoryonhand", "inventory", "stock", "stock_on_hand"]);
          const stockoutsKey = findKey(row, ["stockouts", "stockout_skus", "stockout", "out_of_stock"]);
          const returnsAmountKey = findKey(row, ["returns_amount", "returnsamount", "return_amount", "returnamount", "returns", "return", "refunds", "refund"]);
          const customerRatingKey = findKey(row, ["customer_rating", "customerrating", "rating", "score"]);
          const marketingSpendKey = findKey(row, ["marketing_spend", "marketingspend", "marketing", "spend", "ad_spend"]);

          // Drop entire row wherever we see null or empty values across critical structural headers
          const isCellNull = (val: any) => {
            if (val === undefined || val === null) return true;
            const strVal = String(val).trim().toLowerCase();
            return strVal === "" || strVal === "null" || strVal === "undefined" || strVal === "nan";
          };

          const keysToCheck = [
            weekStartDateKey,
            storeIdKey,
            productCategoryKey
          ];

          let rowHasNull = false;
          for (const key of keysToCheck) {
            if (key) {
              if (isCellNull(row[key])) {
                rowHasNull = true;
                break;
              }
            } else {
              // If a critical key is missing from mapping, drop row
              rowHasNull = true;
              break;
            }
          }

          if (rowHasNull) {
            // Drop row
            return;
          }

          const gross = Math.abs(parseFloat(row[grossSalesKey || ""]) || 0);
          const returns = Math.abs(parseFloat(row[returnsAmountKey || ""]) || 0);
          const discount = discountAmountKey ? Math.abs(parseFloat(row[discountAmountKey])) || 0 : 0;
          const computedNet = gross - returns - discount;

          // Prefer standard net_sales column directly if present to prevent any calculation discrepancies.
          // If the column header exists, honor its cell values exactly. A blank cell represents a recorded 0 in the ledger.
          let finalNetSales = computedNet;
          if (netSalesKey !== null) {
            const rawVal = row[netSalesKey];
            if (rawVal === undefined || rawVal === null || String(rawVal).trim() === "") {
              finalNetSales = 0;
            } else {
              const fileNetSales = parseFloat(rawVal);
              finalNetSales = !isNaN(fileNetSales) ? fileNetSales : 0;
            }
          }

          normalized.push({
            weekStartDate: parsedDate,
            region: regionKey ? String(row[regionKey]).trim() : "Other",
            storeId: storeIdRaw,
            storeName: storeNameKey ? String(row[storeNameKey]).trim() : `Store ${storeIdRaw}`,
            city: cityKey ? String(row[cityKey]).trim() : "Other",
            storeFormat: formatKey ? String(row[formatKey]).trim() : "Standard",
            productCategory: productCategoryRaw,
            footfall: footfallKey ? parseFloat(row[footfallKey]) || 0 : 0,
            transactions: transactionsKey ? parseInt(row[transactionsKey], 10) || 0 : 0,
            unitsSold: unitsSoldKey ? parseInt(row[unitsSoldKey], 10) || 0 : 0,
            grossSales: gross,
            discountAmount: discount,
            netSales: finalNetSales,
            salesTarget: salesTargetKey ? parseFloat(row[salesTargetKey]) || 0 : 0,
            inventoryOnHand: inventoryOnHandKey ? parseInt(row[inventoryOnHandKey], 10) || 0 : 0,
            stockouts: stockoutsKey ? parseInt(row[stockoutsKey], 10) || 0 : 0,
            returnsAmount: returns,
            customerRating: customerRatingKey ? parseFloat(row[customerRatingKey]) || 0 : 0,
            marketingSpend: marketingSpendKey ? parseFloat(row[marketingSpendKey]) || 0 : 0
          });
        });

        if (normalized.length === 0) {
          throw new Error("No rows could be parsed. Ensure your spreadsheet contains non-empty week_start_date values.");
        }

        onWeeklySalesLoaded(normalized);
        setSalesStatus({
          type: "success",
          message: `Successfully loaded ${normalized.length} weekly segment ledger records (dropped ${jsonData.length - normalized.length} rows with missing or invalid keys/dates).`
        });
      } catch (err: any) {
        setSalesStatus({
          type: "error",
          message: err.message || "Failed to parse Weekly Sales spreadsheet."
        });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDrag = (e: React.DragEvent, type: "store" | "sales") => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      if (type === "store") setDragActiveStore(true);
      else setDragActiveSales(true);
    } else if (e.type === "dragleave") {
      if (type === "store") setDragActiveStore(false);
      else setDragActiveSales(false);
    }
  };

  const handleDrop = (e: React.DragEvent, type: "store" | "sales") => {
    e.preventDefault();
    e.stopPropagation();
    if (type === "store") {
      setDragActiveStore(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleStoreMasterFile(e.dataTransfer.files[0]);
      }
    } else {
      setDragActiveSales(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleWeeklySalesFile(e.dataTransfer.files[0]);
      }
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
      <div className="lg:col-span-5 flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600 animate-pulse" />
            Retail Ledger Ingestion
          </h2>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            Upload your corporate sheets to run analytics calculations.
            Our high-precision pipeline normalizes column headers automatically.
          </p>

          <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-col gap-2">
            <span className="text-xs font-semibold text-slate-700 tracking-wider uppercase">Download Schema Blueprints</span>
            <div className="flex gap-2">
              <button
                onClick={downloadStoreMasterTemplate}
                id="btn-download-sm-tpl"
                className="flex-1 py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                Store Master Tpl
              </button>
              <button
                onClick={downloadWeeklySalesTemplate}
                id="btn-download-ws-tpl"
                className="flex-1 py-1.5 px-3 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 shadow-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                Weekly Sales Tpl
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex flex-col">
            <span className="text-xs text-slate-400">Ledger Data Status</span>
            <div className="flex items-center gap-2 mt-1">
              <div className={`w-2.5 h-2.5 rounded-full ${isUsingSample ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              <span className="text-sm font-semibold text-slate-700">
                {isUsingSample ? "Active Playroom (Sample)" : "Custom Corporate Load"}
              </span>
            </div>
          </div>

          <button
            onClick={onResetToSample}
            id="btn-reset-sample"
            disabled={isUsingSample}
            className={`py-1.5 px-3.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              isUsingSample
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed"
                : "bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 shadow-xs"
            }`}
          >
            Activate Playroom Data
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Store Master Dropzone */}
        <div className="flex flex-col h-full justify-between">
          <span className="text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider block">1. Store Master file (.xlsx)</span>
          <div
            onDragEnter={(e) => handleDrag(e, "store")}
            onDragOver={(e) => handleDrag(e, "store")}
            onDragLeave={(e) => handleDrag(e, "store")}
            onDrop={(e) => handleDrop(e, "store")}
            onClick={() => storeInputRef.current?.click()}
            className={`flex-1 border-2 border-dashed rounded-xl p-5 flex flex-col justify-center items-center text-center cursor-pointer transition-all duration-200 ${
              dragActiveStore 
                ? "border-emerald-500 bg-emerald-50/40" 
                : storeStatus.type === "success"
                ? "border-emerald-200 bg-emerald-50/10 hover:border-emerald-300"
                : "border-slate-200 hover:border-slate-300 bg-slate-50/30"
            }`}
          >
            <input
              ref={storeInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleStoreMasterFile(e.target.files[0]);
                }
              }}
            />
            {storeStatus.type === "success" ? (
              <CheckCircle className="w-8 h-8 text-emerald-600 mb-2" />
            ) : (
              <Upload className="w-8 h-8 text-slate-400 mb-2" />
            )}
            <span className="text-xs font-semibold text-slate-700">
              {storeStatus.type === "success" ? "Store Master Replaced" : "Drag & Drop or Click"}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 max-w-[160px]">
              {storeStatus.type === "success" ? "Click to swap in a new sheet" : "Expected headers: store_id, store_name, region, city, store_format"}
            </span>
          </div>

          <div className="mt-2.5">
            {storeStatus.type === "success" && (
              <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-lg text-xs leading-5 flex items-start gap-2 border border-emerald-100">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{storeStatus.message} <strong>({storesCount} stores)</strong></span>
              </div>
            )}
            {storeStatus.type === "error" && (
              <div className="p-2.5 bg-rose-50 text-rose-800 rounded-lg text-xs leading-5 flex items-start gap-2 border border-rose-100">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{storeStatus.message}</span>
              </div>
            )}
            {storeStatus.type === "none" && (
              <div className="p-2 bg-slate-50 text-slate-500 rounded-lg text-[11px] text-center border border-slate-100">
                {isUsingSample ? `Sample Loaded (${storesCount} stores)` : "Ready for custom store data"}
              </div>
            )}
          </div>
        </div>

        {/* Weekly Sales Dropzone */}
        <div className="flex flex-col h-full justify-between">
          <span className="text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wider block">2. Retail Weekly Sales (.xlsx)</span>
          <div
            onDragEnter={(e) => handleDrag(e, "sales")}
            onDragOver={(e) => handleDrag(e, "sales")}
            onDragLeave={(e) => handleDrag(e, "sales")}
            onDrop={(e) => handleDrop(e, "sales")}
            onClick={() => salesInputRef.current?.click()}
            className={`flex-1 border-2 border-dashed rounded-xl p-5 flex flex-col justify-center items-center text-center cursor-pointer transition-all duration-200 ${
              dragActiveSales 
                ? "border-emerald-500 bg-emerald-50/40" 
                : salesStatus.type === "success"
                ? "border-emerald-200 bg-emerald-50/10 hover:border-emerald-300"
                : "border-slate-200 hover:border-slate-300 bg-slate-50/30"
            }`}
          >
            <input
              ref={salesInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleWeeklySalesFile(e.target.files[0]);
                }
              }}
            />
            {salesStatus.type === "success" ? (
              <CheckCircle className="w-8 h-8 text-emerald-600 mb-2" />
            ) : (
              <Upload className="w-8 h-8 text-slate-400 mb-2" />
            )}
            <span className="text-xs font-semibold text-slate-700">
              {salesStatus.type === "success" ? "Sales Ledger Replaced" : "Drag & Drop or Click"}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 max-w-[160px]">
              {salesStatus.type === "success" ? "Click to swap in a new sheet" : "Expected: week_start_date, region, store_id, etc. (19 custom columns)"}
            </span>
          </div>

          <div className="mt-2.5">
            {salesStatus.type === "success" && (
              <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-lg text-xs leading-5 flex items-start gap-2 border border-emerald-100">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{salesStatus.message} <strong>({salesCount} rows)</strong></span>
              </div>
            )}
            {salesStatus.type === "error" && (
              <div className="p-2.5 bg-rose-50 text-rose-800 rounded-lg text-xs leading-5 flex items-start gap-2 border border-rose-100">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{salesStatus.message}</span>
              </div>
            )}
            {salesStatus.type === "none" && (
              <div className="p-2 bg-slate-50 text-slate-500 rounded-lg text-[11px] text-center border border-slate-100">
                {isUsingSample ? `Sample Loaded (${salesCount} data rows)` : "Ready for custom sales data"}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
