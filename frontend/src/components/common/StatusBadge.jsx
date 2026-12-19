const VARIANT_MAP = {
  approved: 'badge-green',
  delivered: 'badge-green',
  paid: 'badge-green',
  published: 'badge-green',
  refunded: 'badge-green',
  resolved_buyer_favor: 'badge-green',
  resolved_vendor_favor: 'badge-green',
  posted: 'badge-green',
  placed: 'badge-blue',
  confirmed: 'badge-blue',
  packed: 'badge-blue',
  shipped: 'badge-blue',
  in_transit: 'badge-blue',
  out_for_delivery: 'badge-blue',
  processing: 'badge-blue',
  replacement_shipped: 'badge-blue',
  pending: 'badge-amber',
  under_review: 'badge-amber',
  requested: 'badge-amber',
  open: 'badge-amber',
  return_requested: 'badge-amber',
  flagged: 'badge-amber',
  rejected: 'badge-red',
  suspended: 'badge-red',
  cancelled: 'badge-red',
  hidden: 'badge-red',
  failed: 'badge-red',
};

export default function StatusBadge({ status }) {
  const cls = VARIANT_MAP[status] || 'badge-slate';
  const label = String(status || 'unknown').replace(/_/g, ' ');
  return <span className={`badge ${cls}`}>{label}</span>;
}
