import '@fontsource-variable/outfit';

/** The Locoo mascot: a smiling map pin. */
export const LocooMark = ({ size = 40, title }: { size?: number; title?: string }) => (
  <svg
    width={size * 0.8}
    height={size}
    viewBox="0 0 64 80"
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    className="locoo-mark"
  >
    <ellipse cx="32" cy="74" rx="15" ry="3.6" fill="none" stroke="var(--lc-blue, #2B62F0)" strokeWidth="2.4" opacity="0.55" />
    <path d="M32 3C16.5 3 5 14.6 5 29.6 5 49 32 72 32 72s27-23 27-42.4C59 14.6 47.5 3 32 3z" fill="var(--lc-blue, #2B62F0)" />
    <circle cx="32" cy="29" r="16.5" fill="#FFFFFF" />
    <path d="M23.5 28.5q3-4.2 6 0M34.5 28.5q3-4.2 6 0" fill="none" stroke="var(--lc-navy, #1C2A5B)" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M27.5 34q4.5 4.6 9 0" fill="none" stroke="var(--lc-navy, #1C2A5B)" strokeWidth="2.6" strokeLinecap="round" />
    <ellipse cx="21.8" cy="34.2" rx="2.6" ry="1.6" fill="#FFB8C6" />
    <ellipse cx="42.2" cy="34.2" rx="2.6" ry="1.6" fill="#FFB8C6" />
  </svg>
);

/** Mascot and name together. */
const Logo = ({ size = 34, light = false }: { size?: number; light?: boolean }) => (
  <span className={`locoo-logo${light ? ' locoo-logo--light' : ''}`} style={{ fontSize: size * 0.82 }}>
    <LocooMark size={size} />
    <span className="locoo-logo__name">Locoo</span>
  </span>
);

export default Logo;
