import { useId, type ReactElement } from "react";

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

type Shape = "seeds" | "lentil" | "round" | "berry" | "grapes" | "drop" | "onion" | "pepper" | "banana" | "carrot" | "corn" | "broccoli" | "leafy" | "long" | "pumpkin" | "pineapple" | "melon" | "oval";
/** Shape, main colour, relative size (0.5–1.2), whether a little leaf sits on top. One row per week 4–40, matching SIZES in pregnancy.ts. */
const FRUITS: Record<number, [Shape, string, number, boolean?]> = {
  4: ["seeds", "#4A4550", 0.75], 5: ["seeds", "#EBD9A8", 0.7], 6: ["lentil", "#E58F4A", 0.95],
  7: ["round", "#4F63B8", 0.5], 8: ["berry", "#E0436B", 0.65], 9: ["grapes", "#7FB24A", 0.7],
  10: ["round", "#FFA62B", 0.6, true], 11: ["drop", "#8E4E7A", 0.75], 12: ["round", "#A6CF3C", 0.75, true],
  13: ["round", "#6E3B6E", 0.8], 14: ["round", "#FFB38A", 0.85, true], 15: ["round", "#E8484E", 0.9, true],
  16: ["drop", "#5E8F33", 0.9], 17: ["onion", "#D9A35E", 0.9], 18: ["pepper", "#E8483B", 0.9],
  19: ["oval", "#F6B93B", 0.9], 20: ["banana", "#F7D046", 1], 21: ["carrot", "#F28C28", 1],
  22: ["oval", "#F5A142", 0.95], 23: ["round", "#F3D86B", 1, true], 24: ["corn", "#F7C843", 1],
  25: ["carrot", "#F1EDE4", 1], 26: ["broccoli", "#5E9E3A", 1], 27: ["leafy", "#9CCB5A", 1],
  28: ["long", "#6B3E8E", 1], 29: ["pumpkin", "#F28C28", 0.9], 30: ["leafy", "#B8D98A", 1.05],
  31: ["round", "#8A5A3B", 1], 32: ["pineapple", "#F2B33D", 1], 33: ["oval", "#A7B84A", 1.05],
  34: ["round", "#E3CF8C", 1.05], 35: ["melon", "#4E9A45", 1], 36: ["oval", "#F5A142", 1.1],
  37: ["leafy", "#6FAE4A", 1.1], 38: ["long", "#7FA86E", 1.1], 39: ["melon", "#3F8A3C", 1.15],
  40: ["pumpkin", "#F28C28", 1.15],
};

function mix(hex: string, to: string, t: number) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * (1 - t) + ((b >> sh) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

/** A small soft-3D drawing of this week's size comparison (seed, fruit or vegetable). */
export function FruitIcon({ week }: { week: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [shape, color, k, leaf] = FRUITS[Math.min(40, Math.max(4, week))];
  const f = `url(#${id}f)`;
  const g = `url(#${id}g)`;
  const hi = <ellipse cx="22" cy="23" rx="4" ry="2.4" fill="#FFFFFF" opacity="0.55" transform="rotate(-30 22 23)" />;
  const leafTop = <path d="M28 16c4-5 10-5 12-2-4 4-8 4-12 2z" fill={g} />;
  let body: ReactElement;
  switch (shape) {
    case "seeds":
      body = <g fill={f}>{[[22, 26], [30, 22], [34, 32], [26, 34], [29, 29]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={3 * k + 0.8} ry={2.2 * k + 0.6} transform={`rotate(${i * 40} ${x} ${y})`} />)}</g>;
      break;
    case "lentil":
      body = <><ellipse cx="28" cy="30" rx="11" ry="7" fill={f} /><ellipse cx="25" cy="27" rx="4" ry="1.6" fill="#FFFFFF" opacity="0.6" /></>;
      break;
    case "berry":
      body = <g fill={f}>{[[24, 24], [32, 24], [20, 31], [28, 31], [36, 31], [24, 38], [32, 38]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.6" />)}<path d="M24 18l4 3 4-3" fill="none" stroke="#5E9A2E" strokeWidth="2" strokeLinecap="round" /></g>;
      break;
    case "grapes":
      body = <g>{[[22, 22], [30, 22], [38, 22], [26, 29], [34, 29], [30, 36], [30, 43]].map(([x, y], i) => <circle key={i} cx={x} cy={y - 2} r="4.6" fill={f} />)}<path d="M30 15v-4" stroke="#8A5A2B" strokeWidth="2" strokeLinecap="round" /></g>;
      break;
    case "drop":
      body = <><path d="M28 13c4 6 14 14 14 23a14 14 0 0 1-28 0c0-9 10-17 14-23z" fill={f} />{hi}</>;
      break;
    case "onion":
      body = <><path d="M28 10c2 6 14 12 14 24a14 12 0 0 1-28 0c0-12 12-18 14-24z" fill={f} /><path d="M28 18v26M22 22c-2 8-2 16 1 22M34 22c2 8 2 16-1 22" stroke={mix(color, "#000000", 0.2)} strokeWidth="1" fill="none" opacity="0.5" />{hi}</>;
      break;
    case "pepper":
      body = <><path d="M16 26c0-6 6-8 12-6 6-2 12 0 12 6 0 10-4 18-12 18s-12-8-12-18z" fill={f} /><path d="M28 20c0-4 2-6 5-7" stroke="#4F8A2A" strokeWidth="3" strokeLinecap="round" fill="none" />{hi}</>;
      break;
    case "banana":
      body = <><path d="M14 22c4 14 16 20 28 14 2-1 2-3 0-3-10 3-20-2-24-13-1-2-4-1-4 2z" fill={f} /><path d="M14 20l-2-3" stroke="#6E5A2B" strokeWidth="2.4" strokeLinecap="round" /></>;
      break;
    case "carrot":
      body = <><path d="M20 20c4-3 12-2 15 2L24 46c-2 2-4 1-4-1z" fill={f} transform="rotate(-15 28 30)" /><path d="M30 16c-2-5 0-8 3-9M33 17c2-5 6-6 9-5M28 17c-4-3-8-3-10-1" stroke="#5E9A2E" strokeWidth="2.4" strokeLinecap="round" fill="none" /></>;
      break;
    case "corn":
      body = <><ellipse cx="29" cy="25" rx="9" ry="16" fill={f} transform="rotate(20 29 25)" /><g fill={mix(color, "#000000", 0.15)} opacity="0.5" transform="rotate(20 29 25)">{[[26, 15], [31, 15], [25, 21], [30, 21], [34, 21], [25, 27], [30, 27], [34, 27], [26, 33], [31, 33]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.4" />)}</g><path d="M18 47c2-10 6-14 12-16-2 6-4 12-12 16z" fill={g} /><path d="M36 48c-6-4-8-10-7-17 5 3 8 9 7 17z" fill={g} /></>;
      break;
    case "broccoli":
      body = <><path d="M25 32h6l2 14h-10z" fill="#A8CF78" /><g fill={f}>{[[20, 26], [28, 20], [36, 26], [28, 30], [22, 33], [34, 33]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" />)}</g></>;
      break;
    case "leafy":
      body = <><g fill={f}>{[[20, 30, 10], [36, 30, 10], [28, 24, 11], [28, 36, 10]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g><path d="M28 18v22M20 26l8 6 8-6" stroke={mix(color, "#FFFFFF", 0.5)} strokeWidth="1.4" fill="none" opacity="0.8" /></>;
      break;
    case "long":
      body = <><ellipse cx="29" cy="31" rx="9" ry="16" fill={f} transform="rotate(35 29 31)" /><path d="M36 15c4-1 7 1 8 4-3 1-6 0-8-4z" fill="#5E9A2E" />{hi}</>;
      break;
    case "pumpkin":
      body = <><ellipse cx="20" cy="31" rx="9" ry="12" fill={f} /><ellipse cx="36" cy="31" rx="9" ry="12" fill={f} /><ellipse cx="28" cy="31" rx="9" ry="13" fill={f} /><path d="M28 18c0-4 1-6 4-7" stroke="#6E8A2B" strokeWidth="3" strokeLinecap="round" fill="none" />{hi}</>;
      break;
    case "pineapple":
      body = <><ellipse cx="28" cy="35" rx="10" ry="13" fill={f} /><path d="M20 28l16 14M36 28L20 42M18 35l10 9M38 35l-10 9" stroke={mix(color, "#000000", 0.25)} strokeWidth="1" opacity="0.5" /><path d="M28 22l-6-10 6 5 0-8 4 8 5-6-3 11z" fill={g} /></>;
      break;
    case "melon":
      body = <><ellipse cx="28" cy="30" rx="16" ry="13" fill={f} /><path d="M16 26c6 4 18 4 24 0M14 32c8 4 20 4 28 0M18 38c6 3 14 3 20 0" stroke={mix(color, "#000000", 0.3)} strokeWidth="2" fill="none" opacity="0.45" />{hi}</>;
      break;
    case "oval":
      body = <><ellipse cx="28" cy="30" rx="12" ry="15" fill={f} transform="rotate(25 28 30)" />{hi}</>;
      break;
    default:
      body = <><circle cx="28" cy="31" r="14" fill={f} />{leaf && <path d="M28 17c0-4 1-6 3-7" fill="none" stroke="#8A5A2B" strokeWidth="2" strokeLinecap="round" />}{leaf && leafTop}{hi}</>;
  }
  const scale = Math.min(1.15, Math.max(0.55, k));
  return (
    <svg width="52" height="52" viewBox="0 0 56 56" aria-hidden="true" className="fruit-art">
      <defs>
        <radialGradient id={`${id}f`} cx="35%" cy="30%" r="75%"><stop offset="0" stopColor={mix(color, "#FFFFFF", 0.55)} /><stop offset="0.55" stopColor={color} /><stop offset="1" stopColor={mix(color, "#000000", 0.18)} /></radialGradient>
        <radialGradient id={`${id}g`} cx="30%" cy="20%" r="90%"><stop offset="0" stopColor="#CBEA8C" /><stop offset="1" stopColor="#5E9A2E" /></radialGradient>
      </defs>
      <circle cx="28" cy="28" r="28" fill={mix(color, "#FFFFFF", 0.85)} />
      <g transform={`translate(28 30) scale(${scale.toFixed(2)}) translate(-28 -30)`}>{body}</g>
    </svg>
  );
}
