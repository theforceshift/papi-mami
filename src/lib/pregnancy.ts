const DAY = 24 * 60 * 60 * 1000;

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Due date = conception + 266 days (38 weeks), i.e. 40 weeks of gestational age. */
export function dueFromConception(conception: string): string {
  const d = parseDate(conception);
  d.setDate(d.getDate() + 266);
  return toISODate(d);
}

export function today(): string {
  return toISODate(new Date());
}

/** Pregnancy progress from the due date (40 weeks = 280 days after the last period). */
export function progress(dueDate: string, at: string = today()) {
  const due = parseDate(dueDate).getTime();
  const now = parseDate(at).getTime();
  const lmp = due - 280 * DAY;
  const days = Math.max(0, Math.round((now - lmp) / DAY));
  const week = Math.min(42, Math.floor(days / 7));
  const extraDays = days % 7;
  const daysLeft = Math.max(0, Math.round((due - now) / DAY));
  const trimester = week < 14 ? 1 : week < 28 ? 2 : 3;
  return { week, extraDays, daysLeft, trimester, days };
}

/** Pregnancy week (completed weeks) for a given date. */
export function weekAt(dueDate: string | null, date: string): number | null {
  if (!dueDate) return null;
  return progress(dueDate, date).week;
}

/** Week, fruit, approximate length, approximate weight (common pregnancy-guide averages). */
const SIZES: [number, string, string, string][] = [
  [4, "hạt anh túc", "~1 mm", "<1 g"],
  [5, "hạt mè", "~2 mm", "<1 g"],
  [6, "hạt đậu lăng", "~5 mm", "<1 g"],
  [7, "quả việt quất", "~1 cm", "<1 g"],
  [8, "quả mâm xôi", "~1,6 cm", "~1 g"],
  [9, "quả nho", "~2,3 cm", "~2 g"],
  [10, "quả quất", "~3 cm", "~4 g"],
  [11, "quả sung", "~4 cm", "~7 g"],
  [12, "quả chanh", "~5,4 cm", "~14 g"],
  [13, "quả chanh dây", "~7 cm", "~23 g"],
  [14, "quả đào", "~8,5 cm", "~43 g"],
  [15, "quả táo", "~10 cm", "~70 g"],
  [16, "quả bơ", "~11,6 cm", "~100 g"],
  [17, "củ hành tây", "~13 cm", "~140 g"],
  [18, "quả ớt chuông", "~14 cm", "~190 g"],
  [19, "quả xoài nhỏ", "~15 cm", "~240 g"],
  [20, "quả chuối", "~25 cm", "~300 g"],
  [21, "củ cà rốt", "~27 cm", "~360 g"],
  [22, "quả đu đủ nhỏ", "~28 cm", "~430 g"],
  [23, "quả bưởi nhỏ", "~29 cm", "~500 g"],
  [24, "bắp ngô", "~30 cm", "~600 g"],
  [25, "củ cải trắng", "~34 cm", "~660 g"],
  [26, "bông cải xanh", "~35 cm", "~760 g"],
  [27, "cây xà lách", "~36 cm", "~875 g"],
  [28, "quả cà tím", "~37 cm", "~1 kg"],
  [29, "quả bí ngô nhỏ", "~38 cm", "~1,15 kg"],
  [30, "bắp cải", "~39 cm", "~1,3 kg"],
  [31, "quả dừa", "~41 cm", "~1,5 kg"],
  [32, "quả thơm (dứa)", "~42 cm", "~1,7 kg"],
  [33, "quả mít nhỏ", "~43 cm", "~1,9 kg"],
  [34, "quả dưa lưới", "~45 cm", "~2,1 kg"],
  [35, "quả dưa hấu nhỏ", "~46 cm", "~2,4 kg"],
  [36, "quả đu đủ to", "~47 cm", "~2,6 kg"],
  [37, "bó cải", "~48 cm", "~2,9 kg"],
  [38, "quả bí đao", "~49 cm", "~3,1 kg"],
  [39, "quả dưa hấu", "~50 cm", "~3,3 kg"],
  [40, "quả bí ngô", "~51 cm", "~3,4 kg"],
];

export function babySize(week: number): { fruit: string; length: string; weight: string } | null {
  if (week < 4) return null;
  const row = SIZES.find(([w]) => w === Math.min(40, week));
  return row ? { fruit: row[1], length: row[2], weight: row[3] } : null;
}
