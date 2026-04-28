import { supabaseAdmin } from '../db/supabase';

const BATCH_SIZE = 100;

export type ProcessResult = {
  processed: number;
  failed: number;
  errors: Array<{ staging_id: string; error: string }>;
};

function calculateStockStatus(
  quantity: number,
  lowStockThreshold: number
): 'available' | 'low_stock' | 'out_of_stock' {
  if (quantity === 0) return 'out_of_stock';
  if (quantity <= lowStockThreshold) return 'low_stock';
  return 'available';
}

export async function processStagingRecords(customerId: string): Promise<ProcessResult> {
  const result: ProcessResult = { processed: 0, failed: 0, errors: [] };

  // Fetch unprocessed staging records in batches
  let offset = 0;
  while (true) {
    const { data: stagingRows, error: fetchErr } = await supabaseAdmin
      .from('staging_inventory')
      .select('*')
      .eq('customer_id', customerId)
      .eq('processed', false)
      .range(offset, offset + BATCH_SIZE - 1);

    if (fetchErr) throw new Error(`Failed to fetch staging records: ${fetchErr.message}`);
    if (!stagingRows || stagingRows.length === 0) break;

    for (const row of stagingRows) {
      try {
        await processOneRow(row);
        result.processed++;
      } catch (err) {
        result.failed++;
        result.errors.push({ staging_id: row.id, error: (err as Error).message });

        // Mark staging row as processed even on failure to avoid infinite loops
        await supabaseAdmin
          .from('staging_inventory')
          .update({ processed: true })
          .eq('id', row.id);
      }
    }

    offset += stagingRows.length;
    if (stagingRows.length < BATCH_SIZE) break;
  }

  // Update integration record
  await supabaseAdmin
    .from('integrations')
    .update({
      last_sync: new Date().toISOString(),
      status: result.failed === 0 ? 'success' : 'partial_failure',
      error_message: result.errors.length > 0 ? JSON.stringify(result.errors.slice(0, 5)) : null,
    })
    .eq('customer_id', customerId);

  // Run alert check after processing
  await generateAlerts(customerId);

  return result;
}

async function processOneRow(row: {
  id: string;
  customer_id: string;
  external_sku_code: string;
  location_name: string;
  quantity: number | null;
}) {
  // Resolve customer_sku
  const { data: sku, error: skuErr } = await supabaseAdmin
    .from('customer_skus')
    .select('id, product_id, products(low_stock_threshold)')
    .eq('customer_id', row.customer_id)
    .eq('external_sku_code', row.external_sku_code)
    .eq('active', true)
    .single();

  if (skuErr || !sku) {
    throw new Error(`No SKU mapping for code: ${row.external_sku_code}`);
  }

  // Resolve location
  const { data: location, error: locErr } = await supabaseAdmin
    .from('locations')
    .select('id')
    .eq('customer_id', row.customer_id)
    .eq('location_name', row.location_name)
    .eq('active', true)
    .single();

  if (locErr || !location) {
    throw new Error(`No location found: ${row.location_name}`);
  }

  const quantity = row.quantity ?? 0;
  const product = sku.products as unknown as { low_stock_threshold: number } | null;
  const threshold = product?.low_stock_threshold ?? 20;
  const stockStatus = calculateStockStatus(quantity, threshold);

  // Insert snapshot — trigger will mark previous stale
  const { error: insertErr } = await supabaseAdmin
    .from('inventory_snapshots')
    .insert({
      customer_sku_id: sku.id,
      location_id: location.id,
      quantity,
      stock_status: stockStatus,
      creation_time: new Date().toISOString(),
    });

  if (insertErr) throw new Error(`Failed to insert snapshot: ${insertErr.message}`);

  // Mark staging row processed
  await supabaseAdmin
    .from('staging_inventory')
    .update({ processed: true })
    .eq('id', row.id);
}

async function generateAlerts(customerId: string) {
  // Get all fresh snapshots with low/out stock for this customer
  const { data: snapshots } = await supabaseAdmin
    .from('inventory_snapshots')
    .select('id, customer_sku_id, location_id, quantity, stock_status, customer_skus!inner(customer_id)')
    .eq('stale', false)
    .in('stock_status', ['low_stock', 'out_of_stock'])
    .eq('customer_skus.customer_id', customerId);

  if (!snapshots) return;

  for (const snap of snapshots) {
    const alertType = snap.stock_status as 'low_stock' | 'out_of_stock';

    // Check for existing unresolved alert
    const { data: existing } = await supabaseAdmin
      .from('alerts')
      .select('id, quantity')
      .eq('customer_sku_id', snap.customer_sku_id)
      .eq('location_id', snap.location_id)
      .eq('resolved', false)
      .single();

    if (!existing) {
      await supabaseAdmin.from('alerts').insert({
        customer_sku_id: snap.customer_sku_id,
        location_id: snap.location_id,
        alert_type: alertType,
        quantity: snap.quantity,
      });
    } else if (existing.quantity !== snap.quantity) {
      await supabaseAdmin
        .from('alerts')
        .update({ quantity: snap.quantity, alert_type: alertType })
        .eq('id', existing.id);
    }
  }
}
