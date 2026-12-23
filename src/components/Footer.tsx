import { Icon } from './Icon'

const STACK = [
  'Convex',
  'Firecrawl',
  'Mastra',
  'Hedra',
  'Photon',
  'Supermemory',
  'AssemblyAI',
  'WorkOS',
  'Treg',
  'Sentry',
  'Revyl',
  'Entire',
  'Instabox',
  'Anchor Browser',
  'Daytona',
  'Composio',
  'Git Cafe',
]

export default function Footer() {
  return (
    <footer className="border-t-4 border-retro-black bg-retro-white px-4 pb-8 pt-12 md:px-8">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-9 w-9 items-center justify-center border-[3px] border-retro-black bg-retro-yellow">
              <span className="font-pixel text-[11px] leading-none">RC</span>
            </span>
            <span className="font-pixel text-lg uppercase leading-none">RentCourt</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-retro-black/70">
            Know what you&rsquo;re signing. Lease review against New York tenant law: cited,
            quoted, and explained in plain English.
          </p>
        </div>

        <div>
          <h4 className="font-pixel text-[12px] uppercase tracking-wide text-retro-black">
            Product
          </h4>
          <ul className="mt-3 space-y-2 font-retro text-[19px] uppercase tracking-wide text-retro-black/70">
            <li>
              <a href="#how" className="hover:text-retro-black">
                How it works
              </a>
            </li>
            <li>
              <a href="#features" className="hover:text-retro-black">
                Features
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-retro-black">
                FAQ
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-pixel text-[12px] uppercase tracking-wide text-retro-black">
            The law we cite
          </h4>
          <ul className="mt-3 space-y-2 font-retro text-[19px] uppercase tracking-wide text-retro-black/70">
            <li>NY GOL § 7-108(1-a)</li>
            <li>NY RPL § 238-a(2)</li>
            <li>NY RPL § 235-b</li>
          </ul>
        </div>

        <div>
          <h4 className="font-pixel text-[12px] uppercase tracking-wide text-retro-black">
            Built with
          </h4>
          <p className="mt-3 font-retro text-[18px] leading-snug text-retro-black/70">
            {STACK.join(' · ')}
          </p>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center justify-between gap-2 border-t-2 border-retro-black/20 pt-6 text-center md:flex-row md:text-left">
        <p className="font-retro text-[17px] uppercase tracking-wide text-retro-black/60">
          © {new Date().getFullYear()} RentCourt · Built for Build Break · Not a law firm
        </p>
        <p className="inline-flex items-center gap-1.5 font-retro text-[17px] uppercase tracking-wide text-retro-black/60">
          Made in New York
          <Icon name="pin" className="h-4 w-4" />
        </p>
      </div>
    </footer>
  )
}
