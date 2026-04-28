-- ARA Platform — Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────
-- pharma_companies
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pharma_companies (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  code            TEXT NOT NULL UNIQUE,
  email           TEXT NOT NULL,
  active          BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- customers
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  customer_type   TEXT NOT NULL CHECK (customer_type IN ('Hospital','Pharmacy')),
  email           TEXT NOT NULL,
  territory       TEXT,
  active          BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- users (extends auth.users)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                  UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username            TEXT NOT NULL UNIQUE,
  full_name           TEXT NOT NULL,
  role                TEXT NOT NULL CHECK (role IN ('ara_admin','pharma_admin','rep','customer_admin')),
  pharma_company_id   UUID REFERENCES pharma_companies(id),
  primary_customer_id UUID REFERENCES customers(id),
  active              BOOLEAN DEFAULT true,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- products
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id          TEXT NOT NULL UNIQUE,
  brand_name          TEXT NOT NULL,
  generic_name        TEXT NOT NULL,
  strength            TEXT NOT NULL,
  dosage_form         TEXT NOT NULL CHECK (dosage_form IN ('Tablets','Capsules','Vial','Injection','Syrup')),
  pharma_company_id   UUID NOT NULL REFERENCES pharma_companies(id),
  low_stock_threshold INTEGER NOT NULL DEFAULT 20,
  active              BOOLEAN DEFAULT true,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- locations
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS locations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  location_name   TEXT NOT NULL,
  code            TEXT,
  active          BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, location_name)
);

-- ─────────────────────────────────────────────
-- customer_skus
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customer_skus (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id         UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  product_id          UUID NOT NULL REFERENCES products(id),
  external_sku_code   TEXT NOT NULL,
  external_sku_name   TEXT NOT NULL,
  mapping_status      TEXT DEFAULT 'mapped' CHECK (mapping_status IN ('mapped','needs_review','manual')),
  active              BOOLEAN DEFAULT true,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, external_sku_code)
);

-- ─────────────────────────────────────────────
-- inventory_snapshots
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory_snapshots (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_sku_id UUID NOT NULL REFERENCES customer_skus(id),
  location_id     UUID NOT NULL REFERENCES locations(id),
  quantity        INTEGER NOT NULL DEFAULT 0,
  stock_status    TEXT NOT NULL CHECK (stock_status IN ('available','low_stock','out_of_stock')),
  creation_time   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  stale           BOOLEAN DEFAULT false,
  active          BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- authorized_reps
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS authorized_reps (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  granted_by  UUID REFERENCES users(id),
  active      BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, user_id)
);

-- ─────────────────────────────────────────────
-- staging_inventory
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS staging_inventory (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id         UUID NOT NULL REFERENCES customers(id),
  external_sku_code   TEXT NOT NULL,
  external_sku_name   TEXT,
  location_name       TEXT NOT NULL,
  quantity            INTEGER,
  stock_status        TEXT,
  creation_time       TEXT,
  active              TEXT,
  is_new              BOOLEAN DEFAULT true,
  processed           BOOLEAN DEFAULT false,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- integrations
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS integrations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID NOT NULL REFERENCES customers(id),
  source_type     TEXT DEFAULT 'csv',
  status          TEXT DEFAULT 'active',
  last_sync       TIMESTAMPTZ,
  error_message   TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- alerts
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alerts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_sku_id UUID NOT NULL REFERENCES customer_skus(id),
  location_id     UUID NOT NULL REFERENCES locations(id),
  alert_type      TEXT NOT NULL CHECK (alert_type IN ('low_stock','out_of_stock')),
  quantity        INTEGER,
  resolved        BOOLEAN DEFAULT false,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
