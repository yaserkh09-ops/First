import { useState, ReactNode } from 'react';

type AlertType = 'info' | 'success' | 'warning' | 'danger';

const styles: Record<AlertType, string> = {
  info:    'bg-blue-50 border-blue-200 text-blue-800',
  success: 'bg-green-50 border-green-200 text-green-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  danger:  'bg-red-50 border-red-200 text-red-800',
};

interface AlertBannerProps {
  type?: AlertType;
  children: ReactNode;
  dismissible?: boolean;
}

export function AlertBanner({ type = 'info', children, dismissible = true }: AlertBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div className={`flex items-start gap-3 p-4 rounded-lg border ${styles[type]}`}>
      <div className="flex-1 text-sm">{children}</div>
      {dismissible && (
        <button
          onClick={() => setDismissed(true)}
          className="text-current opacity-60 hover:opacity-100 flex-shrink-0"
          aria-label="Dismiss"
        >
          <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      )}
    </div>
  );
}
