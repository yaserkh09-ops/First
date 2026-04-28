import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../api/products';
import { Table } from '../components/ui/Table';
import { Card, CardHeader } from '../components/ui/Card';
import { Product } from '../types';

export function ProductsPage() {
  const [search, setSearch] = useState('');

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => productsApi.list(),
  });

  const filtered = products.filter(p => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.brand_name.toLowerCase().includes(q) ||
      p.generic_name.toLowerCase().includes(q) ||
      p.product_id.toLowerCase().includes(q) ||
      p.pharma_companies?.name.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      key: 'product_id',
      header: 'Product ID',
      render: (row: Product) => (
        <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{row.product_id}</span>
      ),
    },
    {
      key: 'brand_name',
      header: 'Brand Name',
      render: (row: Product) => (
        <div>
          <p className="font-medium text-gray-900">{row.brand_name}</p>
          <p className="text-xs text-gray-500">{row.generic_name}</p>
        </div>
      ),
    },
    { key: 'strength', header: 'Strength', render: (row: Product) => <span>{row.strength}</span> },
    {
      key: 'dosage_form',
      header: 'Form',
      render: (row: Product) => (
        <span className="text-xs bg-ara-primary/10 text-ara-primary px-2 py-0.5 rounded-full">
          {row.dosage_form}
        </span>
      ),
    },
    {
      key: 'company',
      header: 'Company',
      render: (row: Product) => (
        <span>{row.pharma_companies?.name ?? '—'}</span>
      ),
    },
    {
      key: 'low_stock_threshold',
      header: 'Low Stock At',
      render: (row: Product) => (
        <span className="font-mono text-gray-600">{row.low_stock_threshold}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <span className="text-sm text-gray-500">{filtered.length} products</span>
      </div>

      <Card>
        <CardHeader title="Search" />
        <input
          type="text"
          placeholder="Search by name, ID, or company..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ara-action"
        />
      </Card>

      <Table
        columns={columns as Parameters<typeof Table>[0]['columns']}
        data={filtered as unknown as Record<string, unknown>[]}
        loading={isLoading}
        emptyMessage="No products found."
      />
    </div>
  );
}
