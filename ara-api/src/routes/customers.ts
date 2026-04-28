import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireAdmin, requireAdminOrCustomerAdmin } from '../middleware/auth';
import { createUserClient, supabaseAdmin } from '../db/supabase';
import { AuthRequest } from '../types';

const router = Router();

const CustomerSchema = z.object({
  name: z.string().min(1),
  customer_type: z.enum(['Hospital', 'Pharmacy']),
  email: z.string().email(),
  territory: z.string().optional(),
});

const LocationSchema = z.object({
  location_name: z.string().min(1),
  code: z.string().optional(),
});

const RepSchema = z.object({
  user_id: z.string().uuid(),
});

// GET /customers
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { data, error } = await client
    .from('customers')
    .select('*')
    .eq('active', true)
    .order('name');

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// GET /customers/:id
router.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { data, error } = await client
    .from('customers')
    .select('*')
    .eq('id', req.params.id)
    .single();

  if (error) return res.status(404).json({ error: 'Customer not found' });
  res.json({ data });
});

// POST /customers
router.post('/', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = CustomerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { data, error } = await supabaseAdmin.from('customers').insert(parsed.data).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data });
});

// PUT /customers/:id
router.put('/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = CustomerSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { data, error } = await supabaseAdmin
    .from('customers').update(parsed.data).eq('id', req.params.id).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json({ data });
});

// GET /customers/:id/locations
router.get('/:id/locations', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { data, error } = await client
    .from('locations')
    .select('*')
    .eq('customer_id', req.params.id)
    .eq('active', true)
    .order('location_name');

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// POST /customers/:id/locations
router.post('/:id/locations', requireAuth, requireAdminOrCustomerAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = LocationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  if (req.user!.role === 'customer_admin' && req.user!.primary_customer_id !== req.params.id) {
    return res.status(403).json({ error: 'Cannot add locations to another customer' });
  }

  const { data, error } = await supabaseAdmin
    .from('locations')
    .insert({ ...parsed.data, customer_id: req.params.id })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data });
});

// GET /customers/:id/skus
router.get('/:id/skus', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { data, error } = await client
    .from('customer_skus')
    .select('*, products(brand_name, generic_name, product_id)')
    .eq('customer_id', req.params.id)
    .eq('active', true)
    .order('external_sku_name');

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// POST /customers/:id/skus/bulk
router.post('/:id/skus/bulk', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const { skus } = req.body;
  if (!Array.isArray(skus) || skus.length === 0) {
    return res.status(400).json({ error: 'skus array is required' });
  }

  // Resolve customer names and product codes to UUIDs
  const customerId = req.params.id;
  const rows = skus.map((s: {
    externalSkuCode: string;
    externalSkuName: string;
    araProductCode: string;
    active?: boolean;
    mappingStatus?: string;
  }) => ({
    customer_id: customerId,
    external_sku_code: s.externalSkuCode,
    external_sku_name: s.externalSkuName,
    mapping_status: s.mappingStatus ?? 'mapped',
    active: s.active !== false,
    // product_id resolved below
    _ara_product_code: s.araProductCode,
  }));

  // Fetch all referenced products in one query
  const productCodes = [...new Set(rows.map(r => r._ara_product_code))];
  const { data: products, error: pErr } = await supabaseAdmin
    .from('products')
    .select('id, product_id')
    .in('product_id', productCodes);

  if (pErr) return res.status(500).json({ error: pErr.message });

  const productMap = new Map(products?.map(p => [p.product_id, p.id]) ?? []);
  const resolved = rows.map(({ _ara_product_code, ...rest }) => ({
    ...rest,
    product_id: productMap.get(_ara_product_code) ?? null,
  }));

  const invalid = resolved.filter(r => !r.product_id);
  if (invalid.length > 0) {
    return res.status(400).json({
      error: 'Some product codes could not be resolved',
      unresolved: invalid.map(r => r.external_sku_code),
    });
  }

  const { data, error } = await supabaseAdmin
    .from('customer_skus')
    .upsert(resolved, { onConflict: 'customer_id,external_sku_code' })
    .select();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data, count: data.length });
});

// GET /customers/:id/reps
router.get('/:id/reps', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { data, error } = await client
    .from('authorized_reps')
    .select('*, users(id, full_name, username, role)')
    .eq('customer_id', req.params.id)
    .eq('active', true);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// POST /customers/:id/reps
router.post('/:id/reps', requireAuth, requireAdminOrCustomerAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = RepSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  if (req.user!.role === 'customer_admin' && req.user!.primary_customer_id !== req.params.id) {
    return res.status(403).json({ error: 'Cannot manage reps for another customer' });
  }

  const { data, error } = await supabaseAdmin
    .from('authorized_reps')
    .insert({
      customer_id: req.params.id,
      user_id: parsed.data.user_id,
      granted_by: req.user!.id,
    })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data });
});

// DELETE /customers/:id/reps/:repId
router.delete('/:id/reps/:repId', requireAuth, requireAdminOrCustomerAdmin, async (req: AuthRequest, res: Response) => {
  if (req.user!.role === 'customer_admin' && req.user!.primary_customer_id !== req.params.id) {
    return res.status(403).json({ error: 'Cannot manage reps for another customer' });
  }

  const { error } = await supabaseAdmin
    .from('authorized_reps')
    .update({ active: false })
    .eq('customer_id', req.params.id)
    .eq('user_id', req.params.repId);

  if (error) return res.status(400).json({ error: error.message });
  res.json({ message: 'Rep access revoked' });
});

export default router;
