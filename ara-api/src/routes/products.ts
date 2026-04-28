import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireAdmin, requireAdminOrPharmaAdmin } from '../middleware/auth';
import { createUserClient, supabaseAdmin } from '../db/supabase';
import { AuthRequest } from '../types';

const router = Router();

const ProductSchema = z.object({
  product_id: z.string().min(1),
  brand_name: z.string().min(1),
  generic_name: z.string().min(1),
  strength: z.string().min(1),
  dosage_form: z.enum(['Tablets', 'Capsules', 'Vial', 'Injection', 'Syrup']),
  pharma_company_id: z.string().uuid(),
  low_stock_threshold: z.number().int().positive().default(20),
});

// GET /products
router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { data, error } = await client
    .from('products')
    .select('*, pharma_companies(name, code)')
    .eq('active', true)
    .order('brand_name');

  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// GET /products/:id
router.get('/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const client = createUserClient(req.supabaseToken!);
  const { data, error } = await client
    .from('products')
    .select('*, pharma_companies(name, code)')
    .eq('id', req.params.id)
    .single();

  if (error) return res.status(404).json({ error: 'Product not found' });
  res.json({ data });
});

// POST /products
router.post('/', requireAuth, requireAdminOrPharmaAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = ProductSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const payload = parsed.data;

  // Pharma admin can only create products for their own company
  if (req.user!.role === 'pharma_admin') {
    if (payload.pharma_company_id !== req.user!.pharma_company_id) {
      return res.status(403).json({ error: 'Cannot create products for another company' });
    }
  }

  const { data, error } = await supabaseAdmin.from('products').insert(payload).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data });
});

// PUT /products/:id
router.put('/:id', requireAuth, requireAdminOrPharmaAdmin, async (req: AuthRequest, res: Response) => {
  const parsed = ProductSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  // Verify ownership for pharma admin
  if (req.user!.role === 'pharma_admin') {
    const { data: existing } = await supabaseAdmin
      .from('products').select('pharma_company_id').eq('id', req.params.id).single();
    if (existing?.pharma_company_id !== req.user!.pharma_company_id) {
      return res.status(403).json({ error: 'Cannot modify another company\'s products' });
    }
  }

  const { data, error } = await supabaseAdmin
    .from('products').update(parsed.data).eq('id', req.params.id).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json({ data });
});

// DELETE /products/:id — soft delete
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthRequest, res: Response) => {
  const { error } = await supabaseAdmin
    .from('products').update({ active: false }).eq('id', req.params.id);
  if (error) return res.status(400).json({ error: error.message });
  res.json({ message: 'Product deactivated' });
});

// POST /products/bulk — CSV bulk create
router.post('/bulk', requireAuth, requireAdminOrPharmaAdmin, async (req: AuthRequest, res: Response) => {
  const { products } = req.body;
  if (!Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ error: 'products array is required' });
  }

  const validated = products.map((p: unknown) => ProductSchema.parse(p));

  if (req.user!.role === 'pharma_admin') {
    const invalid = validated.filter(p => p.pharma_company_id !== req.user!.pharma_company_id);
    if (invalid.length > 0) {
      return res.status(403).json({ error: 'Cannot create products for another company' });
    }
  }

  const { data, error } = await supabaseAdmin.from('products').insert(validated).select();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data, count: data.length });
});

export default router;
