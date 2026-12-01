export function Icon({
  name = "shield",
  size = 24,
}: {
  name?: "shield" | "arrow" | "check" | "lock" | "activity" | "chevron";
  size?: number;
}) {
  const paths = {
    shield: (
      <>
        <path d="M12 3 21 7v6c0 5-9 9-9 9s-9-4-9-9V7Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    arrow: (
      <>
        <path d="M4 12h16m-6-6 6 6-6 6" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="3" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" />
      </>
    ),
    activity: <path d="M2 12h5l3-8 4 16 3-8h5" />,
    chevron: <path d="m9 5 7 7-7 7" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
