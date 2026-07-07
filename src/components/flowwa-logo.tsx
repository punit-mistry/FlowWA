export function FlowWAIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="flowwa-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10b981" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#flowwa-grad)" />
      <path
        d="M12 13h16M12 20h10M12 27h7"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="27" cy="20" r="3.5" fill="white" />
      <circle cx="23" cy="27" r="3" fill="white" opacity="0.7" />
    </svg>
  );
}
