import { useState } from "react";
import type { Store } from "../lib/store";
import { BODY_TAGS, MOODS, type JournalEntry, type Milestone, type Mood } from "../lib/types";
import { uid } from "../lib/format";
import { today, weekAt } from "../lib/pregnancy";
import { compressImage } from "../lib/image";
import { CameraIcon, Modal, Photo, errorText, useFilePicker } from "./common";
import { confirmDelete } from "./ExpenseForm";

interface Props {
  store: Store;
  dueDate: string | null;
  initial?: JournalEntry;
  milestones: Milestone[];
  onClose: () => void;
  onSaved: () => void;
}

export function JournalForm({ store, dueDate, initial, milestones, onClose, onSaved }: Props) {
  const [date, setDate] = useState(initial?.date ?? today());
  const [mood, setMood] = useState<Mood>(initial?.mood ?? "vui");
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [text, setText] = useState(initial?.text ?? "");
  const [photos, setPhotos] = useState<string[]>(initial?.photos ?? []);
  const existingMilestone = initial ? milestones.find((m) => m.journal_id === initial.id) : undefined;
  const [pin, setPin] = useState(!!existingMilestone);
  const [pinTitle, setPinTitle] = useState(existingMilestone?.title ?? "");
  const [busy, setBusy] = useState<"" | "upload" | "save" | "delete">("");
  const [error, setError] = useState("");

  const picker = useFilePicker(async (files) => {
    setBusy("upload");
    setError("");
    try {
      for (const f of files) {
        const ref = await store.uploadPhoto(await compressImage(f), "journal");
        setPhotos((p) => [...p, ref]);
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }, { multiple: true });

  const week = weekAt(dueDate, date);
  const canSave = (text.trim() || photos.length) && !busy && (!pin || (photos.length > 0 && pinTitle.trim()));

  async function save() {
    if (!canSave) return;
    setBusy("save");
    setError("");
    try {
      const id = initial?.id ?? uid();
      await store.saveJournal({ id, created_at: initial?.created_at, date, mood, tags, text: text.trim(), photos });
      if (pin && photos.length) {
        await store.saveMilestone({ id: existingMilestone?.id ?? uid(), date, title: pinTitle.trim(), photo: photos[0], journal_id: id });
      } else if (!pin && existingMilestone) {
        await store.deleteMilestone(existingMilestone.id);
      }
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setBusy("");
    }
  }

  async function remove() {
    if (!initial || !confirmDelete()) return;
    setBusy("delete");
    try {
      if (existingMilestone) await store.deleteMilestone(existingMilestone.id);
      await store.deleteJournal(initial.id);
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setBusy("");
    }
  }

  const toggleTag = (t: string) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  return (
    <Modal title={initial ? "Sửa nhật ký" : "Hôm nay Mami thế nào?"} onClose={onClose}>
      {picker.input}
      {error && <div className="error">{error}</div>}
      <div className="form">
        <div className="field">
          <label htmlFor="jo-date">Ngày {week !== null ? `· tuần ${week}` : ""}</label>
          <input id="jo-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="field">
          <span className="label">Tâm trạng</span>
          <div className="choices">
            {MOODS.map((m) => (
              <button key={m.id} className="choice" aria-pressed={mood === m.id} onClick={() => setMood(m.id)}>
                <span className="dot" style={{ background: m.color, border: "1px solid rgba(0,0,0,.08)" }} />
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="label">Cơ thể hôm nay</span>
          <div className="choices">
            {BODY_TAGS.map((t) => (
              <button key={t} className="choice pinkish" aria-pressed={tags.includes(t)} onClick={() => toggleTag(t)}>{t}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="jo-text">Vài dòng cho bé</label>
          <textarea id="jo-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Hôm nay mẹ thèm..., bé đạp..., đi khám thấy..." />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 500 }}>Ảnh</span>
        <div className="photo-grid">
          {photos.map((p) => (
            <div key={p} className="photo-cell">
              <Photo store={store} refId={p} className="thumb" alt="Ảnh nhật ký" />
              <button onClick={() => setPhotos((cur) => cur.filter((x) => x !== p))} aria-label="Bỏ ảnh này">×</button>
            </div>
          ))}
          <button className="add-photo" onClick={picker.open} disabled={!!busy}>
            {busy === "upload" ? <span className="spinner" /> : <CameraIcon size={18} />}
            Thêm ảnh
          </button>
        </div>
        <label className="check">
          <input type="checkbox" checked={pin} onChange={(e) => setPin(e.target.checked)} />
          Ghim ảnh đầu tiên làm mốc trên timeline
        </label>
        {pin && (
          <div className="form">
            <div className="field">
              <label htmlFor="jo-pin">Tên mốc</label>
              <input id="jo-pin" value={pinTitle} onChange={(e) => setPinTitle(e.target.value)} placeholder="VD: Nghe tim thai, ảnh bụng tuần 20" />
            </div>
          </div>
        )}
        {pin && !photos.length && <span className="msg">Thêm ít nhất 1 ảnh để ghim làm mốc.</span>}
      </div>

      <div className="footer-btns">
        {initial && <button className="btn danger" onClick={remove} disabled={!!busy}>Xóa</button>}
        <button className="btn dark" onClick={save} disabled={!canSave}>{busy === "save" ? "Đang lưu..." : "Lưu nhật ký"}</button>
      </div>
    </Modal>
  );
}
