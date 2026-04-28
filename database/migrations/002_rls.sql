-- ARA Platform — Row Level Security Policies
-- Run after 001_schema.sql

-- Enable RLS on all tables
ALTER TABLE pharma_companies    ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers           ENABLE ROW LEVEL SECURITY;
ALTER TABLE users               ENABLE ROW LEVEL SECURITY;
ALTER TABLE products            ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations           ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_skus       ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE authorized_reps     ENABLE ROW LEVEL SECURITY;
ALTER TABLE staging_inventory   ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations        ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts              ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────
-- Helper: role check
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_my_role() RETURNS TEXT AS $$
  SELECT role FROM users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_my_company_id() RETURNS UUID AS $$
  SELECT pharma_company_id FROM users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_my_customer_id() RETURNS UUID AS $$
  SELECT primary_customer_id FROM users WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ─────────────────────────────────────────────
-- pharma_companies
-- ─────────────────────────────────────────────
CREATE POLICY pharma_companies_select ON pharma_companies FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR id = get_my_company_id()
);

CREATE POLICY pharma_companies_insert ON pharma_companies FOR INSERT WITH CHECK (
  get_my_role() = 'ara_admin'
);

CREATE POLICY pharma_companies_update ON pharma_companies FOR UPDATE USING (
  get_my_role() = 'ara_admin'
);

-- ─────────────────────────────────────────────
-- users
-- ─────────────────────────────────────────────
CREATE POLICY users_select ON users FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR id = auth.uid()
  OR (get_my_role() = 'pharma_admin' AND pharma_company_id = get_my_company_id())
  OR (get_my_role() = 'customer_admin' AND primary_customer_id = get_my_customer_id())
);

CREATE POLICY users_insert ON users FOR INSERT WITH CHECK (
  get_my_role() = 'ara_admin'
);

CREATE POLICY users_update ON users FOR UPDATE USING (
  get_my_role() = 'ara_admin' OR id = auth.uid()
);

-- ─────────────────────────────────────────────
-- products
-- ─────────────────────────────────────────────
CREATE POLICY products_select ON products FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR pharma_company_id = get_my_company_id()
  OR id IN (
    SELECT cs.product_id FROM customer_skus cs
    JOIN users u ON u.primary_customer_id = cs.customer_id
    WHERE u.id = auth.uid()
  )
);

CREATE POLICY products_insert ON products FOR INSERT WITH CHECK (
  get_my_role() IN ('ara_admin','pharma_admin')
  AND (get_my_role() = 'ara_admin' OR pharma_company_id = get_my_company_id())
);

CREATE POLICY products_update ON products FOR UPDATE USING (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'pharma_admin' AND pharma_company_id = get_my_company_id())
);

CREATE POLICY products_delete ON products FOR DELETE USING (
  get_my_role() = 'ara_admin'
);

-- ─────────────────────────────────────────────
-- customers
-- ─────────────────────────────────────────────
CREATE POLICY customers_select ON customers FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR id = get_my_customer_id()
  OR id IN (
    SELECT customer_id FROM authorized_reps
    WHERE user_id = auth.uid() AND active = true
  )
  OR (
    get_my_role() IN ('pharma_admin','rep')
    AND id IN (
      SELECT ar.customer_id FROM authorized_reps ar
      JOIN users u ON u.id = ar.user_id
      WHERE u.pharma_company_id = get_my_company_id() AND ar.active = true
    )
  )
);

CREATE POLICY customers_insert ON customers FOR INSERT WITH CHECK (
  get_my_role() = 'ara_admin'
);

CREATE POLICY customers_update ON customers FOR UPDATE USING (
  get_my_role() = 'ara_admin'
);

-- ─────────────────────────────────────────────
-- locations
-- ─────────────────────────────────────────────
CREATE POLICY locations_select ON locations FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR customer_id = get_my_customer_id()
  OR customer_id IN (
    SELECT customer_id FROM authorized_reps
    WHERE user_id = auth.uid() AND active = true
  )
  OR (
    get_my_role() IN ('pharma_admin')
    AND customer_id IN (
      SELECT ar.customer_id FROM authorized_reps ar
      JOIN users u ON u.id = ar.user_id
      WHERE u.pharma_company_id = get_my_company_id()
    )
  )
);

CREATE POLICY locations_insert ON locations FOR INSERT WITH CHECK (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'customer_admin' AND customer_id = get_my_customer_id())
);

-- ─────────────────────────────────────────────
-- customer_skus
-- ─────────────────────────────────────────────
CREATE POLICY customer_skus_select ON customer_skus FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR customer_id = get_my_customer_id()
  OR (
    get_my_role() IN ('pharma_admin','rep')
    AND product_id IN (
      SELECT id FROM products WHERE pharma_company_id = get_my_company_id()
    )
    AND (
      get_my_role() = 'pharma_admin'
      OR customer_id IN (
        SELECT customer_id FROM authorized_reps WHERE user_id = auth.uid() AND active = true
      )
    )
  )
);

CREATE POLICY customer_skus_insert ON customer_skus FOR INSERT WITH CHECK (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'customer_admin' AND customer_id = get_my_customer_id())
);

-- ─────────────────────────────────────────────
-- inventory_snapshots
-- ─────────────────────────────────────────────
CREATE POLICY snapshots_select ON inventory_snapshots FOR SELECT USING (
  stale = false AND (
    get_my_role() = 'ara_admin'
    OR customer_sku_id IN (
      SELECT cs.id FROM customer_skus cs
      JOIN products p ON p.id = cs.product_id
      JOIN users u ON u.pharma_company_id = p.pharma_company_id
      JOIN authorized_reps ar ON ar.customer_id = cs.customer_id
      WHERE u.id = auth.uid() AND ar.user_id = auth.uid() AND ar.active = true
    )
    OR customer_sku_id IN (
      SELECT cs.id FROM customer_skus cs
      JOIN users u ON u.primary_customer_id = cs.customer_id
      WHERE u.id = auth.uid()
    )
  )
);

CREATE POLICY snapshots_insert ON inventory_snapshots FOR INSERT WITH CHECK (
  get_my_role() IN ('ara_admin','customer_admin')
);

-- ─────────────────────────────────────────────
-- authorized_reps
-- ─────────────────────────────────────────────
CREATE POLICY authorized_reps_select ON authorized_reps FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR user_id = auth.uid()
  OR customer_id = get_my_customer_id()
  OR (
    get_my_role() = 'pharma_admin'
    AND user_id IN (
      SELECT id FROM users WHERE pharma_company_id = get_my_company_id()
    )
  )
);

CREATE POLICY authorized_reps_insert ON authorized_reps FOR INSERT WITH CHECK (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'customer_admin' AND customer_id = get_my_customer_id())
);

CREATE POLICY authorized_reps_update ON authorized_reps FOR UPDATE USING (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'customer_admin' AND customer_id = get_my_customer_id())
);

-- ─────────────────────────────────────────────
-- staging_inventory
-- ─────────────────────────────────────────────
CREATE POLICY staging_select ON staging_inventory FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'customer_admin' AND customer_id = get_my_customer_id())
);

CREATE POLICY staging_insert ON staging_inventory FOR INSERT WITH CHECK (
  get_my_role() IN ('ara_admin','customer_admin')
);

CREATE POLICY staging_update ON staging_inventory FOR UPDATE USING (
  get_my_role() = 'ara_admin'
);

-- ─────────────────────────────────────────────
-- integrations
-- ─────────────────────────────────────────────
CREATE POLICY integrations_select ON integrations FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR customer_id = get_my_customer_id()
);

CREATE POLICY integrations_insert ON integrations FOR INSERT WITH CHECK (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'customer_admin' AND customer_id = get_my_customer_id())
);

CREATE POLICY integrations_update ON integrations FOR UPDATE USING (
  get_my_role() = 'ara_admin'
  OR (get_my_role() = 'customer_admin' AND customer_id = get_my_customer_id())
);

-- ─────────────────────────────────────────────
-- alerts
-- ─────────────────────────────────────────────
CREATE POLICY alerts_select ON alerts FOR SELECT USING (
  get_my_role() = 'ara_admin'
  OR customer_sku_id IN (
    SELECT cs.id FROM customer_skus cs
    JOIN products p ON p.id = cs.product_id
    WHERE p.pharma_company_id = get_my_company_id()
    AND (
      get_my_role() = 'pharma_admin'
      OR cs.customer_id IN (
        SELECT customer_id FROM authorized_reps WHERE user_id = auth.uid() AND active = true
      )
    )
  )
  OR customer_sku_id IN (
    SELECT cs.id FROM customer_skus cs WHERE cs.customer_id = get_my_customer_id()
  )
);
