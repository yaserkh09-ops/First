-- ARA Platform — Seed Data (Phase 2 test data)
-- 3 pharma companies, 30 products, 3 customers, 9 locations, 90 SKU mappings

-- ─────────────────────────────────────────────
-- Pharma Companies
-- ─────────────────────────────────────────────
INSERT INTO pharma_companies (id, name, code, email) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Pfizer',    'PFZ', 'admin@pfizer.com'),
  ('22222222-2222-2222-2222-222222222222', 'Novartis',  'NOV', 'admin@novartis.com'),
  ('33333333-3333-3333-3333-333333333333', 'Roche',     'RCH', 'admin@roche.com')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- Customers
-- ─────────────────────────────────────────────
INSERT INTO customers (id, name, customer_type, email, territory) VALUES
  ('aaaa0001-0000-0000-0000-000000000001', 'Habib Sahafa Hospital',    'Hospital', 'pharmacy@habibsahafa.sa',  'Riyadh'),
  ('aaaa0001-0000-0000-0000-000000000002', 'Dallah Namar Medical',     'Hospital', 'pharmacy@dallahnamar.sa',  'Riyadh'),
  ('aaaa0001-0000-0000-0000-000000000003', 'Salam Pharmacy Chain',     'Pharmacy', 'orders@salampharmacy.sa',  'Jeddah')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- Locations (3 per customer = 9 total)
-- ─────────────────────────────────────────────
INSERT INTO locations (customer_id, location_name, code) VALUES
  ('aaaa0001-0000-0000-0000-000000000001', 'Main Pharmacy',     'HSH-PH01'),
  ('aaaa0001-0000-0000-0000-000000000001', 'ICU Store',         'HSH-ICU1'),
  ('aaaa0001-0000-0000-0000-000000000001', 'Outpatient Clinic', 'HSH-OPC1'),
  ('aaaa0001-0000-0000-0000-000000000002', 'Central Pharmacy',  'DNM-PH01'),
  ('aaaa0001-0000-0000-0000-000000000002', 'Surgical Ward',     'DNM-SWD1'),
  ('aaaa0001-0000-0000-0000-000000000002', 'Emergency Store',   'DNM-EMG1'),
  ('aaaa0001-0000-0000-0000-000000000003', 'Riyadh Branch',     'SPC-RYD1'),
  ('aaaa0001-0000-0000-0000-000000000003', 'Jeddah Branch',     'SPC-JED1'),
  ('aaaa0001-0000-0000-0000-000000000003', 'Dammam Branch',     'SPC-DMM1')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- Products — 10 per company = 30 total
-- ─────────────────────────────────────────────

-- Pfizer
INSERT INTO products (product_id, brand_name, generic_name, strength, dosage_form, pharma_company_id, low_stock_threshold) VALUES
  ('ARA-PFZ-001', 'Lipitor',    'Atorvastatin',    '20mg',  'Tablets',  '11111111-1111-1111-1111-111111111111', 20),
  ('ARA-PFZ-002', 'Norvasc',    'Amlodipine',      '5mg',   'Tablets',  '11111111-1111-1111-1111-111111111111', 15),
  ('ARA-PFZ-003', 'Zithromax',  'Azithromycin',    '500mg', 'Tablets',  '11111111-1111-1111-1111-111111111111', 25),
  ('ARA-PFZ-004', 'Diflucan',   'Fluconazole',     '150mg', 'Capsules', '11111111-1111-1111-1111-111111111111', 10),
  ('ARA-PFZ-005', 'Zoloft',     'Sertraline',      '50mg',  'Tablets',  '11111111-1111-1111-1111-111111111111', 20),
  ('ARA-PFZ-006', 'Viagra',     'Sildenafil',      '100mg', 'Tablets',  '11111111-1111-1111-1111-111111111111', 10),
  ('ARA-PFZ-007', 'Xanax',      'Alprazolam',      '0.5mg', 'Tablets',  '11111111-1111-1111-1111-111111111111', 15),
  ('ARA-PFZ-008', 'Celebrex',   'Celecoxib',       '200mg', 'Capsules', '11111111-1111-1111-1111-111111111111', 20),
  ('ARA-PFZ-009', 'Fragmin',    'Dalteparin',      '5000U', 'Injection','11111111-1111-1111-1111-111111111111', 30),
  ('ARA-PFZ-010', 'Medrol',     'Methylprednisolone','16mg','Tablets',  '11111111-1111-1111-1111-111111111111', 20)
ON CONFLICT DO NOTHING;

-- Novartis
INSERT INTO products (product_id, brand_name, generic_name, strength, dosage_form, pharma_company_id, low_stock_threshold) VALUES
  ('ARA-NOV-001', 'Diovan',     'Valsartan',       '80mg',  'Tablets',  '22222222-2222-2222-2222-222222222222', 20),
  ('ARA-NOV-002', 'Gleevec',    'Imatinib',        '400mg', 'Tablets',  '22222222-2222-2222-2222-222222222222', 10),
  ('ARA-NOV-003', 'Zometa',     'Zoledronic Acid', '4mg',   'Vial',     '22222222-2222-2222-2222-222222222222', 15),
  ('ARA-NOV-004', 'Voltaren',   'Diclofenac',      '50mg',  'Tablets',  '22222222-2222-2222-2222-222222222222', 25),
  ('ARA-NOV-005', 'Lamisil',    'Terbinafine',     '250mg', 'Tablets',  '22222222-2222-2222-2222-222222222222', 20),
  ('ARA-NOV-006', 'Clozaril',   'Clozapine',       '100mg', 'Tablets',  '22222222-2222-2222-2222-222222222222', 15),
  ('ARA-NOV-007', 'Ritalin',    'Methylphenidate', '10mg',  'Tablets',  '22222222-2222-2222-2222-222222222222', 20),
  ('ARA-NOV-008', 'Sandostatin','Octreotide',      '0.1mg', 'Injection','22222222-2222-2222-2222-222222222222', 10),
  ('ARA-NOV-009', 'Aredia',     'Pamidronate',     '90mg',  'Vial',     '22222222-2222-2222-2222-222222222222', 12),
  ('ARA-NOV-010', 'Tegretol',   'Carbamazepine',   '200mg', 'Tablets',  '22222222-2222-2222-2222-222222222222', 20)
ON CONFLICT DO NOTHING;

-- Roche
INSERT INTO products (product_id, brand_name, generic_name, strength, dosage_form, pharma_company_id, low_stock_threshold) VALUES
  ('ARA-RCH-001', 'Herceptin',  'Trastuzumab',     '440mg', 'Vial',     '33333333-3333-3333-3333-333333333333', 5),
  ('ARA-RCH-002', 'Avastin',    'Bevacizumab',     '400mg', 'Vial',     '33333333-3333-3333-3333-333333333333', 5),
  ('ARA-RCH-003', 'Tamiflu',    'Oseltamivir',     '75mg',  'Capsules', '33333333-3333-3333-3333-333333333333', 30),
  ('ARA-RCH-004', 'Xeloda',     'Capecitabine',    '500mg', 'Tablets',  '33333333-3333-3333-3333-333333333333', 15),
  ('ARA-RCH-005', 'Bonviva',    'Ibandronate',     '150mg', 'Tablets',  '33333333-3333-3333-3333-333333333333', 10),
  ('ARA-RCH-006', 'Mabthera',   'Rituximab',       '500mg', 'Vial',     '33333333-3333-3333-3333-333333333333', 5),
  ('ARA-RCH-007', 'Valcyte',    'Valganciclovir',  '450mg', 'Tablets',  '33333333-3333-3333-3333-333333333333', 10),
  ('ARA-RCH-008', 'Perjeta',    'Pertuzumab',      '420mg', 'Vial',     '33333333-3333-3333-3333-333333333333', 5),
  ('ARA-RCH-009', 'Kadcyla',    'Ado-Trastuzumab', '100mg', 'Vial',     '33333333-3333-3333-3333-333333333333', 5),
  ('ARA-RCH-010', 'Zelboraf',   'Vemurafenib',     '240mg', 'Tablets',  '33333333-3333-3333-3333-333333333333', 10)
ON CONFLICT DO NOTHING;
