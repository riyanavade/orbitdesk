export const Skeleton = ({ height = 16, width = '100%', radius = 8, style = {} }) => (
  <div
    className="skeleton"
    style={{ height, width, borderRadius: radius, ...style }}
    aria-hidden="true"
  />
);

export const DashboardSkeleton = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
    <div className="grid-stats">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="card stat-card">
          <Skeleton width="55%" height={14} />
          <Skeleton width="40%" height={28} />
          <Skeleton width="70%" height={12} />
        </div>
      ))}
    </div>
    <div className="grid-2">
      <div className="card card-padding">
        <Skeleton width="40%" height={18} style={{ marginBottom: 16 }} />
        <Skeleton height={220} />
      </div>
      <div className="card card-padding">
        <Skeleton width="40%" height={18} style={{ marginBottom: 16 }} />
        <Skeleton height={220} />
      </div>
    </div>
  </div>
);

export default Skeleton;
