export interface StoreMaster {
  storeId: string;
  storeName: string;
  region: string;
  city: string;
  storeFormat: string;
}

export interface WeeklySales {
  weekStartDate: string;
  region: string;
  storeId: string;
  storeName: string;
  city: string;
  storeFormat: string;
  productCategory: string;
  footfall: number;
  transactions: number;
  unitsSold: number;
  grossSales: number;
  discountAmount: number;
  netSales: number;
  salesTarget: number;
  inventoryOnHand: number;
  stockouts: number;
  returnsAmount: number;
  customerRating: number;
  marketingSpend: number;
}

export interface MergedRetailRecord extends WeeklySales {
  // Can be identical as all dimensions are already natively stored in the new WeeklySales schema,
  // but keeping it as extension for compatibility.
}

export interface KPIStats {
  netSales: number;
  targetSales: number;
  achievementRate: number;
  atv: number; // Average Transaction Value = netSales / transactions
  returnSales: number;
  returnRate: number; // returnsAmount / netSales * 100
  discountAmount: number;
  discountRate: number; // discountAmount / netSales * 105
  footfall: number;
  unitsSold: number;
  customerRating: number;
}

export interface FilterState {
  weeks: string[];
  regions: string[];
  stores: string[];
  cities: string[];
  storeFormats: string[];
  productCategories: string[];
}

export interface ActiveFilters {
  week: string; // "All" or specific weekEndDate/weekStartDate
  region: string;
  storeId: string;
  city: string;
  storeFormat: string;
  productCategory: string;
}

