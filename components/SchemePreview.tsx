// Generated "pauldron" preview — a heraldic plate painted with the scheme's palette.
// Pure SVG: crisp at any size, zero network cost, unique per scheme.
export function SchemePreview({
  palette,
  code,
  className = "",
  title,
}: {
  palette: readonly string[];
  code: string;
  className?: string;
  title?: string;
}) {
  const [primary, secondary, trim, glow] = palette;
  const id = code.replace(/[^A-Za-z0-9]/g, "");
  // Deterministic variation from the code so cards don't all look identical
  const seed = [...code].reduce((a, c) => a + c.charCodeAt(0), 0);
  const variant = seed % 3;

  return (
    <svg
      viewBox="0 0 400 300"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id={`bg${id}`} cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor={primary} stopOpacity=".35" />
          <stop offset="1" stopColor="#0b0c0e" />
        </radialGradient>
        <linearGradient id={`sh${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".45" />
        </linearGradient>
        <filter id={`gl${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <rect width="400" height="300" fill={`url(#bg${id})`} />
      {/* scanlines */}
      <g opacity=".06" stroke="#fff">
        {Array.from({ length: 15 }, (_, i) => (
          <line key={i} x1="0" x2="400" y1={i * 20 + 10} y2={i * 20 + 10} />
        ))}
      </g>

      {/* pauldron */}
      <g transform="translate(200 150)">
        <path
          d="M-120 -70 Q0 -125 120 -70 L110 40 Q0 105 -110 40 Z"
          fill={primary}
          stroke={trim}
          strokeWidth="10"
          strokeLinejoin="round"
        />
        {variant === 0 && (
          <path d="M-115 -10 L115 -10 L112 22 L-112 22 Z" fill={secondary} />
        )}
        {variant === 1 && (
          <path d="M-25 -98 Q0 -102 25 -98 L25 88 Q0 94 -25 88 Z" fill={secondary} />
        )}
        {variant === 2 && (
          <path d="M-120 -70 Q0 -125 120 -70 L110 40 Q90 52 70 60 L-118 -60 Z" fill={secondary} opacity=".95" />
        )}
        <path
          d="M-120 -70 Q0 -125 120 -70 L110 40 Q0 105 -110 40 Z"
          fill={`url(#sh${id})`}
        />
        {/* rivets */}
        {[-90, -45, 0, 45, 90].map((x) => (
          <circle key={x} cx={x} cy={-78 + Math.abs(x) * 0.12 - (x === 0 ? 12 : 0)} r="5" fill={trim} />
        ))}
        {/* lens / power glow */}
        <circle cx="0" cy="45" r="16" fill={glow} filter={`url(#gl${id})`} opacity=".9" />
        <circle cx="0" cy="45" r="9" fill={glow} />
        <circle cx="0" cy="45" r="9" fill="none" stroke={trim} strokeWidth="3" />
      </g>
    </svg>
  );
}

export function PaletteStrip({ palette }: { palette: readonly string[] }) {
  return (
    <div className="flex h-1.5 w-full" aria-hidden>
      {palette.map((c, i) => (
        <span key={i} className="flex-1" style={{ background: c }} />
      ))}
    </div>
  );
}
