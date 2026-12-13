export type Category =
  | "Khám thai"
  | "Thuốc & vitamin"
  | "Dinh dưỡng"
  | "Đồ cho mẹ"
  | "Đồ cho bé"
  | "Học tiền sản"
  | "Sinh nở"
  | "Khác";

export const CATEGORIES: { name: Category; color: string; tint: string }[] = [
  { name: "Khám thai", color: "#FF7FA2", tint: "#FFEAF0" },
  { name: "Thuốc & vitamin", color: "#5CC45A", tint: "#E9F7E8" },
  { name: "Dinh dưỡng", color: "#F2C94C", tint: "#FDF5DC" },
  { name: "Đồ cho mẹ", color: "#B38CFF", tint: "#F2EBFF" },
  { name: "Đồ cho bé", color: "#6FA8FF", tint: "#E8F1FF" },
  { name: "Học tiền sản", color: "#3CC6C0", tint: "#E3F7F6" },
  { name: "Sinh nở", color: "#FF8A3D", tint: "#FFEEDF" },
  { name: "Khác", color: "#9A9AA2", tint: "#F0F0F2" },
];

export function categoryStyle(name: string) {
  return CATEGORIES.find((c) => c.name === name) ?? CATEGORIES[CATEGORIES.length - 1];
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  amount: number; // VND
  category: Category;
  note: string;
  receipt?: string | null; // photo reference (storage path or data URL)
  created_at?: string;
}

export type Mood = "vui" | "binh" | "met" | "nghen" | "xucdong";

export const MOODS: { id: Mood; label: string; color: string }[] = [
  { id: "vui", label: "Vui vẻ", color: "#DDF55B" },
  { id: "binh", label: "Bình yên", color: "#CFE3FF" },
  { id: "xucdong", label: "Xúc động", color: "#FFE0B8" },
  { id: "met", label: "Hơi mệt", color: "#E6DDFB" },
  { id: "nghen", label: "Nghén", color: "#FFD9E3" },
];

export const BODY_TAGS = [
  "Buồn nôn",
  "Mất ngủ",
  "Thèm chua",
  "Thèm ngọt",
  "Đau lưng",
  "Chuột rút",
  "Bé đạp",
  "Đi khám",
  "Khỏe re",
];

export interface JournalEntry {
  id: string;
  date: string;
  mood: Mood;
  tags: string[];
  text: string;
  photos: string[];
  created_at?: string;
}

export interface Milestone {
  id: string;
  date: string;
  title: string;
  photo?: string | null;
  journal_id?: string | null;
}

/** Real measurements from a check-up / ultrasound. Either value may be missing. */
export interface Measurement {
  id: string;
  date: string;
  length_cm: number | null;
  weight_g: number | null;
  note: string;
  created_at?: string;
}

export interface Settings {
  baby_name: string | null;
  conception_date: string | null; // YYYY-MM-DD, entered by the parents
  due_date: string | null; // YYYY-MM-DD, derived: conception + 266 days
  monthly_budget: number;
}

export interface BillScan {
  name: string;
  amount: number;
  date: string | null;
  category: Category;
  note: string;
}
