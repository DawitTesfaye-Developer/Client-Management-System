// src/pages/Dashboard.tsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { clientService } from '../lib/clientService';
import { invoiceService } from '../lib/invoiceService';
import { followupService } from '../lib/followupService';
import { StatCardSkeleton } from '../components/Skeleton';
import StatusBadge from '../components/StatusBadge';
import type { Client, Invoice, Followup } from '../types';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent: string;
  icon: string;
  animDelay?: number;
}

function StatCard({ label, value, sub, accent, icon, animDelay = 0 }: StatCardProps) {
  return (
    <div className="stat-card animate-fadeUp" style={{ animationDelay: `${animDelay}ms` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          {label}
        </span>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: `${accent}15`, border: `1px solid ${accent}25`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
        }}>
          {icon}
        </div>
      </div>
      <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-1px', marginBottom: 4 }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sub}</div>}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: accent, borderRadius: '18px 18px 0 0', opacity: 0.7 }} />
    </div>
  );
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ height: 4, borderRadius: 4, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.6s ease' }} />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading]       = useState(true);
  const [clients, setClients]       = useState<Client[]>([]);
  const [invoices, setInvoices]     = useState<Invoice[]>([]);
  const [followups, setFollowups]   = useState<Followup[]>([]);
  const [error, setError]           = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [c, i, f] = await Promise.all([
          clientService.getAllClients(),
          invoiceService.getAllInvoices(),
          followupService.getAllFollowups(),
        ]);
        setClients(c); setInvoices(i); setFollowups(f);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const totalInvoiced = invoices.reduce((s, i) => s + i.amount, 0);
  const totalPaid     = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.amount, 0);
  const overdue       = invoices.filter(i => i.status === 'overdue').length;
  const pipelineVal   = clients.filter(c => c.status === 'pipeline').reduce((s, c) => s + (c.value || 0), 0);
  const pendingFU     = followups.filter(f => f.status === 'pending').length;
  const activeClients = clients.filter(c => c.status === 'active').length;

  const recentClients   = [...clients].sort((a, b) => {
    const da = typeof a.createdAt === 'string' ? new Date(a.createdAt) : (a.createdAt as any).toDate?.() || new Date(0);
    const db2 = typeof b.createdAt === 'string' ? new Date(b.createdAt) : (b.createdAt as any).toDate?.() || new Date(0);
    return db2.getTime() - da.getTime();
  }).slice(0, 5);

  const urgentFollowups = followups.filter(f => f.status === 'pending' && f.priority === 'urgent').slice(0, 4);

  if (error) return (
    <div style={{ padding: 32 }}>
      <div className="card" style={{ padding: 24, borderColor: 'rgba(248,113,113,0.3)' }}>
        <p style={{ color: 'var(--red)', marginBottom: 8, fontWeight: 600 }}>⚠️ {error}</p>
        {error.toLowerCase().includes('permission') && (
          <pre style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)', background: 'rgba(0,0,0,0.3)', padding: 12, borderRadius: 8 }}>
            {`rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /{document=**} {\n      allow read, write: if request.auth != null;\n    }\n  }\n}`}
          </pre>
        )}
      </div>
    </div>
  );

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1280, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 36 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.6px', color: 'var(--text-primary)', marginBottom: 4 }}>
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
          <span style={{ color: 'var(--accent)' }}>{user?.displayName?.split(' ')[0]}</span> 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 32 }}>
          {[...Array(4)].map((_,i) => <StatCardSkeleton key={i} />)}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 32 }}>
          <StatCard label="Total Clients"    value={clients.length}             sub={`${activeClients} active`}        accent="#5b8dee" icon="👤" animDelay={0}   />
          <StatCard label="Pipeline Value"   value={`$${pipelineVal.toLocaleString()}`} sub={`${clients.filter(c=>c.status==='pipeline').length} prospects`} accent="#f97316" icon="◈" animDelay={60}  />
          <StatCard label="Revenue Collected" value={`$${totalPaid.toLocaleString()}`}   sub={`of $${totalInvoiced.toLocaleString()} invoiced`}             accent="#34d399" icon="◻" animDelay={120} />
          <StatCard label="Pending Actions"  value={pendingFU + overdue}        sub={`${overdue} overdue invoices`}    accent="#fbbf24" icon="◷" animDelay={180} />
        </div>
      )}

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>

        {/* Recent Clients */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Recent Clients</h2>
            <Link to="/clients" style={{ fontSize: 13, color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }}>View all →</Link>
          </div>
          {loading ? (
            <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[...Array(5)].map((_,i) => (
                <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div className="skeleton" style={{ width: 38, height: 38, borderRadius: '50%' }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="skeleton" style={{ height: 12, width: '45%' }} />
                    <div className="skeleton" style={{ height: 11, width: '60%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : recentClients.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
              No clients yet. <Link to="/clients" style={{ color: 'var(--accent)' }}>Add your first →</Link>
            </div>
          ) : (
            <table className="table">
              <thead><tr>
                <th>Client</th><th>Status</th><th>Value</th><th>Added</th>
              </tr></thead>
              <tbody>
                {recentClients.map(c => {
                  const initials = c.name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
                  const hue = c.name.split('').reduce((a,ch)=>a+ch.charCodeAt(0),0)%360;
                  const dateStr = typeof c.createdAt === 'string'
                    ? new Date(c.createdAt).toLocaleDateString()
                    : (c.createdAt as any)?.toDate?.()?.toLocaleDateString() || '—';
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: '50%',
                            background: `hsl(${hue},45%,22%)`,
                            border: `1px solid hsl(${hue},45%,32%)`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 12, fontWeight: 700, color: `hsl(${hue},70%,75%)`, flexShrink: 0,
                          }}>{initials}</div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{c.name}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.email}</div>
                          </div>
                        </div>
                      </td>
                      <td><StatusBadge type="client" value={c.status} size="sm" /></td>
                      <td style={{ color: 'var(--orange)', fontWeight: 600 }}>
                        {c.value ? `$${c.value.toLocaleString()}` : '—'}
                      </td>
                      <td style={{ fontSize: 12 }}>{dateStr}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Client breakdown */}
          <div className="card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 18 }}>Client Breakdown</h3>
            {[
              { label: 'Active',   count: clients.filter(c=>c.status==='active').length,   color: '#34d399' },
              { label: 'Pipeline', count: clients.filter(c=>c.status==='pipeline').length, color: '#f97316' },
              { label: 'Inactive', count: clients.filter(c=>c.status==='inactive').length, color: '#8896b3' },
              { label: 'Churned',  count: clients.filter(c=>c.status==='churned').length,  color: '#f87171' },
            ].map(({ label, count, color }) => (
              <div key={label} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color }}>{count}</span>
                </div>
                <MiniBar value={count} max={clients.length} color={color} />
              </div>
            ))}
          </div>

          {/* Urgent follow-ups */}
          <div className="card" style={{ padding: 22, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Urgent Follow-ups</h3>
              <Link to="/followups" style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}>See all</Link>
            </div>
            {urgentFollowups.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                🎉 No urgent items
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {urgentFollowups.map(f => {
                  const dueStr = typeof f.dueDate === 'string'
                    ? new Date(f.dueDate).toLocaleDateString()
                    : (f.dueDate as any)?.toDate?.()?.toLocaleDateString() || '—';
                  return (
                    <div key={f.id} style={{
                      padding: '12px 14px', borderRadius: 'var(--radius-md)',
                      background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.15)',
                    }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 3 }}>{f.clientName}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.note}</div>
                      <div style={{ fontSize: 11, color: 'var(--red)' }}>Due {dueStr}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Invoice summary */}
          <div className="card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>Invoices</h3>
              <Link to="/invoices" style={{ fontSize: 12, color: 'var(--accent)', textDecoration: 'none' }}>View all</Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { label: 'Total invoiced', value: `$${totalInvoiced.toLocaleString()}`, color: 'var(--text-primary)' },
                { label: 'Collected',      value: `$${totalPaid.toLocaleString()}`,     color: 'var(--green)' },
                { label: 'Outstanding',    value: `$${(totalInvoiced-totalPaid).toLocaleString()}`, color: 'var(--orange)' },
                { label: 'Overdue',        value: overdue,                              color: 'var(--red)' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}