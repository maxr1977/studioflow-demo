const paths = {
  dashboard: 'M3 3h7v7H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 14h7v7H3z',
  orders: 'M6 3h12a2 2 0 0 1 2 2v16H4V5a2 2 0 0 1 2-2z M8 8h8 M8 12h8 M8 16h5',
  customers:
    'M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M5 21v-2a7 7 0 0 1 14 0v2 M18 4a3 3 0 0 1 0 6 M21 19v-2a5 5 0 0 0-3-4',
  plus: 'M12 5v14 M5 12h14',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M15 15l6 6',
  arrow: 'M4 12h16 M14 6l6 6-6 6',
  back: 'M20 12H4 M10 6l-6 6 6 6',
  chevron: 'M9 5l7 7-7 7',
  calendar:
    'M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2z M7 3v4 M17 3v4 M3 11h18 M7 15h3',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z M12 7v5l3 2',
  check: 'M5 12l4 4L19 6',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  close: 'M6 6l12 12 M18 6 6 18',
  alert: 'M12 3 2 21h20L12 3z M12 9v5 M12 17v.5',
  edit: 'm15 4 5 5 M4 20l1-6L16 3l5 5L10 19 4 20z',
  review: 'M12 3 3 7v6c0 4 9 8 9 8s9-4 9-8V7l-9-4z M8 12l3 3 5-6',
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
