export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="9" y="3" width="18" height="24" rx="4" fill="#C9F25B" stroke="#1B1530" strokeWidth="2" transform="rotate(12 18 15)" />
      <rect x="5" y="5" width="18" height="24" rx="4" fill="#FFFFFF" stroke="#1B1530" strokeWidth="2" />
      <path d="M10 13h8M10 18h5" stroke="#1B1530" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="18" cy="23" r="2.4" fill="#2F8F83" />
    </svg>
  );
}
