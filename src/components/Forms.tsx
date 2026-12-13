import { useState } from "react";
import type { Store } from "../lib/store";
import type { Measurement, Milestone, Settings } from "../lib/types";
import { amountInput, dayMonth, lengthLabel, parseAmount, parseDecimal, uid, weightLabel } from "../lib/format";
import { dueFromConception, today, weekAt } from "../lib/pregnancy";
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

  const [error, setError] = useState("");
  async function save() {
    try {
      await store.saveSettings({
        baby_name: babyName.trim() || null,
        conception_date: conception || null,
        due_date: due,
        monthly_budget: settings.monthly_budget,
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

export function MeasurementForm({ store, dueDate, items, unavailable, onClose, onSaved }: { store: Store; dueDate: string | null; items: Measurement[]; unavailable: boolean; onClose: () => void; onSaved: () => void }) {
  const [editing, setEditing] = useState<Measurement | null>(null);
  const [date, setDate] = useState(today());
  const [length, setLength] = useState("");
  const [weight, setWeight] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function pick(m: Measurement | null) {
    setEditing(m);
    setDate(m?.date ?? today());
    setLength(m?.length_cm != null ? String(m.length_cm).replace(".", ",") : "");
    setWeight(m?.weight_g != null ? String(m.weight_g).replace(".", ",") : "");
    setNote(m?.note ?? "");
    setError("");
  }

  const len = parseDecimal(length);
  const wt = parseDecimal(weight);

  async function save() {
    setBusy(true);
    try {
      await store.saveMeasurement({ id: editing?.id ?? uid(), date, length_cm: len, weight_g: wt, note: note.trim() });
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  async function remove() {
    if (!editing || !confirmDelete()) return;
    setBusy(true);
    try {
      await store.deleteMeasurement(editing.id);
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <Modal title="Số đo của bé khi khám" onClose={onClose}>
      {unavailable && (
        <div className="error">
          Cần tạo bảng lưu số đo trước: mở Supabase → SQL Editor, chạy file supabase/measurements.sql trong repo, rồi tải lại app.
        </div>
      )}
      {error && <div className="error">{error}</div>}
      {items.length > 0 && (
        <div className="form">
          {items.map((m) => (
            <button key={m.id} className={`measure-row ${editing?.id === m.id ? "on" : ""}`} onClick={() => pick(editing?.id === m.id ? null : m)}>
              <span>
                <b>{dayMonth(m.date)}</b>
                {weekAt(dueDate, m.date) != null && <small> · tuần {weekAt(dueDate, m.date)}</small>}
                {m.note && <small className="measure-note">{m.note}</small>}
              </span>
              <span className="measure-vals">
                {m.length_cm != null ? lengthLabel(m.length_cm) : "–"} · {m.weight_g != null ? weightLabel(m.weight_g) : "–"}
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="section-label">{editing ? "Sửa số đo" : "Thêm số đo mới"}</div>
      <div className="form">
        <div className="field">
          <label htmlFor="me-date">Ngày khám</label>
          <input id="me-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="me-len">Chiều dài (cm) – không bắt buộc</label>
          <input id="me-len" inputMode="decimal" value={length} onChange={(e) => setLength(e.target.value)} placeholder="VD: 0,6 hoặc 30" />
        </div>
        <div className="field">
          <label htmlFor="me-wt">Cân nặng (gram) – không bắt buộc</label>
          <input id="me-wt" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="VD: 600" />
        </div>
        <div className="field">
          <label htmlFor="me-note">Ghi chú</label>
          <input id="me-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: CRL, BPD, tim thai 160 l/p" />
        </div>
      </div>
      <div className="footer-btns">
        {editing && <button className="btn danger" onClick={remove} disabled={busy}>Xóa</button>}
        <button className="btn dark" onClick={save} disabled={busy || unavailable || (len == null && wt == null)}>Lưu số đo</button>
      </div>
    </Modal>
  );
}
