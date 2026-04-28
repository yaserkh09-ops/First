import { useState } from 'react';
import { View, Text, FlatList, TextInput, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../../api/inventory';
import { InventorySnapshot } from '../../types';

const STATUS_FILTERS = ['All', 'Available', 'Low Stock', 'Out of Stock'] as const;
const STATUS_MAP: Record<string, string> = {
  'All': '', 'Available': 'available', 'Low Stock': 'low_stock', 'Out of Stock': 'out_of_stock',
};

export default function InventoryScreen() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<typeof STATUS_FILTERS[number]>('All');

  const { data: snapshots = [], isLoading, refetch } = useQuery({
    queryKey: ['inventory', STATUS_MAP[statusFilter]],
    queryFn: () => inventoryApi.list({ status: STATUS_MAP[statusFilter] || undefined }),
    refetchInterval: 30000,
  });

  const filtered = snapshots.filter(s => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      s.customer_skus?.products?.brand_name?.toLowerCase().includes(q) ||
      s.customer_skus?.external_sku_name?.toLowerCase().includes(q) ||
      s.locations?.customers?.name?.toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        placeholder="Search products, customers..."
        value={search}
        onChangeText={setSearch}
        placeholderTextColor="#9ca3af"
      />

      <View style={styles.filters}>
        {STATUS_FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterBtn, statusFilter === f && styles.filterBtnActive]}
            onPress={() => setStatusFilter(f)}
          >
            <Text style={[styles.filterBtnText, statusFilter === f && styles.filterBtnTextActive]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <InventoryRow snap={item} />}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#28CDFC" />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>{isLoading ? 'Loading...' : 'No inventory records found'}</Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={filtered.length === 0 ? { flex: 1 } : undefined}
      />
    </View>
  );
}

function InventoryRow({ snap }: { snap: InventorySnapshot }) {
  const statusConfig = {
    available:    { color: '#1B7F4F', bg: '#f0fdf4', label: 'Available' },
    low_stock:    { color: '#B45309', bg: '#fffbeb', label: 'Low Stock' },
    out_of_stock: { color: '#EF4444', bg: '#fef2f2', label: 'Out of Stock' },
  }[snap.stock_status];

  return (
    <View style={styles.row}>
      <View style={styles.rowContent}>
        <Text style={styles.productName} numberOfLines={1}>
          {snap.customer_skus?.products?.brand_name ?? snap.customer_skus?.external_sku_name ?? '—'}
        </Text>
        <Text style={styles.productSub} numberOfLines={1}>
          {snap.locations?.customers?.name} · {snap.locations?.location_name}
        </Text>
        <Text style={styles.skuCode}>
          {snap.customer_skus?.products?.generic_name} {snap.customer_skus?.products?.strength}
        </Text>
      </View>
      <View style={styles.rowMeta}>
        <Text style={styles.qty}>{snap.quantity}</Text>
        <View style={[styles.pill, { backgroundColor: statusConfig.bg }]}>
          <Text style={[styles.pillText, { color: statusConfig.color }]}>{statusConfig.label}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  search: { margin: 12, marginBottom: 8, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: '#e5e7eb', color: '#111827' },
  filters: { flexDirection: 'row', paddingHorizontal: 12, gap: 8, marginBottom: 8 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, backgroundColor: '#f3f4f6', borderWidth: 1, borderColor: '#e5e7eb' },
  filterBtnActive: { backgroundColor: '#0C285D', borderColor: '#0C285D' },
  filterBtnText: { fontSize: 12, fontWeight: '600', color: '#6b7280' },
  filterBtnTextActive: { color: '#fff' },
  row: { flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' },
  rowContent: { flex: 1, marginRight: 12 },
  productName: { fontSize: 14, fontWeight: '700', color: '#111827' },
  productSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  skuCode: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
  rowMeta: { alignItems: 'flex-end', gap: 6 },
  qty: { fontSize: 18, fontWeight: '800', color: '#111827', fontVariant: ['tabular-nums'] },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
  pillText: { fontSize: 11, fontWeight: '700' },
  separator: { height: 1, backgroundColor: '#f3f4f6' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyText: { color: '#9ca3af', fontSize: 14 },
});
