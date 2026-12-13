// Four workshop robots with distinct identities (pure SVG).
type Kind = "detective" | "surgeon" | "guardian" | "hunter";
const SCARF: Record<Kind, string> = { detective: "#c8423b", surgeon: "#4f8fd6", guardian: "#d9a640", hunter: "#2f8a5f" };

export function Robot({ kind }: { kind: Kind }) {
  const s = SCARF[kind];
  return (
    <svg viewBox="0 0 160 170" className="robot" aria-hidden>
      <defs><linearGradient id={`b-${kind}`} x1="0" x2="1"><stop offset="0" stopColor="#e9e4d8" /><stop offset="1" stopColor="#b9b2a3" /></linearGradient></defs>
      <ellipse cx="80" cy="160" rx="46" ry="7" fill="#000" opacity=".35" />
      <line x1="80" y1="22" x2="80" y2="36" stroke="#9c9586" strokeWidth="3" /><circle cx="80" cy="18" r="6" fill={s} className="antenna" />
      <rect x="42" y="36" width="76" height="54" rx="18" fill={`url(#b-${kind})`} />
      <rect x="52" y="48" width="56" height="28" rx="12" fill="#14233b" />
      <circle cx="68" cy="62" r="5" fill="#9fe3ff" /><circle cx="92" cy="62" r="5" fill="#9fe3ff" />
      <rect x="48" y="96" width="64" height="50" rx="14" fill={`url(#b-${kind})`} />
      <path d="M46 96 Q80 110 114 96 L114 104 Q80 118 46 104 Z" fill={s} />
      <path d="M98 104 l10 26 l-12 -4 z" fill={s} />
      <circle cx="80" cy="124" r="7" fill="#14233b" /><circle cx="80" cy="124" r="3" fill={s} />
      {kind === "detective" && (<g className="acc">
        <path d="M44 40 Q80 6 116 40 Z" fill="#7a5a3a" /><rect x="40" y="36" width="80" height="6" rx="3" fill="#5e4329" />
        <circle cx="130" cy="112" r="13" fill="none" stroke="#d9c79f" strokeWidth="4" /><circle cx="130" cy="112" r="9" fill="#9fe3ff" opacity=".35" />
        <line x1="120" y1="122" x2="110" y2="134" stroke="#d9c79f" strokeWidth="5" strokeLinecap="round" /></g>)}
      {kind === "surgeon" && (<g className="acc">
        <rect x="54" y="68" width="52" height="14" rx="7" fill="#e8f1fb" />
        <rect x="124" y="96" width="8" height="34" rx="3" fill="#c9cfd6" /><circle cx="128" cy="94" r="9" fill="none" stroke="#c9cfd6" strokeWidth="5" />
        <rect x="20" y="104" width="22" height="22" rx="4" fill="#f4efe4" /><rect x="28" y="108" width="6" height="14" fill="#c8423b" /><rect x="24" y="112" width="14" height="6" fill="#c8423b" /></g>)}
      {kind === "guardian" && (<g className="acc">
        <path d="M118 98 L142 104 L142 122 Q142 140 118 150 Q94 140 94 122 L94 104 Z" fill="#d9a640" stroke="#f5d68a" strokeWidth="2" />
        <path d="M108 122 l8 8 l14 -16" stroke="#14233b" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M50 38 L60 22 L70 34 L80 18 L90 34 L100 22 L110 38 Z" fill="#d9a640" /></g>)}
      {kind === "hunter" && (<g className="acc">
        <path d="M40 40 Q80 0 120 40 Q100 30 80 32 Q60 30 40 40 Z" fill="#2f8a5f" /><circle cx="80" cy="12" r="6" fill="#f4efe4" />
        <rect x="16" y="104" width="22" height="30" rx="6" fill="#3a3326" /><rect x="20" y="110" width="14" height="18" rx="3" fill="#ffd27a" className="lantern" />
        <line x1="27" y1="96" x2="27" y2="104" stroke="#3a3326" strokeWidth="3" /></g>)}
    </svg>
  );
}
