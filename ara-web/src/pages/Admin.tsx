import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { Card, CardHeader, StatCard } from '../components/ui/Card';

export function AdminPage() {
  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: () => apiClient.get('/health').then(r => r.data),
    refetchInterval: 60000,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
        <p className="text-gray-500 text-sm mt-1">System health, user management, and company configuration</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="API Status" value={health ? 'Online' : 'Unknown'} color={health ? 'success' : 'default'} />
        <StatCard label="Version" value={health?.version ?? '—'} />
        <StatCard label="Server Time" value={health ? new Date(health.timestamp).toLocaleTimeString('en-SA') : '—'} />
      </div>

      <Card>
        <CardHeader
          title="User Management"
          subtitle="Invite and manage platform users"
        />
        <p className="text-sm text-gray-500">
          User creation is done through Supabase Auth. After creating a user via Supabase Dashboard,
          update their profile in the <code className="bg-gray-100 px-1 rounded">users</code> table with the appropriate role, company, and customer assignments.
        </p>
      </Card>

      <Card>
        <CardHeader title="Quick Links" />
        <div className="grid grid-cols-2 gap-3 text-sm">
          <a href="https://app.supabase.com" target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 p-3 border rounded-lg hover:border-ara-action hover:text-ara-action transition-colors">
            <span>Supabase Dashboard</span>
            <span className="ml-auto">↗</span>
          </a>
          <a href="https://console.aws.amazon.com" target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 p-3 border rounded-lg hover:border-ara-action hover:text-ara-action transition-colors">
            <span>AWS Console (me-south-1)</span>
            <span className="ml-auto">↗</span>
          </a>
        </div>
      </Card>

      <Card>
        <CardHeader title="RLS Verification" subtitle="Verify Row Level Security is enabled on all tables" />
        <div className="bg-gray-900 text-green-400 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <p className="text-gray-500 mb-2">-- Run in Supabase SQL Editor to verify RLS</p>
          <p>SELECT tablename, rowsecurity</p>
          <p>FROM pg_tables</p>
          <p>WHERE schemaname = 'public'</p>
          <p>ORDER BY tablename;</p>
          <p className="text-gray-500 mt-2">-- rowsecurity should be TRUE for all tables</p>
        </div>
      </Card>
    </div>
  );
}
