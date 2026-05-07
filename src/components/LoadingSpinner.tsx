// src/components/LoadingSpinner.tsx
interface Props { size?: number; color?: string; }
export default function LoadingSpinner({ size = 32, color = 'var(--accent)' }: Props) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '48px 0' }}>
      <div style={{
        width: size, height: size, borderRadius: '50%',
        border: `3px solid rgba(91,141,238,0.15)`,
        borderTopColor: color,
        animation: 'spin 0.75s linear infinite',
      }} />
    </div>
  );
}