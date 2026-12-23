import type { ReactNode } from 'react'

/**
 * Tiny inline SVG icon set (no emoji anywhere in the UI).
 * Stroke-based, square caps to match the comic / pixel look.
 */
const ICONS = {
  scale: (
    <>
      <path d="M12 3v18" />
      <path d="M5 7h14" />
      <path d="M5 7l-3 6a3.2 3.2 0 0 0 6 0L5 7z" />
      <path d="M19 7l-3 6a3.2 3.2 0 0 0 6 0l-3-6z" />
      <path d="M8 21h8" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5L21 21" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  film: (
    <>
      <rect x="3" y="4" width="18" height="16" />
      <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
    </>
  ),
  chat: <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  brain: (
    <>
      <path d="M9.5 3A2.5 2.5 0 0 1 12 5.5V19a2.5 2.5 0 0 1-4.96.44A2.5 2.5 0 0 1 4.08 16.4a3 3 0 0 1-.34-5.58A2.5 2.5 0 0 1 5.06 6.6 2.5 2.5 0 0 1 7 3.5 2.5 2.5 0 0 1 9.5 3z" />
      <path d="M14.5 3A2.5 2.5 0 0 0 12 5.5V19a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.04 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.22A2.5 2.5 0 0 0 17 3.5 2.5 2.5 0 0 0 14.5 3z" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="M21 3l-9.6 9.6" />
      <path d="M15.5 7.5l3 3" />
      <path d="M18.5 4.5l3 3" />
    </>
  ),
  cap: (
    <>
      <path d="M22 10L12 5 2 10l10 5 10-5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
      <path d="M22 10v5" />
    </>
  ),
  repeat: (
    <>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </>
  ),
  building: (
    <>
      <path d="M3 21h18" />
      <path d="M5 21V4l8-2v19" />
      <path d="M13 8h6v13" />
      <path d="M8 8h2M8 12h2M8 16h2M16 12h1M16 16h1" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="2" width="6" height="11" rx="3" />
      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
      <path d="M12 19v3M9 22h6" />
    </>
  ),
  x: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9l6 6M15 9l-6 6" />
    </>
  ),
  'x-plain': <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M20 6L9 17l-5-5" />,
  upload: (
    <>
      <path d="M12 19V5M5 12l7-7 7 7" />
      <path d="M4 21h16" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  play: <path d="M6 4l14 8-14 8z" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  record: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    </>
  ),
  stop: <rect x="5" y="5" width="14" height="14" fill="currentColor" stroke="none" />,
  pin: (
    <>
      <path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12M7 10l5 5 5-5" />
      <path d="M4 21h16" />
    </>
  ),
  dot: <circle cx="12" cy="12" r="5" fill="currentColor" stroke="none" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

export function Icon({
  name,
  className = 'h-4 w-4',
}: {
  name: IconName
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  )
}
