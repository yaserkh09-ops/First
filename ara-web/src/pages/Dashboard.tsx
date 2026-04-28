import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { inventoryApi } from '../api/inventory';
import { StatCard, Card, CardHeader } from '../components/ui/Card';
import { StockStatusBadge } from '../components/ui/StockStatusBadge';

export function DashboardPage() {
  const user = useAuthStore(s => s.user)!;
  const navigate = useNavigate();

  const { data: snapshots = [], isLoading: snapsLoading } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => inventoryApi.list(),
    refetchInterval: 30000,
  });

  const { data: alerts = [], isLoading: alertsLoading } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => inventoryApi.alerts(),
    refetchInterval: 30000,
  });

  const available    = snapshots.filter(s => s.stock_status === 'available').length;
  const lowStock     = snapshots.filter(s => s.stock_status === 'low_stock').length;
  const outOfStock   = snapshots.filter(s => s.stock_status === 'out_of_stock').length;
  const activeAlerts = alerts.filter(a => !a.resolved).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user.full_name.split(' ')[0]}
        </h1>
        <p className="text-gray-500 text-sm mt-1 capitalize">
          {user.role.replace('_', ' ')} — Real-time inventory overview
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Available"    value={snapsLoading ? '…' : available}  color="success" />
        <StatCard label="Low Stock"    value={snapsLoading ? '…' : lowStock}   color="warning" />
        <StatCard label="Out of Stock" value={snapsLoading ? '…' : outOfStock} color="danger"  />
        <StatCard label="Active Alerts" value={alertsLoading ? '…' : activeAlerts} color={activeAlerts > 0 ? 'danger' : 'default'} />
      </div>

      {/* Recent alerts */}
      {activeAlerts > 0 && (
        <Card>
          <CardHeader
            title="Active Alerts"
            subtitle={`${activeAlerts} unresolved alerts requiring attention`}
            actions={
              <button onClick={() => navigate('/alerts')} className="text-sm text-ara-action hover:underline">
                View all
              </button>
            }
          />
          <div className="space-y-2">
            {alerts.slice(0, 5).map(alert => (
              <div key={alert.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    {alert.customer_skus?.products?.brand_name ?? 'Unknown product'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {alert.customer_skus?.customers?.name} — {alert.locations?.location_name}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {alert.quantity !== null && (
                    <span className="text-sm text-gray-600">Qty: {alert.quantity}</span>
                  )}
                  <StockStatusBadge status={alert.alert_type === 'out_of_stock' ? 'out_of_stock' : 'low_stock'} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Recent inventory */}
      <Card>
        <CardHeader
          title="Recent Inventory"
          subtitle="Latest snapshot across your network"
          actions={
            <button onClick={() => navigate('/inventory')} className="text-sm text-ara-action hover:underline">
              View all
            </button>
          }
        />
        <div className="space-y-2">
          {snapsLoading ? (
            <p className="text-sm text-gray-400 py-4 text-center">Loading...</p>
          ) : snapshots.slice(0, 8).map(snap => (
            <div key={snap.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div>
                <p className="text-sm font-medium text-gray-800">
                  {snap.customer_skus?.products?.brand_name ?? snap.customer_skus?.external_sku_name}
                </p>
                <p className="text-xs text-gray-500">
                  {snap.locations?.customers?.name} — {snap.locations?.location_name}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-mono text-gray-600">{snap.quantity}</span>
                <StockStatusBadge status={snap.stock_status} />
              </div>
            </div>
          ))}
          {!snapsLoading && snapshots.length === 0 && (
            <p className="text-sm text-gray-400 py-4 text-center">No inventory data yet.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
