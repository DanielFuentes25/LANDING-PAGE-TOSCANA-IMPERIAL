const PATHS = {
  arrow: "M5 12h14M13 6l6 6-6 6",
  chat: "M5 4.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6.5L8 20.5v-4H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z",
  close: "M6 6l12 12M18 6L6 18",
  phone:
    "M6.5 3.8h2.6l1.4 4-1.9 1.5a12.4 12.4 0 0 0 6.1 6.1l1.5-1.9 4 1.4v2.6a2 2 0 0 1-2.2 2A16 16 0 0 1 4.500 6a2 2 0 0 1 2-2.200z",
  pin: "M12 21s7-6.300 7-11.500A7 7 0 0 0 5 9.500C5 14.700 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  plan: "M4 4h16v16H4zM4 11h7M11 4v4M11 11v3M11 17v3M11 14h4M18 14h2",
  menu: "M4 8h16M4 16h16",
  route:
    "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h7",
  up: "M6 14l6-6 6 6",
  down: "M6 10l6 6 6-6",
  social: "M5 20v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20h18",
  light:
    "M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M4.900 4.900l1.800 1.800M17.300 17.300l1.800 1.800M19.100 4.900l-1.800 1.800M6.700 17.300l-1.800 1.800",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
