// src/pages/Clients.tsx
import { useEffect, useState, useCallback } from 'react';
import { clientService } from '../lib/clientService';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import type { Client, ClientStatus } from '../types';

const STATUSES: ClientStatus[] = ['active', 'pipeline', 'inactive', 'churned'];

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const hue = name.split('').reduce((a,c)=>a+c.charCodeAt(0),0) % 360;
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: `hsl(${hue},42%,20%)`, border: `1px solid hsl(${hue},42%,32%)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size*0.34, fontWeight: 700, color: `hsl(${hue},65%,72%)`,
    }}>{initials}</div>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function ClientModal({ client, onClose, onSave }: {
  client?: Client | null;
  onClose: () => void;
  onSave: (data: Omit<Client,'id'|'organizationId'|'createdAt'|'updatedAt'>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name:    client?.name    || '',
    email:   client?.email   || '',
    phone:   (client as any)?.phone   || '',
    company: (client as any)?.company || '',
    website: (client as any)?.website || '',
    status:  client?.status  || 'pipeline' as ClientStatus,
    value:   (client?.value  || '') as any,
    notes:   (client as any)?.notes   || '',
    tags:    (client?.tags || []).join(', '),
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState('');

  const f = (k: string) => (e: any) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim()) { setErr('Name is required'); return; }
    if (!form.email.trim()) { setErr('Email is required'); return; }
    setSaving(true); setErr('');
    try {
      await onSave({
        name: form.name.trim(),
        email: form.email.toLowerCase().trim(),
        phone: form.phone,
        company: form.company,
        website: form.website,
        status: form.status,
        value: form.value ? Number(form.value) : undefined,
        notes: form.notes,
        tags: form.tags ? form.tags.split(',').map((t:string)=>t.trim()).filter(Boolean) : [],
      } as any);
      onClose();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 560, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
            {client ? 'Edit Client' : 'Add New Client'}
          </h2>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding: '6px 10px', fontSize: 16 }}>✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="field" style={{ gridColumn: '1/-1' }}>
            <label>Full Name *</label>
            <input value={form.name} onChange={f('name')} placeholder="Jane Doe" />
          </div>
          <div className="field">
            <label>Email *</label>
            <input type="email" value={form.email} onChange={f('email')} placeholder="jane@example.com" />
          </div>
          <div className="field">
            <label>Phone</label>
            <input value={form.phone} onChange={f('phone')} placeholder="+1 555 000 0000" />
          </div>
          <div className="field">
            <label>Company</label>
            <input value={form.company} onChange={f('company')} placeholder="Acme Inc." />
          </div>
          <div className="field">
            <label>Website</label>
            <input value={form.website} onChange={f('website')} placeholder="https://acme.com" />
          </div>
          <div className="field">
            <label>Deal Value ($)</label>
            <input type="number" value={form.value} onChange={f('value')} placeholder="0" />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={f('status')} style={{ padding: '10px 14px' }}>
              {STATUSES.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select>
          </div>
          <div className="field" style={{ gridColumn: '1/-1' }}>
            <label>Tags (comma-separated)</label>
            <input value={form.tags} onChange={f('tags')} placeholder="enterprise, saas, referral" />
          </div>
          <div className="field" style={{ gridColumn: '1/-1' }}>
            <label>Notes</label>
            <textarea value={form.notes} onChange={f('notes')} rows={3} placeholder="Any relevant notes…" style={{ resize: 'vertical' }} />
          </div>
        </div>

        {err && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 'var(--radius-md)', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.25)', color: 'var(--red)', fontSize: 13 }}>
            {err}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
          <button onClick={onClose} className="btn btn-ghost" style={{ flex: 1 }}>Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary" style={{ flex: 2 }}>
            {saving ? 'Saving…' : client ? 'Save Changes' : 'Add Client'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function Clients() {
  const [clients, setClients]         = useState<Client[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string|null>(null);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState<ClientStatus|'all'>('all');
  const [showModal, setShowModal]     = useState(false);
  const [editing, setEditing]         = useState<Client|null>(null);
  const [selected, setSelected]       = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await clientService.getAllClients(false);
      setClients(data);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = clients.filter(c => {
    const q = search.toLowerCase();
    const matchQ = !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || (c.company||'').toLowerCase().includes(q);
    const matchS = statusFilter === 'all' || c.status === statusFilter;
    return matchQ && matchS;
  });

  const handleSave = async (data: any) => {
    if (editing) await clientService.updateClient(editing.id, data);
    else         await clientService.createClient(data);
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this client? This cannot be undone.')) return;
    await clientService.deleteClient(id);
    setClients(prev => prev.filter(c => c.id !== id));
  };

  const toggleSelect = (id: string) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1280, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text-primary)', marginBottom: 4 }}>Clients</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{clients.length} total · {clients.filter(c=>c.status==='active').length} active</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true); }}>
          + Add Client
        </button>
      </div>

      {error && (
        <div style={{ marginBottom: 20, padding: '14px 18px', borderRadius: 'var(--radius-md)', background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.25)', color: 'var(--red)', fontSize: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>⚠️ {error}</span>
          <button onClick={load} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', textDecoration: 'underline', fontSize: 13 }}>Retry</button>
        </div>
      )}

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 240, position: 'relative' }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 14 }}>🔍</span>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, company…"
            style={{ width: '100%', padding: '10px 14px 10px 36px', fontSize: 14 }} />
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['all', ...STATUSES] as const).map(s => (
            <button key={s} onClick={()=>setStatusFilter(s)} style={{
              padding: '8px 14px', borderRadius: 'var(--radius-md)', border: '1px solid',
              fontSize: 13, fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
              borderColor: statusFilter===s ? 'var(--accent)' : 'var(--border-muted)',
              background: statusFilter===s ? 'rgba(91,141,238,0.12)' : 'rgba(255,255,255,0.03)',
              color: statusFilter===s ? 'var(--accent)' : 'var(--text-secondary)',
              textTransform: 'capitalize',
            }}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
        {loading ? <LoadingSpinner /> : filtered.length === 0 ? (
          <div style={{ padding: '64px 0', textAlign: 'center' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>👤</div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>{search ? 'No clients match your search' : 'No clients yet'}</p>
            {!search && <button className="btn btn-primary" onClick={()=>{setEditing(null);setShowModal(true);}}>Add your first client</button>}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" onChange={e => setSelected(e.target.checked ? new Set(filtered.map(c=>c.id)) : new Set())}
                    checked={selected.size === filtered.length && filtered.length > 0} />
                </th>
                <th>Client</th>
                <th>Company</th>
                <th>Status</th>
                <th>Value</th>
                <th>Tags</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id}>
                  <td><input type="checkbox" checked={selected.has(c.id)} onChange={()=>toggleSelect(c.id)} /></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar name={c.name} size={36} />
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 14 }}>{c.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{c.company || <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                  <td><StatusBadge type="client" value={c.status} size="sm" /></td>
                  <td style={{ color: 'var(--orange)', fontWeight: 600 }}>
                    {c.value ? `$${c.value.toLocaleString()}` : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {(c.tags || []).slice(0,3).map(t => (
                        <span key={t} style={{ fontSize: 11, padding: '2px 7px', borderRadius: 20, background: 'rgba(91,141,238,0.1)', color: 'var(--accent)', border: '1px solid rgba(91,141,238,0.2)' }}>{t}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={()=>{ setEditing(c); setShowModal(true); }}>Edit</button>
                      <button className="btn btn-danger" style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={()=>handleDelete(c.id)}>Del</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <ClientModal client={editing} onClose={()=>{setShowModal(false);setEditing(null);}} onSave={handleSave} />
      )}
    </div>
  );
}