// src/pages/Invoices.tsx
import { useEffect, useState, useCallback } from 'react';
import { invoiceService } from '../lib/invoiceService';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import type { Invoice, InvoiceStatus, InvoiceItem } from '../types';

const STATUSES: InvoiceStatus[] = ['draft','sent','paid','overdue','cancelled'];

function InvoiceModal({ invoice, onClose, onSave }: {
  invoice?: Invoice | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}) {
  const [form, setForm] = useState({
    clientName: invoice?.clientName || '',
    clientId:   invoice?.clientId   || '',
    number:     invoice?.number     || `INV-${String(Date.now()).slice(-4)}`,
    status:     invoice?.status     || 'draft' as InvoiceStatus,
    currency:   invoice?.currency   || 'USD',
    dueDate:    typeof invoice?.dueDate === 'string' ? invoice.dueDate : '',
    notes:      invoice?.notes      || '',
    items:      invoice?.items      || [{ description: '', quantity: 1, unitPrice: 0 }] as InvoiceItem[],
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const total = form.items.reduce((s, i) => s + (i.quantity * i.unitPrice), 0);

  const updateItem = (idx: number, key: keyof InvoiceItem, val: any) =>
    setForm(p => ({ ...p, items: p.items.map((it,i) => i===idx ? { ...it, [key]: val } : it) }));

  const addItem = () => setForm(p => ({ ...p, items: [...p.items, { description: '', quantity: 1, unitPrice: 0 }] }));
  const removeItem = (idx: number) => setForm(p => ({ ...p, items: p.items.filter((_,i)=>i!==idx) }));

  const handleSave = async () => {
    if (!form.clientName) { setErr('Client name required'); return; }
    setSaving(true); setErr('');
    try {
      await onSave({ ...form, amount: total });
      onClose();
    } catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e=>e.stopPropagation()} style={{ maxWidth: 600, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color:'var(--text-primary)' }}>{invoice ? 'Edit Invoice' : 'New Invoice'}</h2>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding:'6px 10px', fontSize:16 }}>✕</button>
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
          <div className="field">
            <label>Invoice #</label>
            <input value={form.number} onChange={e=>setForm(p=>({...p,number:e.target.value}))} />
          </div>
          <div className="field">
            <label>Status</label>
            <select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value as InvoiceStatus}))} style={{padding:'10px 14px'}}>
              {STATUSES.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select>
          </div>
          <div className="field" style={{ gridColumn:'1/-1' }}>
            <label>Client Name *</label>
            <input value={form.clientName} onChange={e=>setForm(p=>({...p,clientName:e.target.value}))} placeholder="Acme Corp" />
          </div>
          <div className="field">
            <label>Due Date</label>
            <input type="date" value={form.dueDate} onChange={e=>setForm(p=>({...p,dueDate:e.target.value}))} />
          </div>
          <div className="field">
            <label>Currency</label>
            <select value={form.currency} onChange={e=>setForm(p=>({...p,currency:e.target.value}))} style={{padding:'10px 14px'}}>
              {['USD','EUR','GBP','ETB'].map(c=><option key={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* Line items */}
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color:'var(--text-muted)', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:10 }}>Line Items</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {form.items.map((item, idx) => (
              <div key={idx} style={{ display:'grid', gridTemplateColumns:'1fr 80px 100px 32px', gap:8, alignItems:'center' }}>
                <input value={item.description} onChange={e=>updateItem(idx,'description',e.target.value)} placeholder="Description" style={{ padding:'8px 12px', fontSize:13 }} />
                <input type="number" value={item.quantity} onChange={e=>updateItem(idx,'quantity',Number(e.target.value))} min={1} style={{ padding:'8px 10px', fontSize:13, textAlign:'center' }} />
                <input type="number" value={item.unitPrice} onChange={e=>updateItem(idx,'unitPrice',Number(e.target.value))} min={0} step={0.01} style={{ padding:'8px 10px', fontSize:13 }} />
                <button onClick={()=>removeItem(idx)} style={{ background:'none', border:'none', color:'var(--red)', cursor:'pointer', fontSize:16 }}>✕</button>
              </div>
            ))}
          </div>
          <button onClick={addItem} className="btn btn-ghost" style={{ marginTop: 8, padding:'7px 14px', fontSize:13 }}>+ Add item</button>
        </div>

        <div style={{ marginTop: 16, padding:'14px 16px', borderRadius:'var(--radius-md)', background:'rgba(52,211,153,0.07)', border:'1px solid rgba(52,211,153,0.15)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span style={{ fontSize:14, color:'var(--text-secondary)' }}>Total</span>
          <span style={{ fontSize:20, fontWeight:700, color:'var(--green)' }}>{form.currency} {total.toFixed(2)}</span>
        </div>

        <div className="field" style={{ marginTop:14 }}>
          <label>Notes</label>
          <textarea value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))} rows={2} style={{ resize:'vertical' }} />
        </div>

        {err && <div style={{ marginTop:10, padding:'10px 14px', borderRadius:'var(--radius-md)', background:'rgba(248,113,113,0.1)', border:'1px solid rgba(248,113,113,0.25)', color:'var(--red)', fontSize:13 }}>{err}</div>}

        <div style={{ display:'flex', gap:10, marginTop:22 }}>
          <button onClick={onClose} className="btn btn-ghost" style={{ flex:1 }}>Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary" style={{ flex:2 }}>
            {saving ? 'Saving…' : invoice ? 'Save Changes' : 'Create Invoice'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Invoices() {
  const [invoices, setInvoices]   = useState<Invoice[]>([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState<InvoiceStatus|'all'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]     = useState<Invoice|null>(null);

  const load = useCallback(async () => {
    try {
      const data = await invoiceService.getAllInvoices();
      setInvoices(data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === 'all' ? invoices : invoices.filter(i=>i.status===filter);
  const totalPaid = invoices.filter(i=>i.status==='paid').reduce((s,i)=>s+i.amount,0);
  const outstanding = invoices.filter(i=>['sent','overdue'].includes(i.status)).reduce((s,i)=>s+i.amount,0);

  const handleSave = async (data: any) => {
    if (editing) await invoiceService.updateInvoice(editing.id, data);
    else         await invoiceService.createInvoice(data);
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete invoice?')) return;
    await invoiceService.deleteInvoice(id);
    setInvoices(prev=>prev.filter(i=>i.id!==id));
  };

  return (
    <div style={{ padding:'32px 36px', maxWidth:1280, margin:'0 auto' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:'-0.5px', color:'var(--text-primary)', marginBottom:4 }}>Invoices</h1>
          <p style={{ color:'var(--text-secondary)', fontSize:14 }}>
            <span style={{ color:'var(--green)', fontWeight:600 }}>${totalPaid.toLocaleString()}</span> collected ·{' '}
            <span style={{ color:'var(--orange)', fontWeight:600 }}>${outstanding.toLocaleString()}</span> outstanding
          </p>
        </div>
        <button className="btn btn-primary" onClick={()=>{setEditing(null);setShowModal(true);}}>+ New Invoice</button>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:6, marginBottom:20, flexWrap:'wrap' }}>
        {(['all',...STATUSES] as const).map(s => (
          <button key={s} onClick={()=>setFilter(s)} style={{
            padding:'7px 14px', borderRadius:'var(--radius-md)', border:'1px solid', fontSize:13, fontWeight:500, cursor:'pointer', transition:'all 0.15s',
            borderColor: filter===s ? 'var(--accent)' : 'var(--border-muted)',
            background:  filter===s ? 'rgba(91,141,238,0.1)' : 'rgba(255,255,255,0.03)',
            color:       filter===s ? 'var(--accent)' : 'var(--text-secondary)',
            textTransform:'capitalize',
          }}>{s}</button>
        ))}
      </div>

      <div className="card" style={{ overflow:'hidden', padding:0 }}>
        {loading ? <LoadingSpinner /> : filtered.length===0 ? (
          <div style={{ padding:'60px 0', textAlign:'center', color:'var(--text-muted)' }}>
            <div style={{ fontSize:36, marginBottom:12 }}>◻</div>
            <p>No invoices found</p>
          </div>
        ) : (
          <table className="table">
            <thead><tr>
              <th>Invoice #</th><th>Client</th><th>Status</th><th>Amount</th><th>Due Date</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {filtered.map(inv => {
                const dueStr = typeof inv.dueDate==='string' ? inv.dueDate : (inv.dueDate as any)?.toDate?.()?.toLocaleDateString() || '—';
                return (
                  <tr key={inv.id}>
                    <td style={{ fontFamily:'var(--font-mono)', fontSize:13, color:'var(--accent)' }}>{inv.number}</td>
                    <td style={{ fontWeight:500, color:'var(--text-primary)' }}>{inv.clientName}</td>
                    <td><StatusBadge type="invoice" value={inv.status} size="sm" /></td>
                    <td style={{ fontWeight:700, color:'var(--text-primary)' }}>{inv.currency} {inv.amount.toLocaleString()}</td>
                    <td style={{ fontSize:13 }}>{dueStr}</td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn btn-ghost" style={{ padding:'5px 10px', fontSize:12 }} onClick={()=>{setEditing(inv);setShowModal(true);}}>Edit</button>
                        <button className="btn btn-danger" style={{ padding:'5px 10px', fontSize:12 }} onClick={()=>handleDelete(inv.id)}>Del</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <InvoiceModal invoice={editing} onClose={()=>{setShowModal(false);setEditing(null);}} onSave={handleSave} />}
    </div>
  );
}