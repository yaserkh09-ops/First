import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../../api/inventory';
import { Alert } from '../../types';

export default function AlertsScreen() {
  const { data: alerts = [], isLoading, refetch } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => inventoryApi.alerts(),
    refetchInterval: 30000,
  });

  return (
    <FlatList
      data={alerts}
      keyExtractor={item => item.id}
      renderItem={({ item }) => <AlertRow alert={item} />}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#28CDFC" />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.headerText}>{alerts.length} active alerts</Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>✓</Text>
          <Text style={styles.emptyTitle}>All clear</Text>
          <Text style={styles.emptyText}>No active alerts across your network</Text>
        </View>
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#f3f4f6' }} />}
      style={styles.container}
      contentContainerStyle={alerts.length === 0 ? { flex: 1 } : undefined}
    />
  );
}

function AlertRow({ alert }: { alert: Alert }) {
  const isOutOfStock = alert.alert_type === 'out_of_stock';
  return (
    <View style={[styles.row, { borderLeftColor: isOutOfStock ? '#EF4444' : '#B45309' }]}>
      <View style={styles.rowContent}>
        <View style={styles.rowHeader}>
          <Text style={styles.productName} numberOfLines={1}>
            {alert.customer_skus?.products?.brand_name ?? 'Unknown'}
          </Text>
          <View style={[styles.pill, { backgroundColor: isOutOfStock ? '#fef2f2' : '#fffbeb' }]}>
            <Text style={[styles.pillText, { color: isOutOfStock ? '#EF4444' : '#B45309' }]}>
              {isOutOfStock ? 'Out of Stock' : 'Low Stock'}
            </Text>
          </View>
        </View>
        <Text style={styles.customerText} numberOfLines={1}>
          {alert.customer_skus?.customers?.name ?? '—'} · {alert.locations?.location_name}
        </Text>
        {alert.quantity !== null && (
          <Text style={styles.qty}>Quantity: {alert.quantity}</Text>
        )}
        <Text style={styles.date}>
          {new Date(alert.created_at).toLocaleDateString('en-SA', { dateStyle: 'medium' })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  headerText: { fontSize: 13, color: '#6b7280', fontWeight: '500' },
  row: { backgroundColor: '#fff', padding: 16, borderLeftWidth: 4 },
  rowContent: { gap: 4 },
  rowHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  productName: { fontSize: 15, fontWeight: '700', color: '#111827', flex: 1 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100, flexShrink: 0 },
  pillText: { fontSize: 11, fontWeight: '700' },
  customerText: { fontSize: 13, color: '#6b7280' },
  qty: { fontSize: 13, color: '#374151', fontWeight: '600' },
  date: { fontSize: 11, color: '#9ca3af' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: { fontSize: 48, color: '#1B7F4F', marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#1B7F4F' },
  emptyText: { fontSize: 14, color: '#9ca3af', marginTop: 4, textAlign: 'center' },
});
