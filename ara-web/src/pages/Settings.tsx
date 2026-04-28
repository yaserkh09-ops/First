import { useAuthStore } from '../store/authStore';
import { Card, CardHeader } from '../components/ui/Card';

export function SettingsPage() {
  const user = useAuthStore(s => s.user)!;

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      <Card>
        <CardHeader title="Profile" />
        <div className="space-y-3 text-sm">
          <Row label="Full Name"  value={user.full_name} />
          <Row label="Username"   value={`@${user.username}`} />
          <Row label="Role"       value={user.role.replace('_', ' ')} />
          <Row label="Member Since" value={new Date(user.created_at).toLocaleDateString('en-SA', { dateStyle: 'long' })} />
        </div>
      </Card>

      <Card>
        <CardHeader title="Session" />
        <p className="text-sm text-gray-600">
          Web sessions expire after <strong>24 hours</strong>. Your session token is stored securely in local storage.
        </p>
        <p className="text-sm text-gray-500 mt-2">
          To change your password, contact your ARA administrator. Password must contain uppercase, lowercase, and a number — minimum 8 characters.
        </p>
      </Card>

      <Card>
        <CardHeader title="Data & Privacy" />
        <p className="text-sm text-gray-600">
          All data is stored in AWS Bahrain (me-south-1) for Saudi data residency compliance.
          Your role determines exactly what data you can see — enforced at the database level.
        </p>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800 capitalize">{value}</span>
    </div>
  );
}
