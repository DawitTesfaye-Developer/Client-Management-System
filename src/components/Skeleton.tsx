// src/components/Skeleton.tsx
interface Props { width?: string | number; height?: number; borderRadius?: number; style?: React.CSSProperties; }
export default function Skeleton({ width = '100%', height = 16, borderRadius = 6, style }: Props) {
  return (
    <div className="skeleton" style={{ width, height, borderRadius, flexShrink: 0, ...style }} />
  );
}

export function ClientCardSkeleton() {
  return (
    <div className="card" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 16 }}>
      <Skeleton width={44} height={44} borderRadius={22} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Skeleton width="40%" height={14} />
        <Skeleton width="60%" height={12} />
      </div>
      <Skeleton width={60} height={20} borderRadius={10} />
    </div>
  );
}

export function StatCardSkeleton() {
  return (
    <div className="stat-card">
      <Skeleton width="30%" height={12} style={{ marginBottom: 12 }} />
      <Skeleton width="55%" height={28} style={{ marginBottom: 8 }} />
      <Skeleton width="45%" height={11} />
    </div>
  );
}