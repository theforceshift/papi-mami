import { parseDate } from "./pregnancy";

export function vnd(n: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(n)) + " ₫";
}

export function vndShort(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "tr";
  if (n >= 1_000) return Math.round(n / 1_000) + "k";
  return String(n);
}

/** "850.000" / "850000" / "850k" -> 850000 */
export function parseAmount(s: string): number {
  const t = s.trim().toLowerCase().replace(/\s/g, "");
  if (!t) return 0;
  const k = t.endsWith("k");
  const tr = t.endsWith("tr");
  const num = Number(t.replace(/tr$|k$/, "").replace(/\./g, "").replace(/,/g, "."));
  if (!Number.isFinite(num)) return 0;
  return Math.round(tr ? num * 1_000_000 : k ? num * 1_000 : num);
}

export function amountInput(n: number): string {
  return n ? new Intl.NumberFormat("vi-VN").format(n) : "";
}

export function dayMonth(s: string): string {
  const d = parseDate(s);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function fullDate(s: string): string {
  const d = parseDate(s);
  return d.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "numeric", year: "numeric" });
}

export function monthKey(s: string): string {
  return s.slice(0, 7);
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

export function uid(): string {
  return crypto.randomUUID();
}
