export function Icon({
  name,
  className = "",
}: {
  name: "search" | "grid" | "close" | "up" | "down" | "sparkle";
  className?: string;
}) {
  const paths = {
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    up: <path d="m5 15 7-7 7 7" />,
    down: <path d="m5 9 7 7 7-7" />,
    sparkle: (
      <>
        <path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

export function Pokeball({className = ""}: {className?: string}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 100 100"
      fill="none"
    >
      <circle cx="50" cy="50" r="44" stroke="currentColor" strokeWidth="6" />
      <path d="M6 50h27m34 0h27" stroke="currentColor" strokeWidth="6" />
      <circle cx="50" cy="50" r="17" stroke="currentColor" strokeWidth="6" />
      <circle cx="50" cy="50" r="8" fill="currentColor" />
    </svg>
  );
}
