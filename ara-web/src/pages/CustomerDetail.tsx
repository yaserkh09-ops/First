import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { customersApi } from '../api/customers';
import { inventoryApi } from '../api/inventory';
import { Card, CardHeader } from '../components/ui/Card';
import { StockStatusBadge } from '../components/ui/StockStatusBadge';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore(s => s.user)!;
  const qc = useQueryClient();

  const { data: customer, isLoading: custLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customersApi.get(id!),
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['locations', id],
    queryFn: () => customersApi.getLocations(id!),
  });

  const { data: inventory = [] } = useQuery({
    queryKey: ['inventory', id],
    queryFn: () => inventoryApi.byCustomer(id!),
    refetchInterval: 30000,
  });

  const { data: repsData } = useQuery({
    queryKey: ['reps', id],
    queryFn: () => customersApi.getReps(id!),
  });

  const removeRepMutation = useMutation({
    mutationFn: (repId: string) => customersApi.removeRep(id!, repId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reps', id] }),
  });

  if (custLoading) return <div className="text-center py-12 text-gray-400">Loading...</div>;
  if (!customer) return <div className="text-center py-12 text-red-500">Customer not found</div>;

  const available  = inventory.filter(s => s.stock_status === 'available').length;
  const lowStock   = inventory.filter(s => s.stock_status === 'low_stock').length;
  const outStock   = inventory.filter(s => s.stock_status === 'out_of_stock').length;

  const reps = (repsData as { data: { user_id: string; users: { full_name: string; username: string } }[] } | undefined)?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/customers')} className="text-ara-action hover:underline text-sm">
          ← Customers
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{customer.name}</h1>
        <span className="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{customer.customer_type}</span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-ara-success">{available}</p>
          <p className="text-xs text-gray-600 mt-1">Available</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-ara-warning">{lowStock}</p>
          <p className="text-xs text-gray-600 mt-1">Low Stock</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-ara-danger">{outStock}</p>
          <p className="text-xs text-gray-600 mt-1">Out of Stock</p>
        </div>
      </div>

      {/* Inventory */}
      <Card padding={false}>
        <div className="p-4 border-b border-gray-200">
          <CardHeader
            title="Live Inventory"
            subtitle={`${inventory.length} active SKU-location records`}
            actions={
              ['ara_admin','customer_admin'].includes(user.role) && (
                <Button size="sm" onClick={() => navigate('/inventory/upload')}>Upload CSV</Button>
              )
            }
          />
        </div>
        <div className="divide-y divide-gray-100">
          {inventory.slice(0, 20).map(snap => (
            <div key={snap.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {snap.customer_skus?.products?.brand_name ?? snap.customer_skus?.external_sku_name}
                </p>
                <p className="text-xs text-gray-500">{snap.locations?.location_name}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm">{snap.quantity}</span>
                <StockStatusBadge status={snap.stock_status} />
              </div>
            </div>
          ))}
          {inventory.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8">No inventory data. Upload a CSV to get started.</p>
          )}
        </div>
      </Card>

      {/* Locations */}
      <Card>
        <CardHeader title="Locations" subtitle={`${locations.length} locations`} />
        <div className="flex flex-wrap gap-2">
          {locations.map(loc => (
            <div key={loc.id} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
              <span className="text-sm font-medium text-gray-800">{loc.location_name}</span>
              {loc.code && <span className="text-xs text-gray-500 font-mono">{loc.code}</span>}
            </div>
          ))}
          {locations.length === 0 && <p className="text-sm text-gray-400">No locations configured.</p>}
        </div>
      </Card>

      {/* Authorized Reps */}
      {['ara_admin','pharma_admin','customer_admin'].includes(user.role) && (
        <Card>
          <CardHeader title="Authorized Reps" subtitle="Sales reps with access to this customer's data" />
          <div className="space-y-2">
            {reps.map(rep => (
              <div key={rep.user_id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">{rep.users?.full_name}</p>
                  <p className="text-xs text-gray-500">@{rep.users?.username}</p>
                </div>
                {['ara_admin','customer_admin'].includes(user.role) && (
                  <Button
                    variant="danger"
                    size="sm"
                    loading={removeRepMutation.isPending}
                    onClick={() => removeRepMutation.mutate(rep.user_id)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
            {reps.length === 0 && <p className="text-sm text-gray-400">No reps authorized.</p>}
          </div>
        </Card>
      )}
    </div>
  );
}
