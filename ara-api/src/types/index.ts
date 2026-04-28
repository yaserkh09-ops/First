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

export interface PharmaCompany {
  id: string;
  name: string;
  code: string;
  email: string;
  active: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  product_id: string;
  brand_name: string;
  generic_name: string;
  strength: string;
  dosage_form: 'Tablets' | 'Capsules' | 'Vial' | 'Injection' | 'Syrup';
  pharma_company_id: string;
  low_stock_threshold: number;
  active: boolean;
  created_at: string;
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

export interface Location {
  id: string;
  customer_id: string;
  location_name: string;
  code: string | null;
  active: boolean;
  created_at: string;
}

export interface CustomerSKU {
  id: string;
  customer_id: string;
  product_id: string;
  external_sku_code: string;
  external_sku_name: string;
  mapping_status: 'mapped' | 'needs_review' | 'manual';
  active: boolean;
  created_at: string;
}

export interface InventorySnapshot {
  id: string;
  customer_sku_id: string;
  location_id: string;
  quantity: number;
  stock_status: 'available' | 'low_stock' | 'out_of_stock';
  creation_time: string;
  stale: boolean;
  active: boolean;
  created_at: string;
}

export interface Alert {
  id: string;
  customer_sku_id: string;
  location_id: string;
  alert_type: 'low_stock' | 'out_of_stock';
  quantity: number | null;
  resolved: boolean;
  created_at: string;
}

export interface StagingInventory {
  id: string;
  customer_id: string;
  external_sku_code: string;
  external_sku_name: string | null;
  location_name: string;
  quantity: number | null;
  stock_status: string | null;
  creation_time: string | null;
  active: string | null;
  is_new: boolean;
  processed: boolean;
  created_at: string;
}

// Express request augmentation
import { Request } from 'express';

export interface AuthRequest extends Request {
  user?: ARAUser;
  supabaseToken?: string;
}
