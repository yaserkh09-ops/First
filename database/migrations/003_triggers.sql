-- ARA Platform — Triggers & Functions

-- ─────────────────────────────────────────────
-- Stale flag trigger
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION mark_previous_snapshots_stale()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE inventory_snapshots
  SET stale = true
  WHERE customer_sku_id = NEW.customer_sku_id
    AND location_id     = NEW.location_id
    AND id             <> NEW.id
    AND stale           = false;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_mark_stale ON inventory_snapshots;
CREATE TRIGGER trigger_mark_stale
  AFTER INSERT ON inventory_snapshots
  FOR EACH ROW EXECUTE FUNCTION mark_previous_snapshots_stale();

-- ─────────────────────────────────────────────
-- Auto-update users.updated_at
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_users_updated_at ON users;
CREATE TRIGGER trigger_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────
-- Auto-create user profile on signup
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_new_auth_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO users (id, username, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'role', 'rep')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_auth_user();
