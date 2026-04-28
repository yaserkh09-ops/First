import { useQuery, useQueryClient } from '@tanstack/react-query';
import { customersApi } from '../api/customers';
import { useAuthStore } from '../store/authStore';
import { CSVUploader } from '../components/features/CSVUploader';
import { Card, CardHeader } from '../components/ui/Card';
import { useState } from 'react';

export function InventoryUploadPage() {
  const user = useAuthStore(s => s.user)!;
  const queryClient = useQueryClient();
  const [selectedCustomer, setSelectedCustomer] = useState(
    user.role === 'customer_admin' ? (user.primary_customer_id ?? '') : ''
  );

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersApi.list(),
    enabled: user.role !== 'customer_admin',
  });

  const handleSuccess = (count: number) => {
    queryClient.invalidateQueries({ queryKey: ['inventory'] });
    queryClient.invalidateQueries({ queryKey: ['alerts'] });
    console.log(`Successfully processed ${count} inventory records`);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Inventory</h1>
        <p className="text-gray-500 text-sm mt-1">
          Upload a CSV file to update stock levels. Processing is immediate and triggers alert checks.
        </p>
      </div>

      {user.role !== 'customer_admin' && (
        <Card>
          <CardHeader title="Select Customer" />
          <select
            value={selectedCustomer}
            onChange={e => setSelectedCustomer(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ara-action"
          >
            <option value="">— Select a customer —</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>{c.name} ({c.customer_type})</option>
            ))}
          </select>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Upload CSV"
          subtitle="Drag and drop or click to select your inventory file"
        />
        {selectedCustomer ? (
          <CSVUploader customerId={selectedCustomer} onSuccess={handleSuccess} />
        ) : (
          <p className="text-sm text-gray-400 text-center py-8">Select a customer to proceed.</p>
        )}
      </Card>

      <Card>
        <CardHeader title="How It Works" />
        <ol className="space-y-2 text-sm text-gray-600">
          <li className="flex gap-2"><span className="font-semibold text-ara-action">1.</span> Upload CSV → rows saved to staging table</li>
          <li className="flex gap-2"><span className="font-semibold text-ara-action">2.</span> Click 'Process Inventory' → each row matched to SKU and location</li>
          <li className="flex gap-2"><span className="font-semibold text-ara-action">3.</span> Stock status auto-calculated from quantity and thresholds</li>
          <li className="flex gap-2"><span className="font-semibold text-ara-action">4.</span> Previous snapshots marked stale — reps see fresh data only</li>
          <li className="flex gap-2"><span className="font-semibold text-ara-action">5.</span> Alerts generated for low/out-of-stock items</li>
        </ol>
      </Card>
    </div>
  );
}
