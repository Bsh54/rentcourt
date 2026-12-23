interface HeaderUser {
  email?: string | null
  name?: string | null
}

interface HeaderProps {
  onHome: () => void
  onStart: () => void
  onReport?: () => void
  showNav: boolean
  user?: HeaderUser | null
  onSignIn?: () => void
  onSignOut?: () => void
  authBusy?: boolean
}

const NAV = [
  { href: '#how', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#faq', label: 'FAQ' },
]

export default function Header({
  onHome,
  onStart,
  onReport,
  showNav,
  user,
  onSignIn,
  onSignOut,
  authBusy,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b-4 border-retro-black bg-retro-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
        <button
          onClick={onHome}
          className="flex items-center gap-2.5"
          aria-label="RentCourt home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center border-[3px] border-retro-black bg-retro-yellow">
            <span className="absolute left-1 top-1 h-1.5 w-1.5 bg-retro-black" />
            <span className="absolute right-1 bottom-1 h-1.5 w-1.5 bg-retro-black" />
            <span className="font-pixel text-[11px] leading-none text-retro-black">RC</span>
          </span>
          <span className="font-pixel text-lg uppercase leading-none tracking-tight text-retro-black">
            Rent<span className="text-retro-yellow [-webkit-text-stroke:1.5px_black]">Court</span>
          </span>
        </button>

        {showNav && (
          <nav className="hidden items-center gap-7 md:flex">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-retro text-[19px] uppercase tracking-wider text-retro-black/80 transition-colors hover:text-retro-black"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          {onReport && (
            <button
              onClick={onReport}
              className="font-retro text-[18px] uppercase tracking-wider text-retro-black/70 hover:text-retro-black"
            >
              Sample report
            </button>
          )}

          {user ? (
            <>
              <span
                className="hidden max-w-[160px] overflow-hidden whitespace-nowrap text-ellipsis font-retro text-[16px] uppercase tracking-wider text-retro-black/70 md:inline"
                title={user.email ?? undefined}
              >
                {user.name || user.email || 'signed in'}
              </span>
              <button
                onClick={onSignOut}
                className="border-[3px] border-retro-black bg-retro-white px-3 py-2 font-retro text-[16px] uppercase leading-none tracking-wider text-retro-black transition-colors hover:bg-retro-yellow"
              >
                Sign out
              </button>
            </>
          ) : (
            onSignIn && (
              <button
                onClick={onSignIn}
                disabled={authBusy}
                className="border-[3px] border-retro-black bg-retro-white px-3 py-2 font-retro text-[16px] uppercase leading-none tracking-wider text-retro-black transition-colors hover:bg-retro-yellow disabled:opacity-60"
              >
                {authBusy ? 'Signing in' : 'Sign in'}
              </button>
            )
          )}

          <button
            onClick={onStart}
            className="btn-pixel !px-3.5 !py-2 !text-[11px] md:!px-5 md:!py-2.5 md:!text-[13px]"
          >
            Check my lease
          </button>
        </div>
      </div>
    </header>
  )
}
