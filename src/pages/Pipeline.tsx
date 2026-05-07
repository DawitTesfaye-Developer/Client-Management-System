// src/pages/Pipeline.tsx
import { useEffect, useState } from 'react';
import { clientService } from '../lib/clientService';
import type { Client, ClientStatus } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

const COLUMNS: { status: ClientStatus; label: string; color: string }[] = [
  { status: 'pipeline', label: '🔮 Pipeline',  color: '#f97316' },
  { status: 'active',   label: '✅ Active',    color: '#34d399' },
  { status: 'inactive', label: '⏸ Inactive',  color: '#8896b3' },
  { status: 'churned',  label: '❌ Churned',   color: '#f87171' },
];

function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
  const hue = name.split('').reduce((a,c)=>a+c.charCodeAt(0),0) % 360;
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: `hsl(${hue},42%,20%)`, border: `1px solid hsl(${hue},42%,32%)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size*0.35, fontWeight: 700, color: `hsl(${hue},65%,72%)`,
    }}>{initials}</div>
  );
}

function ClientCard({ client, onMove }: { client: Client; onMove: (id: string, status: ClientStatus) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
      borderRadius: 'var(--radius-md)', padding: '14px 16px',
      transition: 'border-color 0.15s, box-shadow 0.15s',
      position: 'relative',
    }}
      onMouseEnter={e => { e.currentTarget.style.borderColor='var(--border-muted)'; e.currentTarget.style.boxShadow='0 4px 16px rgba(0,0,0,0.3)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border-subtle)'; e.currentTarget.style.boxShadow='none'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <Avatar name={client.name} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{client.name}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{client.email}</div>
        </div>
        <div style={{ position: 'relative' }}>
          <button onClick={()=>setMenuOpen(p=>!p)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>⋯</button>
          {menuOpen && (
            <div style={{
              position: 'absolute', right: 0, top: '100%', zIndex: 20,
              background: 'var(--bg-overlay)', border: '1px solid var(--border-muted)',
              borderRadius: 'var(--radius-md)', padding: 6, minWidth: 140,
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            }}>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', padding: '4px 8px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Move to</p>
              {COLUMNS.filter(c=>c.status!==client.status).map(({ status, label }) => (
                <button key={status} onClick={()=>{ onMove(client.id, status); setMenuOpen(false); }} style={{
                  display: 'block', width: '100%', padding: '7px 10px', textAlign: 'left',
                  background: 'none', border: 'none', color: 'var(--text-secondary)',
                  fontSize: 13, cursor: 'pointer', borderRadius: 6,
                }}
                  onMouseEnter={e=>(e.currentTarget.style.background='rgba(255,255,255,0.06)')}
                  onMouseLeave={e=>(e.currentTarget.style.background='none')}
                >{label}</button>
              ))}
            </div>
          )}
        </div>
      </div>
      {client.company && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>🏢 {client.company}</div>
      )}
      {client.value && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 12, fontWeight: 700, color: '#f97316',
          background: 'rgba(249,115,22,0.1)', padding: '3px 8px', borderRadius: 6,
        }}>
          $ {client.value.toLocaleString()}
        </div>
      )}
      {(client.tags || []).length > 0 && (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 8 }}>
          {(client.tags || []).slice(0,3).map(t => (
            <span key={t} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 20, background: 'rgba(91,141,238,0.1)', color: 'var(--accent)' }}>{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Pipeline() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    clientService.getAllClients(false).then(data => {
      setClients(data);
      setLoading(false);
    });
  }, []);

  const handleMove = async (id: string, status: ClientStatus) => {
    await clientService.updateClient(id, { status });
    setClients(prev => prev.map(c => c.id === id ? { ...c, status } : c));
  };

  const totalPipelineValue = clients
    .filter(c => c.status === 'pipeline')
    .reduce((s, c) => s + (c.value || 0), 0);

  if (loading) return <LoadingSpinner />;

  return (
    <div style={{ padding: '32px 36px', maxWidth: 1400, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.5px', color: 'var(--text-primary)', marginBottom: 4 }}>Pipeline</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
          {clients.filter(c=>c.status==='pipeline').length} prospects · <span style={{ color: 'var(--orange)', fontWeight: 600 }}>${totalPipelineValue.toLocaleString()}</span> potential value
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, alignItems: 'start' }}>
        {COLUMNS.map(({ status, label, color }) => {
          const colClients = clients.filter(c => c.status === status);
          const colValue   = colClients.reduce((s,c) => s+(c.value||0),0);
          return (
            <div key={status} style={{
              background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)', overflow: 'hidden',
            }}>
              {/* Column Header */}
              <div style={{
                padding: '16px 18px', borderBottom: '1px solid var(--border-subtle)',
                background: `${color}08`,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{label}</span>
                  <span style={{
                    width: 22, height: 22, borderRadius: 7,
                    background: `${color}20`, color, fontSize: 12, fontWeight: 700,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>{colClients.length}</span>
                </div>
                {colValue > 0 && (
                  <div style={{ fontSize: 12, color, fontWeight: 600 }}>${colValue.toLocaleString()}</div>
                )}
              </div>

              {/* Cards */}
              <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 200 }}>
                {colClients.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-muted)', fontSize: 13 }}>
                    No clients
                  </div>
                ) : (
                  colClients.map(c => (
                    <ClientCard key={c.id} client={c} onMove={handleMove} />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}