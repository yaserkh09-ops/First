import { Tabs } from 'expo-router';
import { useAuthStore } from '../../hooks/useAuthStore';

export default function TabLayout() {
  const user = useAuthStore(s => s.user);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#28CDFC',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.5)',
        tabBarStyle: { backgroundColor: '#0C285D', borderTopColor: 'rgba(255,255,255,0.1)' },
        headerStyle: { backgroundColor: '#0C285D' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <TabIcon name="dashboard" color={color} />,
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: 'Inventory',
          tabBarIcon: ({ color }) => <TabIcon name="inventory" color={color} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color }) => <TabIcon name="alerts" color={color} />,
        }}
      />
      {user?.role !== 'customer_admin' && (
        <Tabs.Screen
          name="customers"
          options={{
            title: 'Customers',
            tabBarIcon: ({ color }) => <TabIcon name="customers" color={color} />,
          }}
        />
      )}
    </Tabs>
  );
}

function TabIcon({ name, color }: { name: string; color: string }) {
  // Simple text icons — replace with @expo/vector-icons in production
  const icons: Record<string, string> = {
    dashboard: '⊞',
    inventory: '≡',
    alerts: '⚠',
    customers: '⬡',
  };
  return (
    <span style={{ color, fontSize: 18 }}>{icons[name] ?? '•'}</span>
  );
}
