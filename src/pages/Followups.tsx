// src/pages/Followups.tsx
import { useEffect, useState, useCallback } from 'react';
import { followupService } from '../lib/followupService';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import type { Followup, FollowupStatus, Priority } from '../types';

const PRIORITIES: Priority[] = ['low','medium','high','urgent'];

function FollowupModal({ followup, onClose, onSave }: {
  followup?: Followup | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}) {
  const [form, setForm] = useState({
    clientName: followup?.clientName || '',
    clientId:   followup?.clientId   || '',
    status:     followup?.status     || 'pending' as FollowupStatus,
    priority:   followup?.priority   || 'medium' as Priority,
    note:       followup?.note       || '',
    dueDate:    typeof followup?.dueDate==='string' ? followup.dueDate : '',
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const handleSave = async () => {
    if (!form.clientName || !form.note) { setErr('Client name and note are required'); return; }
    setSaving(true); setErr('');
    try { await onSave(form); onClose(); }
    catch (e: any) { setErr(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e=>e.stopPropagation()}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
          <h2 style={{ fontSize:18, fontWeight:700, color:'var(--text-primary)' }}>{followup ? 'Edit Follow-up' : 'New Follow-up'}</h2>
          <button onClick={onClose} className="btn btn-ghost" style={{ padding:'6px 10px', fontSize:16 }}>✕</button>
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div className="field">
            <label>Client Name *</label>
            <input value={form.clientName} onChange={e=>setForm(p=>({...p,clientName:e.target.value}))} placeholder="Jane Doe" />
          </div>
          <div className="field">
            <label>Note *</label>
            <textarea value={form.note} onChange={e=>setForm(p=>({...p,note:e.target.value}))} rows={3} placeholder="What needs to be done?" style={{ resize:'vertical' }} />
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
            <div className="field">
              <label>Priority</label>
              <select value={form.priority} onChange={e=>setForm(p=>({...p,priority:e.target.value as Priority}))} style={{ padding:'10px 14px' }}>
                {PRIORITIES.map(p=><option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value as FollowupStatus}))} style={{ padding:'10px 14px' }}>
                {(['pending','done','snoozed'] as FollowupStatus[]).map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Due Date</label>
            <input type="date" value={form.dueDate} onChange={e=>setForm(p=>({...p,dueDate:e.target.value}))} />
          </div>
        </div>

        {err && <div style={{ marginTop:10, padding:'10px 14px', borderRadius:'var(--radius-md)', background:'rgba(248,113,113,0.1)', border:'1px solid rgba(248,113,113,0.25)', color:'var(--red)', fontSize:13 }}>{err}</div>}

        <div style={{ display:'flex', gap:10, marginTop:24 }}>
          <button onClick={onClose} className="btn btn-ghost" style={{ flex:1 }}>Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary" style={{ flex:2 }}>
            {saving ? 'Saving…' : followup ? 'Save Changes' : 'Add Follow-up'}
          </button>
        </div>
      </div>
    </div>
  );
}

const PRIORITY_ORDER: Record<Priority,number> = { urgent:0, high:1, medium:2, low:3 };

export default function Followups() {
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [loading, setLoading]     = useState(true);
  const [statusFilter, setStatusFilter] = useState<FollowupStatus|'all'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing]     = useState<Followup|null>(null);

  const load = useCallback(async () => {
    try {
      const data = await followupService.getAllFollowups();
      setFollowups(data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = (statusFilter==='all' ? followups : followups.filter(f=>f.status===statusFilter))
    .sort((a,b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  const markDone = async (id: string) => {
    await followupService.updateFollowup(id, { status: 'done' });
    setFollowups(prev => prev.map(f => f.id===id ? {...f,status:'done'} : f));
  };

  const handleSave = async (data: any) => {
    if (editing) await followupService.updateFollowup(editing.id, data);
    else         await followupService.createFollowup(data);
    await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete follow-up?')) return;
    await followupService.deleteFollowup(id);
    setFollowups(prev=>prev.filter(f=>f.id!==id));
  };

  const pending = followups.filter(f=>f.status==='pending').length;
  const urgent  = followups.filter(f=>f.status==='pending'&&f.priority==='urgent').length;

  return (
    <div style={{ padding:'32px 36px', maxWidth:1100, margin:'0 auto' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:'-0.5px', color:'var(--text-primary)', marginBottom:4 }}>Follow-ups</h1>
          <p style={{ color:'var(--text-secondary)', fontSize:14 }}>
            {pending} pending · <span style={{ color:'var(--red)', fontWeight:600 }}>{urgent} urgent</span>
          </p>
        </div>
        <button className="btn btn-primary" onClick={()=>{setEditing(null);setShowModal(true);}}>+ Add Follow-up</button>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:6, marginBottom:20 }}>
        {(['all','pending','done','snoozed'] as const).map(s => (
          <button key={s} onClick={()=>setStatusFilter(s)} style={{
            padding:'7px 14px', borderRadius:'var(--radius-md)', border:'1px solid', fontSize:13, fontWeight:500, cursor:'pointer',
            borderColor: statusFilter===s ? 'var(--accent)' : 'var(--border-muted)',
            background:  statusFilter===s ? 'rgba(91,141,238,0.1)' : 'rgba(255,255,255,0.03)',
            color:       statusFilter===s ? 'var(--accent)' : 'var(--text-secondary)',
            textTransform:'capitalize',
          }}>{s}</button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign:'center', padding:'60px 0', color:'var(--text-muted)' }}>
              <div style={{ fontSize:40, marginBottom:12 }}>🎉</div>
              <p>No follow-ups here!</p>
            </div>
          ) : filtered.map(f => {
            const dueStr = typeof f.dueDate==='string' ? f.dueDate : (f.dueDate as any)?.toDate?.()?.toLocaleDateString() || '—';
            const overdue = f.status==='pending' && f.dueDate && new Date(dueStr) < new Date();
            return (
              <div key={f.id} className="card" style={{
                padding:'16px 20px', display:'flex', alignItems:'center', gap:14,
                borderColor: overdue ? 'rgba(248,113,113,0.25)' : undefined,
                background: f.status==='done' ? 'rgba(255,255,255,0.01)' : undefined,
                opacity: f.status==='done' ? 0.6 : 1,
              }}>
                <button onClick={()=>markDone(f.id)} title="Mark done" style={{
                  width:22, height:22, borderRadius:'50%', flexShrink:0,
                  border: f.status==='done' ? '2px solid var(--green)' : '2px solid var(--border-muted)',
                  background: f.status==='done' ? 'rgba(52,211,153,0.15)' : 'transparent',
                  cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12,
                  color:'var(--green)',
                }}>
                  {f.status==='done' ? '✓' : ''}
                </button>

                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
                    <span style={{ fontWeight:600, color:'var(--text-primary)', fontSize:14 }}>{f.clientName}</span>
                    <StatusBadge type="priority" value={f.priority} size="sm" />
                    {overdue && <span style={{ fontSize:10, color:'var(--red)', fontWeight:600, letterSpacing:'0.05em' }}>OVERDUE</span>}
                  </div>
                  <div style={{ fontSize:13, color:'var(--text-secondary)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{f.note}</div>
                </div>

                <div style={{ fontSize:12, color: overdue ? 'var(--red)' : 'var(--text-muted)', flexShrink:0 }}>
                  {dueStr}
                </div>

                <div style={{ display:'flex', gap:6 }}>
                  <button className="btn btn-ghost" style={{ padding:'5px 10px', fontSize:12 }} onClick={()=>{setEditing(f);setShowModal(true);}}>Edit</button>
                  <button className="btn btn-danger" style={{ padding:'5px 10px', fontSize:12 }} onClick={()=>handleDelete(f.id)}>Del</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && <FollowupModal followup={editing} onClose={()=>{setShowModal(false);setEditing(null);}} onSave={handleSave} />}
    </div>
  );
}