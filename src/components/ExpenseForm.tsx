import { useState } from "react";
import type { Store } from "../lib/store";
import { CATEGORIES, type Category, type Expense } from "../lib/types";
import { amountInput, parseAmount, uid } from "../lib/format";
import { today } from "../lib/pregnancy";
import { compressImage } from "../lib/image";
import { CameraIcon, ImageIcon, Modal, Photo, errorText, useFilePicker } from "./common";

interface Props {
  store: Store;
  initial?: Expense;
  onClose: () => void;
  onSaved: () => void;
}

export function ExpenseForm({ store, initial, onClose, onSaved }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [amount, setAmount] = useState(amountInput(initial?.amount ?? 0));
  const [date, setDate] = useState(initial?.date ?? today());
  const [category, setCategory] = useState<Category | null>(initial?.category ?? null);
  const [note, setNote] = useState(initial?.note ?? "");
  const [receipt, setReceipt] = useState<string | null>(initial?.receipt ?? null);
  const [preview, setPreview] = useState<string | null>(null);
  const [aiFilled, setAiFilled] = useState(false);
  const [busy, setBusy] = useState<"" | "scan" | "save" | "delete">("");
  const [error, setError] = useState("");

  async function handleBill([file]: File[]) {
    setError("");
    setBusy("scan");
    try {
      const blob = await compressImage(file, "bill");
      setPreview(URL.createObjectURL(blob));
      // Upload the bill photo first so it is kept even if the AI step fails.
      const ref = await store.uploadPhoto(blob, "receipts");
      setReceipt(ref);
      const r = await store.scanBill(blob);
      if (r.name) setName(r.name);
      if (r.amount) setAmount(amountInput(r.amount));
      if (r.date) setDate(r.date);
      if (r.category) setCategory(r.category);
      if (r.note) setNote(r.note);
      setAiFilled(true);
    } catch (e) {
      setError(errorText(e) + " Anh chị nhập tay các ô bên dưới nhé.");
    } finally {
      setBusy("");
    }
  }
  const camera = useFilePicker(handleBill, { capture: true });
  const library = useFilePicker(handleBill);

  const amountNum = parseAmount(amount);
  // Only the amount is required. Photo, name and category are optional:
  // a missing category falls back to "Khác", a missing name to the category.
  const finalCategory: Category = category ?? "Khác";

  async function save() {
    if (busy) return;
    if (amountNum <= 0) {
      setError("Nhập số tiền trước khi lưu nhé.");
      return;
    }
    setBusy("save");
    setError("");
    try {
      await store.saveExpense({
        id: initial?.id ?? uid(),
        created_at: initial?.created_at,
        name: name.trim() || finalCategory,
        amount: amountNum,
        date: date || today(),
        category: finalCategory,
        note: note.trim(),
        receipt,
      });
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
      await store.deleteExpense(initial.id);
      onSaved();
    } catch (e) {
      setError(errorText(e));
      setBusy("");
    }
  }

  return (
    <Modal title={initial ? "Sửa khoản chi" : "Thêm khoản chi"} onClose={onClose}>
      {camera.input}
      {library.input}
      {receipt || preview ? (
        <div className="scanned">
          {preview ? <img src={preview} alt="Ảnh bill" /> : <Photo store={store} refId={receipt!} alt="Ảnh bill" />}
          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
            {busy === "scan" ? (
              <span className="msg"><span className="spinner" /> AI đang đọc bill...</span>
            ) : aiFilled ? (
              <>
                <span className="badge">AI đã điền sẵn</span>
                <span className="msg">Kiểm tra lại các ô bên dưới rồi lưu nhé.</span>
              </>
            ) : (
              <span className="msg">Ảnh bill đã đính kèm.</span>
            )}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button className="chip-btn" onClick={camera.open} disabled={!!busy}>Chụp lại</button>
              <button className="chip-btn" onClick={library.open} disabled={!!busy}>Chọn ảnh khác</button>
              <button
                className="chip-btn"
                onClick={() => { setReceipt(null); setPreview(null); setAiFilled(false); }}
                disabled={!!busy}
              >
                Bỏ ảnh
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="scan">
          <span style={{ fontWeight: 500 }}>Có bill? Để AI tự điền <span className="opt">(không bắt buộc)</span></span>
          <div className="scan-actions">
            <button className="btn lime" onClick={camera.open} disabled={!!busy}>
              <CameraIcon size={18} /> Chụp bill
            </button>
            <button className="btn" onClick={library.open} disabled={!!busy}>
              <ImageIcon size={18} /> Chọn từ thư viện
            </button>
          </div>
          <small>{store.mode === "local" ? "Chế độ dùng thử: chỉ lưu ảnh, AI cần Supabase" : "Không có ảnh? Cứ nhập tay bên dưới rồi lưu"}</small>
        </div>
      )}

      {error && <div className="error">{error}</div>}

      <div className="form">
        <div className="field">
          <label htmlFor="ex-name">Tên khoản chi</label>
          <input id="ex-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Siêu âm, sữa bầu... (không bắt buộc)" />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="ex-amount">Số tiền (₫)</label>
            <input
              id="ex-amount"
              className="big"
              inputMode="numeric"
              value={amount}
              placeholder="0"
              onChange={(e) => setAmount(e.target.value)}
              onBlur={() => setAmount(amountInput(parseAmount(amount)))}
            />
          </div>
          <div className="field">
            <label htmlFor="ex-date">Ngày</label>
            <input id="ex-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <span className="label">Phân loại {aiFilled && category ? "· AI gợi ý" : category ? "" : "· mặc định Khác"}</span>
          <div className="choices">
            {CATEGORIES.map((c) => (
              <button key={c.name} className="choice" aria-pressed={category === c.name} onClick={() => setCategory(category === c.name ? null : c.name)}>
                <span className="dot" style={{ background: c.color }} />
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="ex-note">Ghi chú</label>
          <input id="ex-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Không bắt buộc" />
        </div>
      </div>

      <div className="footer-btns">
        {initial && (
          <button className="btn danger" onClick={remove} disabled={!!busy}>Xóa</button>
        )}
        <button className="btn dark" onClick={save} disabled={!!busy}>
          {busy === "save" ? "Đang lưu..." : "Lưu khoản chi"}
        </button>
      </div>
    </Modal>
  );
}

export function confirmDelete(): boolean {
  return window.confirm("Xóa mục này? Không khôi phục lại được.");
}
