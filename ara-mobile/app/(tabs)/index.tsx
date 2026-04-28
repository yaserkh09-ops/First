import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../../api/inventory';
import { useAuthStore } from '../../hooks/useAuthStore';

export default function DashboardScreen() {
  const user = useAuthStore(s => s.user)!;

  const { data: snapshots = [], refetch: refetchSnaps, isLoading } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => inventoryApi.list(),
    refetchInterval: 30000,
  });

  const { data: alerts = [], refetch: refetchAlerts } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => inventoryApi.alerts(),
    refetchInterval: 30000,
  });

  const available    = snapshots.filter(s => s.stock_status === 'available').length;
  const lowStock     = snapshots.filter(s => s.stock_status === 'low_stock').length;
  const outOfStock   = snapshots.filter(s => s.stock_status === 'out_of_stock').length;
  const activeAlerts = alerts.length;

  const handleRefresh = async () => {
    await Promise.all([refetchSnaps(), refetchAlerts()]);
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={handleRefresh} tintColor="#28CDFC" />}
    >
      <View style={styles.welcome}>
        <Text style={styles.welcomeText}>Welcome, {user.full_name.split(' ')[0]}</Text>
        <Text style={styles.roleText}>{user.role.replace('_', ' ')}</Text>
      </View>

      <View style={styles.kpiGrid}>
        <KPICard label="Available"     value={available}  color="#1B7F4F" bg="#f0fdf4" />
        <KPICard label="Low Stock"     value={lowStock}   color="#B45309" bg="#fffbeb" />
        <KPICard label="Out of Stock"  value={outOfStock} color="#EF4444" bg="#fef2f2" />
        <KPICard label="Active Alerts" value={activeAlerts} color={activeAlerts > 0 ? '#EF4444' : '#1B7F4F'} bg={activeAlerts > 0 ? '#fef2f2' : '#f0fdf4'} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Inventory</Text>
        {snapshots.slice(0, 10).map(snap => (
          <View key={snap.id} style={styles.row}>
            <View style={styles.rowLeft}>
              <Text style={styles.rowProduct}>{snap.customer_skus?.products?.brand_name ?? snap.customer_skus?.external_sku_name ?? '—'}</Text>
              <Text style={styles.rowSub}>{snap.locations?.customers?.name} · {snap.locations?.location_name}</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={styles.rowQty}>{snap.quantity}</Text>
              <StatusPill status={snap.stock_status as 'available' | 'low_stock' | 'out_of_stock'} />
            </View>
          </View>
        ))}
        {snapshots.length === 0 && !isLoading && (
          <Text style={styles.empty}>No inventory data found.</Text>
        )}
      </View>
    </ScrollView>
  );
}

function KPICard({ label, value, color, bg }: { label: string; value: number; color: string; bg: string }) {
  return (
    <View style={[styles.kpi, { backgroundColor: bg }]}>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

function StatusPill({ status }: { status: 'available' | 'low_stock' | 'out_of_stock' }) {
  const cfg = {
    available:    { color: '#1B7F4F', bg: '#f0fdf4', label: 'OK' },
    low_stock:    { color: '#B45309', bg: '#fffbeb', label: 'Low' },
    out_of_stock: { color: '#EF4444', bg: '#fef2f2', label: 'Out' },
  }[status];
  return (
    <View style={[styles.pill, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.pillText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  welcome: { padding: 20, backgroundColor: '#0C285D' },
  welcomeText: { fontSize: 22, fontWeight: '700', color: '#fff' },
  roleText: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 2, textTransform: 'capitalize' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 8 },
  kpi: { flex: 1, minWidth: '45%', borderRadius: 12, padding: 16, alignItems: 'center' },
  kpiValue: { fontSize: 28, fontWeight: '800' },
  kpiLabel: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  section: { margin: 12, backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#111827', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f9fafb' },
  rowLeft: { flex: 1 },
  rowProduct: { fontSize: 14, fontWeight: '600', color: '#111827' },
  rowSub: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  rowRight: { alignItems: 'flex-end', gap: 4 },
  rowQty: { fontSize: 16, fontWeight: '700', color: '#374151', fontVariant: ['tabular-nums'] },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 100 },
  pillText: { fontSize: 11, fontWeight: '700' },
  empty: { padding: 24, textAlign: 'center', color: '#9ca3af', fontSize: 14 },
});
