import { Router, Response } from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { requireAuth, requireAdminOrCustomerAdmin, requireAdminPharmaOrRep } from '../middleware/auth';
import { createUserClient, supabaseAdmin } from '../db/supabase';
import { processStagingRecords } from '../services/inventoryProcessor';
import { AuthRequest } from '../types';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  },
});

const REQUIRED_CSV_COLUMNS = ['external_sku_code', 'location_name', 'quantity'];

// GET /inventory — RLS-filtered snapshots
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { customer_id, status } = req.query;

  let query = client
    .from('inventory_snapshots')
    .select(`
      *,
      customer_skus(external_sku_code, external_sku_name, customer_id,
        products(brand_name, generic_name, product_id, strength, dosage_form,
          pharma_companies(name, code)
        )
      ),
      locations(location_name, code, customer_id,
        customers(name)
      )
    `)
    .eq('stale', false)
    .order('created_at', { ascending: false });

  if (customer_id) query = query.eq('locations.customer_id', customer_id as string);
  if (status) query = query.eq('stock_status', status as string);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// GET /inventory/summary — aggregated per product
router.get('/summary', requireAuth, requireAdminPharmaOrRep, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);

  const { data, error } = await client
    .from('inventory_snapshots')
    .select(`
      stock_status,
      quantity,
      customer_skus!inner(product_id,
        products!inner(brand_name, generic_name, pharma_company_id)
      )
    `)
    .eq('stale', false);

  if (error) return res.status(500).json({ error: error.message });

  // Group by product
  const summary = new Map<string, { brand_name: string; generic_name: string; available: number; low_stock: number; out_of_stock: number; total_quantity: number }>();

  for (const snap of data ?? []) {
    const sku = snap.customer_skus as unknown as { product_id: string; products: { brand_name: string; generic_name: string } };
    const key = sku.product_id;
    if (!summary.has(key)) {
      summary.set(key, { brand_name: sku.products.brand_name, generic_name: sku.products.generic_name, available: 0, low_stock: 0, out_of_stock: 0, total_quantity: 0 });
    }
    const entry = summary.get(key)!;
    entry[snap.stock_status as 'available' | 'low_stock' | 'out_of_stock']++;
    entry.total_quantity += snap.quantity;
  }

  res.json({ data: Object.fromEntries(summary) });
});

// GET /inventory/customer/:id
router.get('/customer/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);

  const { data, error } = await client
    .from('inventory_snapshots')
    .select(`
      *,
      customer_skus!inner(external_sku_code, external_sku_name, customer_id,
        products(brand_name, generic_name, product_id, strength, dosage_form)
      ),
      locations!inner(location_name, code, customer_id)
    `)
    .eq('stale', false)
    .eq('customer_skus.customer_id', req.params.id)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// GET /inventory/alerts
router.get('/alerts', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);

  const { data, error } = await client
    .from('alerts')
    .select(`
      *,
      customer_skus(external_sku_name, customer_id,
        products(brand_name, product_id),
        customers(name)
      ),
      locations(location_name)
    `)
    .eq('resolved', false)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// POST /inventory/upload — CSV upload into staging
router.post('/upload', requireAuth, requireAdminOrCustomerAdmin, upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) return res.status(400).json({ error: 'CSV file is required' });

  const { customer_id } = req.body;
  if (!customer_id) return res.status(400).json({ error: 'customer_id is required' });

  if (req.user!.role === 'customer_admin' && req.user!.primary_customer_id !== customer_id) {
    return res.status(403).json({ error: 'Cannot upload for another customer' });
  }

  let records: Record<string, string>[];
  try {
    records = parse(req.file.buffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
  } catch {
    return res.status(400).json({ error: 'Failed to parse CSV file' });
  }

  if (records.length === 0) return res.status(400).json({ error: 'CSV file is empty' });

  // Validate required columns
  const headers = Object.keys(records[0]);
  const missing = REQUIRED_CSV_COLUMNS.filter(col => !headers.includes(col));
  if (missing.length > 0) {
    return res.status(400).json({ error: `Missing required columns: ${missing.join(', ')}` });
  }

  const rows = records.map(r => ({
    customer_id,
    external_sku_code: r.external_sku_code,
    external_sku_name: r.external_sku_name ?? null,
    location_name: r.location_name,
    quantity: r.quantity ? parseInt(r.quantity, 10) : null,
    creation_time: r.creation_time ?? null,
    active: r.active ?? null,
    is_new: true,
    processed: false,
  }));

  const { error: insertErr } = await supabaseAdmin.from('staging_inventory').insert(rows);
  if (insertErr) return res.status(500).json({ error: insertErr.message });

  // Ensure integration record exists
  await supabaseAdmin
    .from('integrations')
    .upsert({ customer_id, source_type: 'csv', status: 'pending' }, { onConflict: 'customer_id' });

  res.status(201).json({ message: 'File uploaded to staging', rows: rows.length });
});

// POST /inventory/process — kick off batch processing
router.post('/process', requireAuth, requireAdminOrCustomerAdmin, async (req: AuthRequest, res: Response) => {
  const { customer_id } = req.body;
  if (!customer_id) return res.status(400).json({ error: 'customer_id is required' });

  if (req.user!.role === 'customer_admin' && req.user!.primary_customer_id !== customer_id) {
    return res.status(403).json({ error: 'Cannot process for another customer' });
  }

  try {
    const result = await processStagingRecords(customer_id);
    res.json({ message: 'Processing complete', ...result });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
