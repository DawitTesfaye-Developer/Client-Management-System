// src/components/StatusBadge.tsx
import type { ClientStatus, InvoiceStatus, FollowupStatus, Priority } from '../types';

const CLIENT_STATUS: Record<ClientStatus, { label: string; color: string; bg: string }> = {
  active:   { label: 'Active',    color: '#34d399', bg: 'rgba(52,211,153,0.12)'  },
  inactive: { label: 'Inactive',  color: '#8896b3', bg: 'rgba(136,150,179,0.12)' },
  pipeline: { label: 'Pipeline',  color: '#f97316', bg: 'rgba(249,115,22,0.12)'  },
  churned:  { label: 'Churned',   color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
};

const INVOICE_STATUS: Record<InvoiceStatus, { label: string; color: string; bg: string }> = {
  draft:     { label: 'Draft',      color: '#8896b3', bg: 'rgba(136,150,179,0.12)' },
  sent:      { label: 'Sent',       color: '#5b8dee', bg: 'rgba(91,141,238,0.12)'  },
  paid:      { label: 'Paid',       color: '#34d399', bg: 'rgba(52,211,153,0.12)'  },
  overdue:   { label: 'Overdue',    color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
  cancelled: { label: 'Cancelled',  color: '#4a5568', bg: 'rgba(74,85,104,0.12)'   },
};

const PRIORITY_MAP: Record<Priority, { label: string; color: string; bg: string }> = {
  low:    { label: 'Low',    color: '#8896b3', bg: 'rgba(136,150,179,0.12)' },
  medium: { label: 'Medium', color: '#fbbf24', bg: 'rgba(251,191,36,0.12)'  },
  high:   { label: 'High',   color: '#f97316', bg: 'rgba(249,115,22,0.12)'  },
  urgent: { label: 'Urgent', color: '#f87171', bg: 'rgba(248,113,113,0.12)' },
};

interface Props {
  type: 'client' | 'invoice' | 'followup' | 'priority';
  value: string;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ type, value, size = 'md' }: Props) {
  let cfg: { label: string; color: string; bg: string };
  if (type === 'client')   cfg = CLIENT_STATUS[value as ClientStatus]   || CLIENT_STATUS.inactive;
  else if (type === 'invoice') cfg = INVOICE_STATUS[value as InvoiceStatus] || INVOICE_STATUS.draft;
  else if (type === 'priority') cfg = PRIORITY_MAP[value as Priority]   || PRIORITY_MAP.medium;
  else cfg = { label: value, color: '#8896b3', bg: 'rgba(136,150,179,0.12)' };

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: size === 'sm' ? '2px 8px' : '3px 10px',
      borderRadius: 20,
      fontSize: size === 'sm' ? 10 : 11,
      fontWeight: 600,
      letterSpacing: '0.04em',
      color: cfg.color,
      background: cfg.bg,
      border: `1px solid ${cfg.color}33`,
      whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.color, flexShrink: 0 }} />
      {cfg.label}
    </span>
  );
}