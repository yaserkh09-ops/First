import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../api/inventory';
import { apiClient } from '../api/client';
import { StockStatusBadge } from '../components/ui/StockStatusBadge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { Alert } from '../types';

export function AlertsPage() {
  const qc = useQueryClient();

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => inventoryApi.alerts(),
    refetchInterval: 30000,
  });

  const resolveMutation = useMutation({
    mutationFn: (alertId: string) =>
      apiClient.patch(`/alerts/${alertId}/resolve`).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });

  const outOfStock = alerts.filter(a => a.alert_type === 'out_of_stock');
  const lowStock   = alerts.filter(a => a.alert_type === 'low_stock');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Alerts</h1>
        <p className="text-gray-500 text-sm mt-1">
          {alerts.length} active alerts — auto-refreshes every 30 seconds
        </p>
      </div>

      {/* Out of Stock */}
      {outOfStock.length > 0 && (
        <Card>
          <CardHeader
            title="Out of Stock"
            subtitle={`${outOfStock.length} items`}
          />
          <div className="space-y-2">
            {outOfStock.map(alert => (
              <AlertRow key={alert.id} alert={alert} onResolve={() => resolveMutation.mutate(alert.id)} resolving={resolveMutation.isPending} />
            ))}
          </div>
        </Card>
      )}

      {/* Low Stock */}
      {lowStock.length > 0 && (
        <Card>
          <CardHeader
            title="Low Stock"
            subtitle={`${lowStock.length} items`}
          />
          <div className="space-y-2">
            {lowStock.map(alert => (
              <AlertRow key={alert.id} alert={alert} onResolve={() => resolveMutation.mutate(alert.id)} resolving={resolveMutation.isPending} />
            ))}
          </div>
        </Card>
      )}

      {!isLoading && alerts.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <div className="text-4xl mb-3">✓</div>
            <p className="text-lg font-medium text-ara-success">All clear</p>
            <p className="text-sm text-gray-500 mt-1">No active alerts across your network</p>
          </div>
        </Card>
      )}

      {isLoading && (
        <Card>
          <p className="text-center text-gray-400 py-8">Loading alerts...</p>
        </Card>
      )}
    </div>
  );
}

function AlertRow({ alert, onResolve, resolving }: { alert: Alert; onResolve: () => void; resolving: boolean }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-900">
            {alert.customer_skus?.products?.brand_name ?? 'Unknown'}
          </p>
          <StockStatusBadge status={alert.alert_type === 'out_of_stock' ? 'out_of_stock' : 'low_stock'} />
        </div>
        <div className="flex items-center gap-3 mt-0.5">
          <p className="text-xs text-gray-500">
            {alert.customer_skus?.customers?.name ?? 'Unknown customer'}
          </p>
          <span className="text-gray-300">·</span>
          <p className="text-xs text-gray-500">{alert.locations?.location_name}</p>
          {alert.quantity !== null && (
            <>
              <span className="text-gray-300">·</span>
              <p className="text-xs text-gray-500">Qty: {alert.quantity}</p>
            </>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-0.5">
          {new Date(alert.created_at).toLocaleDateString('en-SA', { dateStyle: 'medium' })}
        </p>
      </div>
      <Button variant="ghost" size="sm" loading={resolving} onClick={onResolve}>
        Resolve
      </Button>
    </div>
  );
}
