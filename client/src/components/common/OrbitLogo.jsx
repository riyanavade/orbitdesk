export const OrbitLogo = ({ size = 34, showText = true }) => (
  <span className="brand-mark">
    <span className="brand-icon" style={{ width: size, height: size }}>
      <svg
        width={Math.round(size * 0.68)}
        height={Math.round(size * 0.68)}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="14" cy="14" r="5" stroke="#FFFFFF" strokeWidth="2.2" />
        <ellipse
          cx="14"
          cy="14"
          rx="11"
          ry="4.8"
          transform="rotate(-28 14 14)"
          stroke="#99F6E4"
          strokeWidth="1.8"
        />
        <circle cx="22.8" cy="9.4" r="2.1" fill="#5EEAD4" />
      </svg>
    </span>
    {showText && (
      <span>
        Orbit<span style={{ color: 'var(--accent)' }}>Desk</span>
      </span>
    )}
  </span>
);

export default OrbitLogo;
