// src/pages/Analytics.tsx
import { useEffect, useState } from 'react';
import { clientService } from '../lib/clientService';
import { invoiceService } from '../lib/invoiceService';
import { followupService } from '../lib/followupService';
import LoadingSpinner from '../components/LoadingSpinner';
import type { Client, Invoice } from '../types';

function BarChart({ data, color, maxVal }: { data: { label: string; value: number }[]; color: string; maxVal?: number }) {
  const max = maxVal ?? Math.max(...data.map(d=>d.value), 1);
  return (
    <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:120, padding:'0 4px' }}>
      {data.map(({ label, value }) => (
        <div key={label} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:6, height:'100%' }}>
          <div style={{ flex:1, width:'100%', display:'flex', alignItems:'flex-end' }}>
            <div style={{
              width:'100%', height:`${(value/max)*100}%`, minHeight: value>0?4:0,
              background: color, borderRadius:'4px 4px 0 0',
              transition:'height 0.6s ease',
              boxShadow: value>0 ? `0 0 12px ${color}60` : 'none',
            }} />
          </div>
          <span style={{ fontSize:10, color:'var(--text-muted)', textAlign:'center' }}>{label}</span>
        </div>
      ))}
    </div>
  );
}

function DonutChart({ segments }: { segments: { label: string; value: number; color: string }[] }) {
  const total = segments.reduce((s,x)=>s+x.value,0);
  let offset = 0;
  const r = 50, cx = 60, cy = 60, stroke = 14;
  const circ = 2 * Math.PI * r;

  return (
    <div style={{ display:'flex', alignItems:'center', gap:20 }}>
      <svg width={120} height={120} viewBox="0 0 120 120">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth={stroke} />
        {total === 0 ? (
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        ) : segments.map((seg, i) => {
          if (seg.value === 0) return null;
          const pct = seg.value / total;
          const dash = circ * pct;
          const gap  = circ * (1 - pct);
          const el = (
            <circle key={i} cx={cx} cy={cy} r={r}
              fill="none" stroke={seg.color} strokeWidth={stroke}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={-offset * circ / 360}
              transform={`rotate(-90 ${cx} ${cy})`}
              style={{ transition:'stroke-dasharray 0.6s ease' }}
            />
          );
          offset += pct * 360;
          return el;
        })}
        <text x={cx} y={cy-5} textAnchor="middle" fill="var(--text-primary)" fontSize={18} fontWeight={700} fontFamily="Sora,sans-serif">{total}</text>
        <text x={cx} y={cy+12} textAnchor="middle" fill="var(--text-muted)" fontSize={9} fontFamily="Sora,sans-serif">TOTAL</text>
      </svg>
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {segments.map(s => (
          <div key={s.label} style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:10, height:10, borderRadius:3, background:s.color, flexShrink:0 }} />
            <span style={{ fontSize:12, color:'var(--text-secondary)' }}>{s.label}</span>
            <span style={{ fontSize:12, fontWeight:700, color:'var(--text-primary)', marginLeft:'auto' }}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Analytics() {
  const [clients, setClients]   = useState<Client[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([clientService.getAllClients(false), invoiceService.getAllInvoices()]).then(([c,i]) => {
      setClients(c); setInvoices(i); setLoading(false);
    });
  }, []);

  // Monthly client additions (last 6 months)
  const monthlyClients = (() => {
    const months: { label: string; value: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth()-i);
      const label = d.toLocaleDateString('en-US',{month:'short'});
      const count = clients.filter(c => {
        const cd = typeof c.createdAt==='string' ? new Date(c.createdAt) : (c.createdAt as any)?.toDate?.() || new Date(0);
        return cd.getMonth()===d.getMonth() && cd.getFullYear()===d.getFullYear();
      }).length;
      months.push({ label, value: count });
    }
    return months;
  })();

  // Monthly revenue (last 6 months, paid invoices)
  const monthlyRevenue = (() => {
    const months: { label: string; value: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth()-i);
      const label = d.toLocaleDateString('en-US',{month:'short'});
      const rev = invoices.filter(inv => {
        if (inv.status !== 'paid') return false;
        const id = typeof inv.createdAt==='string' ? new Date(inv.createdAt) : (inv.createdAt as any)?.toDate?.() || new Date(0);
        return id.getMonth()===d.getMonth() && id.getFullYear()===d.getFullYear();
      }).reduce((s,inv)=>s+inv.amount,0);
      months.push({ label, value: rev });
    }
    return months;
  })();

  const clientSegments = [
    { label:'Active',   value: clients.filter(c=>c.status==='active').length,   color:'#34d399' },
    { label:'Pipeline', value: clients.filter(c=>c.status==='pipeline').length, color:'#f97316' },
    { label:'Inactive', value: clients.filter(c=>c.status==='inactive').length, color:'#8896b3' },
    { label:'Churned',  value: clients.filter(c=>c.status==='churned').length,  color:'#f87171' },
  ];

  const invoiceSegments = [
    { label:'Paid',      value: invoices.filter(i=>i.status==='paid').length,      color:'#34d399' },
    { label:'Sent',      value: invoices.filter(i=>i.status==='sent').length,      color:'#5b8dee' },
    { label:'Overdue',   value: invoices.filter(i=>i.status==='overdue').length,   color:'#f87171' },
    { label:'Draft',     value: invoices.filter(i=>i.status==='draft').length,     color:'#8896b3' },
  ];

  const totalRevenue = invoices.filter(i=>i.status==='paid').reduce((s,i)=>s+i.amount,0);
  const outstanding  = invoices.filter(i=>['sent','overdue'].includes(i.status)).reduce((s,i)=>s+i.amount,0);
  const convRate     = clients.length ? Math.round((clients.filter(c=>c.status==='active').length/clients.length)*100) : 0;

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ padding:'32px 36px', maxWidth:1280, margin:'0 auto' }}>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:'-0.5px', color:'var(--text-primary)', marginBottom:4 }}>Analytics</h1>
        <p style={{ color:'var(--text-secondary)', fontSize:14 }}>Business performance at a glance</p>
      </div>

      {/* KPI row */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:14, marginBottom:24 }}>
        {[
          { label:'Total Revenue',  value:`$${totalRevenue.toLocaleString()}`, accent:'#34d399' },
          { label:'Outstanding',    value:`$${outstanding.toLocaleString()}`,  accent:'#f97316' },
          { label:'Total Clients',  value:clients.length,                      accent:'#5b8dee' },
          { label:'Conversion Rate',value:`${convRate}%`,                      accent:'#a78bfa' },
        ].map(({ label, value, accent }) => (
          <div key={label} className="stat-card">
            <div style={{ position:'absolute', top:0,left:0,right:0,height:2, background:accent, borderRadius:'18px 18px 0 0', opacity:0.8 }} />
            <div style={{ fontSize:11, fontWeight:600, color:'var(--text-muted)', letterSpacing:'0.06em', textTransform:'uppercase', marginBottom:12 }}>{label}</div>
            <div style={{ fontSize:28, fontWeight:700, color:accent, letterSpacing:'-0.5px' }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:20 }}>
        <div className="card" style={{ padding:24 }}>
          <h3 style={{ fontSize:14, fontWeight:700, color:'var(--text-primary)', marginBottom:20 }}>New Clients (6 months)</h3>
          <BarChart data={monthlyClients} color="#5b8dee" />
        </div>
        <div className="card" style={{ padding:24 }}>
          <h3 style={{ fontSize:14, fontWeight:700, color:'var(--text-primary)', marginBottom:20 }}>Revenue Collected (6 months)</h3>
          <BarChart data={monthlyRevenue} color="#34d399" />
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div className="card" style={{ padding:24 }}>
          <h3 style={{ fontSize:14, fontWeight:700, color:'var(--text-primary)', marginBottom:20 }}>Client Status Distribution</h3>
          <DonutChart segments={clientSegments} />
        </div>
        <div className="card" style={{ padding:24 }}>
          <h3 style={{ fontSize:14, fontWeight:700, color:'var(--text-primary)', marginBottom:20 }}>Invoice Status Distribution</h3>
          <DonutChart segments={invoiceSegments} />
        </div>
      </div>
    </div>
  );
}