import { useState } from 'react';
import { View, Text, FlatList, TextInput, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { customersApi } from '../../api/customers';
import { Customer } from '../../types';

export default function CustomersScreen() {
  const [search, setSearch] = useState('');
  const router = useRouter();

  const { data: customers = [], isLoading, refetch } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersApi.list(),
  });

  const filtered = customers.filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        placeholder="Search customers..."
        value={search}
        onChangeText={setSearch}
        placeholderTextColor="#9ca3af"
      />
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <CustomerRow customer={item} onPress={() => router.push(`/customer/${item.id}` as never)} />
        )}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#28CDFC" />}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: '#f3f4f6' }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>{isLoading ? 'Loading...' : 'No customers found'}</Text>
          </View>
        }
        contentContainerStyle={filtered.length === 0 ? { flex: 1 } : undefined}
      />
    </View>
  );
}

function CustomerRow({ customer, onPress }: { customer: Customer; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress}>
      <View style={[styles.typeTag, { backgroundColor: customer.customer_type === 'Hospital' ? '#eff6ff' : '#f5f3ff' }]}>
        <Text style={[styles.typeText, { color: customer.customer_type === 'Hospital' ? '#1d4ed8' : '#7c3aed' }]}>
          {customer.customer_type.charAt(0)}
        </Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{customer.name}</Text>
        <Text style={styles.meta}>{customer.customer_type}{customer.territory ? ` · ${customer.territory}` : ''}</Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  search: { margin: 12, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: '#e5e7eb', color: '#111827' },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  typeTag: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  typeText: { fontSize: 18, fontWeight: '800' },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: '#111827' },
  meta: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  arrow: { fontSize: 20, color: '#d1d5db' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyText: { color: '#9ca3af', fontSize: 14 },
});
