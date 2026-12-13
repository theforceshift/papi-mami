import { createClient, type SupabaseClient, type Session } from "@supabase/supabase-js";
import type { BillScan, Expense, JournalEntry, Measurement, Milestone, Settings } from "./types";
import { blobToBase64, blobToDataURL } from "./image";
import { uid } from "./format";

/**
 * One interface, two backends:
 * - "cloud": Supabase (login, shared between both phones, photos in Storage, AI bill reading).
 * - "local": demo mode when Supabase isn't configured yet; data stays in this browser only.
 */
export interface Store {
  mode: "cloud" | "local";
  listExpenses(): Promise<Expense[]>;
  saveExpense(e: Expense): Promise<void>;
  deleteExpense(id: string): Promise<void>;
  listJournal(): Promise<JournalEntry[]>;
  saveJournal(j: JournalEntry): Promise<void>;
  deleteJournal(id: string): Promise<void>;
  listMilestones(): Promise<Milestone[]>;
  saveMilestone(m: Milestone): Promise<void>;
  deleteMilestone(id: string): Promise<void>;
  listMeasurements(): Promise<Measurement[]>;
  saveMeasurement(m: Measurement): Promise<void>;
  deleteMeasurement(id: string): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
  uploadPhoto(blob: Blob, folder: string): Promise<string>;
  photoUrl(ref: string): Promise<string>;
  scanBill(blob: Blob): Promise<BillScan>;
}

const DEFAULT_SETTINGS: Settings = { baby_name: null, conception_date: null, due_date: null, monthly_budget: 5_000_000 };

const byDateDesc = <T extends { date: string; created_at?: string }>(a: T, b: T) =>
  b.date.localeCompare(a.date) || (b.created_at ?? "").localeCompare(a.created_at ?? "");

/* ---------------- local (demo) ---------------- */

function readLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error("Bộ nhớ trình duyệt đã đầy. Hãy cấu hình Supabase để lưu không giới hạn.");
  }
}

function localTable<T extends { id: string }>(key: string) {
  return {
    list: () => readLS<T[]>(key, []),
    save: (row: T) => {
      const rows = readLS<T[]>(key, []).filter((r) => r.id !== row.id);
      writeLS(key, [...rows, row]);
    },
    remove: (id: string) => writeLS(key, readLS<T[]>(key, []).filter((r) => r.id !== id)),
  };
}

export function localStore(): Store {
  const ex = localTable<Expense>("pm_expenses");
  const jo = localTable<JournalEntry>("pm_journal");
  const mi = localTable<Milestone>("pm_milestones");
  const me = localTable<Measurement>("pm_measurements");
  return {
    mode: "local",
    listExpenses: async () => ex.list().sort(byDateDesc),
    saveExpense: async (e) => ex.save({ ...e, created_at: e.created_at ?? new Date().toISOString() }),
    deleteExpense: async (id) => ex.remove(id),
    listJournal: async () => jo.list().sort(byDateDesc),
    saveJournal: async (j) => jo.save({ ...j, created_at: j.created_at ?? new Date().toISOString() }),
    deleteJournal: async (id) => jo.remove(id),
    listMilestones: async () => mi.list().sort((a, b) => a.date.localeCompare(b.date)),
    saveMilestone: async (m) => mi.save(m),
    deleteMilestone: async (id) => mi.remove(id),
    listMeasurements: async () => me.list().sort(byDateDesc),
    saveMeasurement: async (m) => me.save({ ...m, created_at: m.created_at ?? new Date().toISOString() }),
    deleteMeasurement: async (id) => me.remove(id),
    getSettings: async () => ({ ...DEFAULT_SETTINGS, ...readLS<Partial<Settings>>("pm_settings", {}) }),
    saveSettings: async (s) => writeLS("pm_settings", s),
    uploadPhoto: async (blob) => {
      const id = uid();
      writeLS("pm_photo_" + id, await blobToDataURL(blob));
      return "local:" + id;
    },
    photoUrl: async (ref) => readLS<string>("pm_photo_" + ref.replace(/^local:/, ""), ""),
    scanBill: async () => {
      throw new Error("AI đọc bill cần kết nối Supabase. Hiện app đang ở chế độ dùng thử.");
    },
  };
}

/* ---------------- cloud (Supabase) ---------------- */

// The project URL and publishable (anon) key are public by design: every visitor's browser
// receives them. Access is protected by the RLS policies in supabase/schema.sql, not by hiding these.
// VITE_SUPABASE_* env vars override them (e.g. .env.local for a different project).
const DEFAULT_URL = "https://syjwxudaqpmozxbecnto.supabase.co";
const DEFAULT_KEY = "sb_publishable_Jtqpd9orDM8LQTht10afsw_m0WrHTJm";
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_URL;
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_KEY;

export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function cloudStore(sb: SupabaseClient): Store {
  const signed = new Map<string, { url: string; exp: number }>();
  return {
    mode: "cloud",
    listExpenses: async () =>
      check(await sb.from("pm_expenses").select("*").order("date", { ascending: false }).order("created_at", { ascending: false })) as Expense[],
    saveExpense: async (e) => void check(await sb.from("pm_expenses").upsert(e)),
    deleteExpense: async (id) => void check(await sb.from("pm_expenses").delete().eq("id", id)),
    listJournal: async () =>
      check(await sb.from("pm_journal_entries").select("*").order("date", { ascending: false }).order("created_at", { ascending: false })) as JournalEntry[],
    saveJournal: async (j) => void check(await sb.from("pm_journal_entries").upsert(j)),
    deleteJournal: async (id) => void check(await sb.from("pm_journal_entries").delete().eq("id", id)),
    listMilestones: async () => check(await sb.from("pm_milestones").select("*").order("date")) as Milestone[],
    saveMilestone: async (m) => void check(await sb.from("pm_milestones").upsert(m)),
    deleteMilestone: async (id) => void check(await sb.from("pm_milestones").delete().eq("id", id)),
    listMeasurements: async () =>
      check(await sb.from("pm_measurements").select("*").order("date", { ascending: false })) as Measurement[],
    saveMeasurement: async (m) => void check(await sb.from("pm_measurements").upsert(m)),
    deleteMeasurement: async (id) => void check(await sb.from("pm_measurements").delete().eq("id", id)),
    getSettings: async () => {
      const row = check(await sb.from("pm_settings").select("*").eq("id", 1).maybeSingle());
      return { ...DEFAULT_SETTINGS, ...(row ?? {}) } as Settings;
    },
    saveSettings: async (s) => void check(await sb.from("pm_settings").upsert({ id: 1, ...s })),
    uploadPhoto: async (blob, folder) => {
      const path = `${folder}/${uid()}.jpg`;
      check(await sb.storage.from("pm-photos").upload(path, blob, { contentType: "image/jpeg" }));
      return path;
    },
    photoUrl: async (ref) => {
      const hit = signed.get(ref);
      if (hit && hit.exp > Date.now()) return hit.url;
      const data = check(await sb.storage.from("pm-photos").createSignedUrl(ref, 3600));
      if (!data) throw new Error("Không mở được ảnh");
      signed.set(ref, { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 });
      return data.signedUrl;
    },
    scanBill: async (blob) => {
      const { data, error } = await sb.functions.invoke("pm-scan-bill", {
        body: { image: await blobToBase64(blob), media_type: "image/jpeg" },
      });
      if (error) {
        // The function puts the real reason in its JSON body; supabase-js only says "non-2xx".
        let reason = error.message;
        const ctx = (error as { context?: unknown }).context;
        if (ctx instanceof Response) {
          const body = await ctx.clone().json().catch(() => null);
          if (body?.error) reason = body.error;
          else if (body?.message) reason = `${body.message} (${ctx.status})`;
          else reason = `${reason} (${ctx.status})`;
        }
        throw new Error("AI chưa đọc được bill: " + reason);
      }
      if (data?.error) throw new Error(data.error);
      return data as BillScan;
    },
  };
}

export type { Session };
