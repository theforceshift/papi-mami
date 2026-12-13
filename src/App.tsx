import { useCallback, useEffect, useMemo, useState } from "react";
import { cloudStore, localStore, supabase, type Session, type Store } from "./lib/store";
import type { Expense, JournalEntry, Measurement, Milestone, Settings } from "./lib/types";
import { Journey } from "./components/Journey";
import { ExpenseTab } from "./components/ExpenseTab";
import { ExpenseForm } from "./components/ExpenseForm";
import { JournalTab } from "./components/JournalTab";
import { JournalForm } from "./components/JournalForm";
import { MeasurementForm, MilestoneForm, SettingsForm } from "./components/Forms";
import { Login } from "./components/Login";
import { errorText } from "./components/common";

type Tab = "expense" | "journal";
type Sheet =
  | { kind: "expense"; item?: Expense }
  | { kind: "journal"; item?: JournalEntry }
  | { kind: "milestone"; item?: Milestone }
  | { kind: "settings" }
  | { kind: "measurements" }
  | null;

function readTab(): Tab {
  try {
    return localStorage.getItem("pm_tab") === "journal" ? "journal" : "expense";
  } catch {
    return "expense";
  }
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const store = useMemo(() => (supabase ? cloudStore(supabase) : localStore()), []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!authReady) return <div className="empty" style={{ paddingTop: 120 }}><span className="spinner" /></div>;
  if (supabase && !session) return <Login sb={supabase} />;
  return <Main store={store} onSignOut={supabase ? () => supabase!.auth.signOut() : undefined} />;
}

function Main({ store: st, onSignOut }: { store: Store; onSignOut?: () => void }) {
  const [tab, setTab] = useState<Tab>(readTab);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [measureMissing, setMeasureMissing] = useState(false);
  const [settings, setSettings] = useState<Settings>({ baby_name: null, conception_date: null, due_date: null, monthly_budget: 5_000_000 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      const [e, j, m, s] = await Promise.all([st.listExpenses(), st.listJournal(), st.listMilestones(), st.getSettings()]);
      setExpenses(e);
      setJournal(j);
      setMilestones(m);
      setSettings(s);
      // Measurements live in their own table, which may not exist yet: never block the app on it.
      try {
        setMeasurements(await st.listMeasurements());
        setMeasureMissing(false);
      } catch {
        setMeasurements([]);
        setMeasureMissing(true);
      }
      // First visit: ask for the baby's name and conception date straight away.
      if (!s.due_date) setSheet((cur) => cur ?? { kind: "settings" });
      setError("");
    } catch (err) {
      setError("Không tải được dữ liệu: " + errorText(err));
    } finally {
      setLoading(false);
    }
  }, [st]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    try {
      localStorage.setItem("pm_tab", tab);
    } catch {
      /* ignore */
    }
  }, [tab]);

  const done = () => {
    setSheet(null);
    reload();
  };

  return (
    <div className="app">
      <header className="top">
        <div className="topbar">
          <span className="logo">papi·mami</span>
          <div className="tabs" role="tablist" aria-label="Chuyển mục">
            <button className="tab" role="tab" aria-selected={tab === "expense"} onClick={() => setTab("expense")}>Chi tiêu</button>
            <button className="tab" role="tab" aria-selected={tab === "journal"} onClick={() => setTab("journal")}>Nhật ký</button>
          </div>
          <button className="icon-btn" onClick={() => setSheet({ kind: "settings" })} aria-label="Cài đặt">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>
          </button>
        </div>
      </header>
      <div className="below-top">
        <Journey
          store={st}
          settings={settings}
          milestones={milestones}
          onAddMilestone={() => setSheet({ kind: "milestone" })}
          onOpenMilestone={(m) => setSheet({ kind: "milestone", item: m })}
          onOpenSettings={() => setSheet({ kind: "settings" })}
          measurements={measurements}
          onOpenMeasurements={() => setSheet({ kind: "measurements" })}
        />
        {st.mode === "local" && (
          <div className="banner">Đang ở chế độ dùng thử: dữ liệu chỉ lưu trên trình duyệt này.</div>
        )}
      </div>

      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="empty"><span className="spinner" /></div>
      ) : tab === "expense" ? (
        <ExpenseTab store={st} expenses={expenses} settings={settings} onAdd={() => setSheet({ kind: "expense" })} onEdit={(e) => setSheet({ kind: "expense", item: e })} />
      ) : (
        <JournalTab store={st} entries={journal} dueDate={settings.due_date} onAdd={() => setSheet({ kind: "journal" })} onEdit={(j) => setSheet({ kind: "journal", item: j })} />
      )}

      {sheet?.kind === "expense" && <ExpenseForm store={st} initial={sheet.item} onClose={() => setSheet(null)} onSaved={done} />}
      {sheet?.kind === "journal" && (
        <JournalForm store={st} dueDate={settings.due_date} initial={sheet.item} milestones={milestones} onClose={() => setSheet(null)} onSaved={done} />
      )}
      {sheet?.kind === "milestone" && <MilestoneForm store={st} initial={sheet.item} onClose={() => setSheet(null)} onSaved={done} />}
      {sheet?.kind === "measurements" && (
        <MeasurementForm store={st} dueDate={settings.due_date} items={measurements} unavailable={measureMissing} onClose={() => setSheet(null)} onSaved={done} />
      )}
      {sheet?.kind === "settings" && <SettingsForm store={st} settings={settings} onClose={() => setSheet(null)} onSaved={done} onSignOut={onSignOut} />}
    </div>
  );
}
