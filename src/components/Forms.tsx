import { useState } from "react";
import type { Store } from "../lib/store";
import type { Milestone, Settings } from "../lib/types";
import { amountInput, dayMonth, parseAmount, uid } from "../lib/format";
import { dueFromConception, today } from "../lib/pregnancy";
import { compressImage } from "../lib/image";
import { CameraIcon, Modal, Photo, errorText, useFilePicker } from "./common";
import { confirmDelete } from "./ExpenseForm";

export function MilestoneForm({ store, initial, onClose, onSaved }: { store: Store; initial?: Milestone; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [date, setDate] = useState(initial?.date ?? today());
  const [photo, setPhoto] = useState<string | null>(initial?.photo ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const picker = useFilePicker(async ([f]) => {
    setBusy(true);
    setError("");
    try {
      setPhoto(await store.uploadPhoto(await compressImage(f), "milestones"));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  });

  async function save() {
    setBusy(true);
    try {
      await store.saveMilestone({ id: initial?.id ?? uid(), title: title.trim(), date, photo, journal_id: initial?.journal_id ?? null });
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  async function remove() {
    if (!initial || !confirmDelete()) return;
    setBusy(true);
    try {
      await store.deleteMilestone(initial.id);
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <Modal title={initial ? "Mốc trên timeline" : "Thêm mốc ảnh"} onClose={onClose}>
      {picker.input}
      {error && <div className="error">{error}</div>}
      {photo ? (
        <button onClick={picker.open} style={{ border: "none", padding: 0, background: "none", borderRadius: 22, overflow: "hidden" }} aria-label="Đổi ảnh">
          <Photo store={store} refId={photo} alt={title || "Ảnh mốc"} className="milestone-photo" />
        </button>
      ) : (
        <button className="scan" onClick={picker.open} disabled={busy}>
          <span className="scan-icon">{busy ? <span className="spinner" /> : <CameraIcon size={24} />}</span>
          <span style={{ fontWeight: 500 }}>Chọn ảnh cho mốc này</span>
          <small>Que thử 2 vạch, ảnh siêu âm, ảnh bụng...</small>
        </button>
      )}
      <div className="form">
        <div className="field">
          <label htmlFor="mi-title">Tên mốc</label>
          <input id="mi-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="VD: Biết tin vui, nghe tim thai" />
        </div>
        <div className="field">
          <label htmlFor="mi-date">Ngày</label>
          <input id="mi-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div className="footer-btns">
        {initial && <button className="btn danger" onClick={remove} disabled={busy}>Xóa</button>}
        <button className="btn dark" onClick={save} disabled={busy || !title.trim()}>Lưu mốc</button>
      </div>
    </Modal>
  );
}

export function SettingsForm({ store, settings, onClose, onSaved, onSignOut }: { store: Store; settings: Settings; onClose: () => void; onSaved: () => void; onSignOut?: () => void }) {
  const [babyName, setBabyName] = useState(settings.baby_name ?? "");
  const [conception, setConception] = useState(settings.conception_date ?? "");
  const due = conception ? dueFromConception(conception) : null;
  const firstTime = !settings.due_date;
  const [budget, setBudget] = useState(amountInput(settings.monthly_budget));
  const [error, setError] = useState("");
  async function save() {
    try {
      await store.saveSettings({
        baby_name: babyName.trim() || null,
        conception_date: conception || null,
        due_date: due,
        monthly_budget: parseAmount(budget),
      });
      onSaved();
    } catch (e) {
      setError(errorText(e));
    }
  }
  return (
    <Modal title={firstTime ? "Chào Papi Mami, bắt đầu nhé" : "Cài đặt"} onClose={onClose}>
      {error && <div className="error">{error}</div>}
      <div className="form">
        <div className="field">
          <label htmlFor="st-name">Tên bé (tên ở nhà cũng được)</label>
          <input id="st-name" value={babyName} onChange={(e) => setBabyName(e.target.value)} placeholder="VD: Bơ, Sữa, Mít..." />
        </div>
        <div className="field">
          <label htmlFor="st-conc">Ngày thụ thai</label>
          <input id="st-conc" type="date" value={conception} max={today()} onChange={(e) => setConception(e.target.value)} />
          {due && <span className="msg">Dự sinh khoảng ngày {dayMonth(due)}/{due.slice(0, 4)}</span>}
        </div>
        {!firstTime && (
        <div className="field">
          <label htmlFor="st-budget">Ngân sách mỗi tháng (₫)</label>
          <input id="st-budget" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} onBlur={() => setBudget(amountInput(parseAmount(budget)))} />
        </div>
        )}
      </div>
      {store.mode === "local" && (
        <div className="banner">
          App đang ở <b>chế độ dùng thử</b>: dữ liệu chỉ nằm trong trình duyệt này, chưa đồng bộ giữa 2 điện thoại và chưa có AI đọc bill. Làm theo hướng dẫn trong README để bật Supabase.
        </div>
      )}
      <div className="footer-btns">
        {onSignOut && <button className="btn" onClick={onSignOut}>Đăng xuất</button>}
        <button className="btn dark" onClick={save} disabled={!conception}>{firstTime ? "Bắt đầu" : "Lưu"}</button>
      </div>
    </Modal>
  );
}
