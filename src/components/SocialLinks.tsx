import { SOCIAL } from "@/lib/legal";

export function TikTokIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden>
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1 0-5.18c.27 0 .53.04.77.12V9.68a5.7 5.7 0 0 0-.77-.05 5.68 5.68 0 1 0 5.68 5.68V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.24-1.48Z" />
    </svg>
  );
}

export function InstagramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

const LINKS = [
  { name: "TikTok", href: SOCIAL.tiktok, Icon: TikTokIcon },
  { name: "Instagram", href: SOCIAL.instagram, Icon: InstagramIcon },
];

/** Round icon links to Tyche's TikTok and Instagram. */
export function SocialLinks({ className = "", size = 40 }: { className?: string; size?: number }) {
  return (
    <div className={`flex items-center justify-center gap-2.5 ${className}`}>
      {LINKS.map(({ name, href, Icon }) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`Tyche on ${name} (@${SOCIAL.handle})`}
          title={`@${SOCIAL.handle} on ${name}`}
          className="grid place-items-center rounded-full bg-white/[0.06] text-white/80 ring-1 ring-inset ring-white/[0.08] transition hover:bg-white/[0.12] hover:text-white active:scale-95"
          style={{ width: size, height: size }}
        >
          <Icon size={Math.round(size * 0.45)} />
        </a>
      ))}
    </div>
  );
}

/** Settings rows: "Follow Tyche on TikTok / Instagram". */
export function SocialRows() {
  return (
    <>
      {LINKS.map(({ name, href, Icon }) => (
        <a key={name} href={href} target="_blank" rel="noreferrer" className="mb-1 flex w-full items-center gap-3 rounded-2xl px-2 py-3 text-left text-[15px] hover:bg-surface">
          <span className="grid w-[18px] place-items-center text-muted"><Icon size={18} /></span>
          <span className="flex-1">
            Follow Tyche on {name}
            <span className="block text-[12px] text-dim">@{SOCIAL.handle}</span>
          </span>
        </a>
      ))}
    </>
  );
}
