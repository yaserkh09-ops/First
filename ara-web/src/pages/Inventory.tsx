import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../api/inventory';
import { customersApi } from '../api/customers';
import { Table } from '../components/ui/Table';
import { StockStatusBadge } from '../components/ui/StockStatusBadge';
import { Card, CardHeader } from '../components/ui/Card';
import { InventorySnapshot } from '../types';

export function InventoryPage() {
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');

  const { data: snapshots = [], isLoading } = useQuery({
    queryKey: ['inventory', filterCustomer, filterStatus],
    queryFn: () => inventoryApi.list({
      customer_id: filterCustomer || undefined,
      status: filterStatus || undefined,
    }),
    refetchInterval: 30000,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersApi.list(),
  });

  const filtered = snapshots.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.customer_skus?.products?.brand_name?.toLowerCase().includes(q) ||
      s.customer_skus?.external_sku_name?.toLowerCase().includes(q) ||
      s.locations?.customers?.name?.toLowerCase().includes(q) ||
      s.locations?.location_name?.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      key: 'brand_name',
      header: 'Product',
      render: (row: InventorySnapshot) => (
        <div>
          <p className="font-medium text-gray-900">{row.customer_skus?.products?.brand_name ?? row.customer_skus?.external_sku_name}</p>
          <p className="text-xs text-gray-500">{row.customer_skus?.products?.generic_name} {row.customer_skus?.products?.strength}</p>
        </div>
      ),
    },
    {
      key: 'company',
      header: 'Company',
      render: (row: InventorySnapshot) => (
        <span className="text-xs font-mono bg-gray-100 px-2 py-0.5 rounded">
          {row.customer_skus?.products?.pharma_companies?.code ?? '—'}
        </span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row: InventorySnapshot) => (
        <div>
          <p className="text-gray-800">{row.locations?.customers?.name ?? '—'}</p>
          <p className="text-xs text-gray-500">{row.locations?.location_name}</p>
        </div>
      ),
    },
    {
      key: 'quantity',
      header: 'Quantity',
      render: (row: InventorySnapshot) => (
        <span className="font-mono font-semibold text-gray-900">{row.quantity}</span>
      ),
    },
    {
      key: 'stock_status',
      header: 'Status',
      render: (row: InventorySnapshot) => <StockStatusBadge status={row.stock_status} />,
    },
    {
      key: 'creation_time',
      header: 'Updated',
      render: (row: InventorySnapshot) => (
        <span className="text-xs text-gray-500">
          {new Date(row.creation_time).toLocaleDateString('en-SA')}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
        <span className="text-sm text-gray-500">{filtered.length} records</span>
      </div>

      <Card>
        <CardHeader title="Filters" />
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search products, customers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ara-action"
          />
          <select
            value={filterCustomer}
            onChange={e => setFilterCustomer(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ara-action"
          >
            <option value="">All Customers</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ara-action"
          >
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>
      </Card>

      <Table
        columns={columns as Parameters<typeof Table>[0]['columns']}
        data={filtered as unknown as Record<string, unknown>[]}
        loading={isLoading}
        emptyMessage="No inventory records found. Upload a CSV to get started."
      />
    </div>
  );
}
