import { useId } from "react";

/** Soft "clay" palette per trimester: background disc and swaddle colours. */
const PALETTE = {
  1: { bg: ["#F6FFE4", "#D6EDA8"], wrap: ["#FFFFFF", "#DDF0B8", "#A9CC6A"], scale: 0.7 },
  2: { bg: ["#FFF3EA", "#FFD5BF"], wrap: ["#FFFFFF", "#FFD3BF", "#F2A88A"], scale: 0.86 },
  3: { bg: ["#F7F3FF", "#D9CCF4"], wrap: ["#FFFFFF", "#E3D9F7", "#A893DA"], scale: 1 },
} as const;

/** A sleeping swaddled baby, drawn with soft gradients for a light 3D look. Grows each trimester. */
export function BabyIllustration({ trimester, size = 168 }: { trimester: 1 | 2 | 3; size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const p = PALETTE[trimester];
  const u = (n: string) => `url(#${id}${n})`;
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="Em bé đang ngủ" className="baby-art">
      <defs>
        <radialGradient id={`${id}bg`} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor={p.bg[0]} /><stop offset="1" stopColor={p.bg[1]} /></radialGradient>
        <radialGradient id={`${id}sk`} cx="38%" cy="30%" r="75%"><stop offset="0" stopColor="#FFF1E6" /><stop offset="0.55" stopColor="#FBD9C3" /><stop offset="1" stopColor="#EDB596" /></radialGradient>
        <radialGradient id={`${id}wr`} cx="35%" cy="25%" r="85%"><stop offset="0" stopColor={p.wrap[0]} /><stop offset="0.6" stopColor={p.wrap[1]} /><stop offset="1" stopColor={p.wrap[2]} /></radialGradient>
        <radialGradient id={`${id}ck`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#FF9A9A" stopOpacity="0.7" /><stop offset="1" stopColor="#FF9A9A" stopOpacity="0" /></radialGradient>
        <filter id={`${id}b3`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
        <filter id={`${id}b6`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`${id}ds`} x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#8A5A44" floodOpacity="0.18" /></filter>
      </defs>
      <circle cx="100" cy="100" r="90" fill={u("bg")} />
      <g transform={`translate(100 108) scale(${p.scale}) translate(-100 -108)`}>
        <ellipse cx="100" cy="182" rx="46" ry="7" fill="#8A5A44" opacity="0.2" filter={u("b6")} />
        <g filter={u("ds")}>
          <path d="M100 96c30 0 46 22 46 46s-18 40-46 40-46-16-46-40 16-46 46-46z" fill={u("wr")} />
          <circle cx="65" cy="80" r="9" fill={u("sk")} />
          <circle cx="135" cy="80" r="9" fill={u("sk")} />
          <circle cx="100" cy="76" r="38" fill={u("sk")} />
        </g>
        <path d="M58 122c22 10 52 8 84-10" fill="none" stroke={p.wrap[2]} strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        <path d="M72 106c14 6 40 6 56 0" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
        {trimester === 3 ? (
          <>
            <path d="M62 70c0-26 17-40 38-40s38 14 38 40c-12-8-24-11-38-11s-26 3-38 11z" fill={u("wr")} />
            <circle cx="100" cy="28" r="7" fill={u("wr")} />
          </>
        ) : (
          <path d="M96 40c-3-6 2-11 7-9 4 2 3 7-1 8" fill="none" stroke="#C98568" strokeWidth="3" strokeLinecap="round" />
        )}
        <ellipse cx="86" cy="56" rx="11" ry="6" fill="#FFFFFF" opacity="0.65" transform="rotate(-25 86 56)" filter={u("b3")} />
        <circle cx="78" cy="88" r="9" fill={u("ck")} />
        <circle cx="122" cy="88" r="9" fill={u("ck")} />
        <path d="M80 79q6 5 12 0M108 79q6 5 12 0" fill="none" stroke="#5E3727" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="100" cy="86" rx="2.6" ry="2" fill="#E2A386" />
        <path d="M95 93q5 4 10 0" fill="none" stroke="#5E3727" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Lime progress ring around the current week number. */
export function WeekRing({ week, extraDays, fraction }: { week: number; extraDays: number; fraction: number }) {
  const r = 58;
  const c = 2 * Math.PI * r;
  const f = Math.min(1, Math.max(0, fraction));
  return (
    <div className="ring" aria-label={`Tuần ${week}${extraDays ? ` ${extraDays} ngày` : ""}`}>
      <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
        <circle cx="66" cy="66" r={r} fill="none" stroke="#F1E6DC" strokeWidth="8" />
        <circle cx="66" cy="66" r={r} fill="none" stroke="#CFE84B" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(c * f).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 66 66)" />
      </svg>
      <div className="ring-text">
        <span className="ring-num">{week}</span>
        <span className="ring-sub">{extraDays ? `tuần ${extraDays} ngày` : "tuần"}</span>
      </div>
    </div>
  );
}

/** A small soft-3D fruit used beside the "bé to bằng ..." comparison. */
export function FruitIcon() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg width="52" height="52" viewBox="0 0 56 56" aria-hidden="true" className="fruit-art">
      <defs>
        <radialGradient id={`${id}f`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor="#FFE7C2" /><stop offset="0.55" stopColor="#FFB56B" /><stop offset="1" stopColor="#E9823A" /></radialGradient>
        <radialGradient id={`${id}l`} cx="30%" cy="20%" r="90%"><stop offset="0" stopColor="#CBEA8C" /><stop offset="1" stopColor="#5E9A2E" /></radialGradient>
      </defs>
      <circle cx="28" cy="28" r="28" fill="#FFF3E3" />
      <circle cx="28" cy="31" r="15" fill={`url(#${id}f)`} />
      <path d="M28 17c0-4 1-6 3-7" fill="none" stroke="#8A5A2B" strokeWidth="2" strokeLinecap="round" />
      <path d="M30 15c4-5 10-5 12-2-4 4-8 4-12 2z" fill={`url(#${id}l)`} />
      <ellipse cx="23" cy="25" rx="4" ry="2.4" fill="#FFFFFF" opacity="0.6" transform="rotate(-30 23 25)" />
    </svg>
  );
}
