export type Mode = 'ecommerce' | 'quick';

/** Known retailer ids. Live sources may also use "store:<slug>". */
export type RetailerId = string;

export type IntegrationStatus =
  | 'connected'
  | 'awaiting_credentials'
  | 'awaiting_approval'
  | 'unavailable'
  | 'error';

/**
 * live      = returned by a connected retailer API just now
 * observed  = a real, dated price record from a licensed open dataset
 * cached    = a previously retrieved price, kept with its timestamp
 * sample    = demo catalogue, never a real price
 * unavailable = the source did not return a price
 */
export type Provenance = 'live' | 'observed' | 'cached' | 'sample' | 'unavailable';

export type Availability = 'in_stock' | 'low_stock' | 'out_of_stock' | 'unknown';

export interface Product {
  id: string;
  name: string;
  brand: string;
  variant: string;
  category: string;
  mode: Mode;
  unit?: string;
  attributes: Record<string, string>;
  tags: string[];
  /** Stable key used for variant-safe matching. */
  matchKey: string;
  imageUrl?: string;
  source?: 'open-prices' | 'demo' | 'retailer';
}

export interface Offer {
  id: string;
  productId: string;
  retailerId: RetailerId;
  retailerName: string;
  price: number | null;
  mrp: number | null;
  discountPct: number | null;
  deliveryFee: number | null;
  platformFee: number | null;
  total: number | null;
  availability: Availability;
  etaMinutes: number | null;
  url: string | null;
  provenance: Provenance;
  retrievedAt: string;
  /** Date the price was observed at the store, when the source provides it. */
  observedOn?: string;
  note?: string;
}

export interface ProductResult {
  product: Product;
  offers: Offer[];
  best: Offer | null;
  lowestTotal: number | null;
  highestTotal: number | null;
}

export interface ProviderReport {
  retailerId: string;
  retailerName: string;
  status: IntegrationStatus;
  offers: number;
  error?: string;
}

export interface SearchResponse {
  query: string;
  mode: Mode;
  results: ProductResult[];
  providers: ProviderReport[];
  demoMode: boolean;
  liveMode: boolean;
  incomplete: boolean;
  notices: string[];
  generatedAt: string;
  totalProducts: number;
}

export interface HistoryPoint {
  t: string;
  price: number;
  retailerId: string;
}

export interface HistorySeries {
  productId: string;
  source: 'observed' | 'sample' | 'recorded';
  points: HistoryPoint[];
  note: string;
}

export interface BasketItem {
  productId: string;
  qty: number;
}

export interface BasketLine {
  productId: string;
  product: Product;
  qty: number;
  offers: Offer[];
}

export interface StorePlanLine {
  productId: string;
  name: string;
  variant: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  availability: Availability;
  url: string | null;
  provenance: Provenance;
}

export interface StorePlan {
  retailerId: string;
  retailerName: string;
  lines: StorePlanLine[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  total: number;
  etaMinutes: number | null;
  orders: 1;
  provenance: Provenance;
  complete: boolean;
  missing: string[];
  /** False when the source did not publish delivery or platform fees. */
  feesKnown: boolean;
}

export interface SplitPlan {
  orders: StorePlan[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  total: number;
  etaMinutes: number | null;
  orderCount: number;
  savingsVsOneStore: number;
  feesKnown: boolean;
}

export type Priority = 'cheapest' | 'fastest' | 'convenience' | 'balanced';

export interface OptimiseResponse {
  items: BasketItem[];
  lines: BasketLine[];
  oneStore: StorePlan | null;
  oneStoreOptions: StorePlan[];
  split: SplitPlan | null;
  recommended: { kind: 'one_store' | 'split' | 'none'; reason: string; total: number | null; plan: StorePlan | SplitPlan | null };
  priority: Priority;
  budget: number | null;
  withinBudget: boolean | null;
  generatedAt: string;
  notices: string[];
  demoMode: boolean;
}

export interface IntegrationInfo {
  retailerId: string;
  retailerName: string;
  mode: Mode;
  integrationType: string;
  status: IntegrationStatus;
  credentialsConfigured: boolean;
  envKeys: string[];
  lastRequestAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  notes: string;
  docsUrl: string;
}

export interface IntegrationsResponse {
  integrations: IntegrationInfo[];
  demoMode: boolean;
  live: { source: string; priceCount: number; storeCount: number; fetchedAt: string; error: string | null };
  generatedAt: string;
}
