export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="4" stroke="#6B9AC4" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="5.5" stroke="#DFE5F7" strokeWidth="1.5" />
      <path
        d="M12 6.5V12L15.5 14"
        stroke="#6B9AC4"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
