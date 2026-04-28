import { StockStatus } from '../../types';

const config: Record<StockStatus, { label: string; className: string }> = {
  available:    { label: 'Available',     className: 'bg-ara-success/10 text-ara-success border-ara-success/30' },
  low_stock:    { label: 'Low Stock',     className: 'bg-ara-warning/10 text-ara-warning border-ara-warning/30' },
  out_of_stock: { label: 'Out of Stock',  className: 'bg-ara-danger/10 text-ara-danger border-ara-danger/30' },
};

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const { label, className } = config[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${className}`}>
      {label}
    </span>
  );
}
