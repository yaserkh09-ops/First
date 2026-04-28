import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { customersApi } from '../api/customers';
import { Table } from '../components/ui/Table';
import { Card, CardHeader } from '../components/ui/Card';
import { Customer } from '../types';

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const navigate = useNavigate();

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersApi.list(),
  });

  const filtered = customers.filter(c => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || (c.territory ?? '').toLowerCase().includes(search.toLowerCase());
    const matchType = !typeFilter || c.customer_type === typeFilter;
    return matchSearch && matchType;
  });

  const columns = [
    {
      key: 'name',
      header: 'Customer',
      render: (row: Customer) => (
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-xs text-gray-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'customer_type',
      header: 'Type',
      render: (row: Customer) => (
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${row.customer_type === 'Hospital' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
          {row.customer_type}
        </span>
      ),
    },
    {
      key: 'territory',
      header: 'Territory',
      render: (row: Customer) => <span className="text-gray-600">{row.territory ?? '—'}</span>,
    },
    {
      key: 'created_at',
      header: 'Since',
      render: (row: Customer) => (
        <span className="text-xs text-gray-500">{new Date(row.created_at).toLocaleDateString('en-SA')}</span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
        <span className="text-sm text-gray-500">{filtered.length} customers</span>
      </div>

      <Card>
        <CardHeader title="Filter" />
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Search by name or territory..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ara-action"
          />
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ara-action"
          >
            <option value="">All Types</option>
            <option value="Hospital">Hospital</option>
            <option value="Pharmacy">Pharmacy</option>
          </select>
        </div>
      </Card>

      <Table
        columns={columns as Parameters<typeof Table>[0]['columns']}
        data={filtered as unknown as Record<string, unknown>[]}
        loading={isLoading}
        emptyMessage="No customers found."
        onRowClick={(row) => navigate(`/customers/${(row as unknown as Customer).id}`)}
      />
    </div>
  );
}
