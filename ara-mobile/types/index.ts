export type UserRole = 'ara_admin' | 'pharma_admin' | 'rep' | 'customer_admin';

export interface ARAUser {
  id: string;
  username: string;
  full_name: string;
  role: UserRole;
  pharma_company_id: string | null;
  primary_customer_id: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  customer_type: 'Hospital' | 'Pharmacy';
  email: string;
  territory: string | null;
  active: boolean;
  created_at: string;
}

export type StockStatus = 'available' | 'low_stock' | 'out_of_stock';

export interface InventorySnapshot {
  id: string;
  customer_sku_id: string;
  location_id: string;
  quantity: number;
  stock_status: StockStatus;
  creation_time: string;
  stale: boolean;
  created_at: string;
  customer_skus?: {
    external_sku_code: string;
    external_sku_name: string;
    customer_id: string;
    products?: {
      brand_name: string;
      generic_name: string;
      product_id: string;
      strength: string;
      pharma_companies?: { name: string; code: string };
    };
  };
  locations?: {
    location_name: string;
    code: string | null;
    customer_id: string;
    customers?: { name: string };
  };
}

export interface Alert {
  id: string;
  customer_sku_id: string;
  location_id: string;
  alert_type: 'low_stock' | 'out_of_stock';
  quantity: number | null;
  resolved: boolean;
  created_at: string;
  customer_skus?: {
    external_sku_name: string;
    customer_id: string;
    products?: { brand_name: string; product_id: string };
    customers?: { name: string };
  };
  locations?: { location_name: string };
}
