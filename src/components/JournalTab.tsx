import type { Store } from "../lib/store";
import { MOODS, type JournalEntry } from "../lib/types";
import { dayMonth } from "../lib/format";
import { parseDate, today, toISODate, weekAt } from "../lib/pregnancy";
import { Photo } from "./common";

interface Props {
  store: Store;
  entries: JournalEntry[];
  dueDate: string | null;
  onAdd: () => void;
  onEdit: (j: JournalEntry) => void;
}

const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export function JournalTab({ store, entries, dueDate, onAdd, onEdit }: Props) {
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = parseDate(today());
    d.setDate(d.getDate() - (6 - i));
    const iso = toISODate(d);
    const e = entries.find((x) => x.date === iso);
    return { iso, day: WEEKDAY[d.getDay()], color: e ? MOODS.find((m) => m.id === e.mood)?.color : undefined };
  });
  const photoCount = entries.reduce((s, e) => s + e.photos.length, 0);

  return (
    <section aria-label="Nhật ký">
      <div className="section-head">
        <h2>Nhật ký của Mami</h2>
        <div className="actions">
          <button className="btn dark hide-mobile" onClick={onAdd}>+ Viết nhật ký</button>
        </div>
      </div>
      <div className="row-wrap">
        <div className="side-col">
          <div className="grid-3" style={{ marginBottom: 0 }}>
            <div className="tile"><span className="label">Số bài đã viết</span><span className="value">{entries.length}</span></div>
            <div className="tile"><span className="label">Ảnh đã lưu</span><span className="value">{photoCount}</span></div>
          </div>
          <div className="tile" style={{ gap: 10 }}>
            <span className="label">Tâm trạng 7 ngày qua</span>
            <div className="moods-week">
              {last7.map((d) => (
                <div key={d.iso}><i style={d.color ? { background: d.color } : undefined} />{d.day}</div>
              ))}
            </div>
            <div className="pills">
              {MOODS.map((m) => (
                <span key={m.id} style={{ fontSize: 10, color: "#55555c", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <span className="dot" style={{ background: m.color }} />{m.label}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="card main-col" style={{ paddingTop: 4, paddingBottom: 4 }}>
          {entries.length === 0 ? (
            <div className="empty">Chưa có bài nhật ký nào. Viết vài dòng đầu tiên cho bé nhé.</div>
          ) : (
            entries.map((e) => {
              const mood = MOODS.find((m) => m.id === e.mood);
              const w = weekAt(dueDate, e.date);
              return (
                <article key={e.id} className="entry" onClick={() => onEdit(e)} tabIndex={0} onKeyDown={(k) => k.key === "Enter" && onEdit(e)}>
                  <div className="entry-date">
                    {e.date === today() ? "Hôm nay" : dayMonth(e.date)}
                    {w !== null && <span>Tuần {w}</span>}
                  </div>
                  <div className="entry-body">
                    {e.text && <div className="entry-text">{e.text}</div>}
                    {e.photos.length > 0 && (
                      <div className="thumbs">
                        {e.photos.map((p) => <Photo key={p} store={store} refId={p} className="thumb" alt="Ảnh nhật ký" />)}
                      </div>
                    )}
                    <div className="pills">
                      {mood && <span className="pill" style={{ background: mood.color, color: "#232326", fontWeight: 500 }}>{mood.label}</span>}
                      {e.tags.map((t) => <span key={t} className="pill">{t}</span>)}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
      <button className="fab" onClick={onAdd}>+ Viết nhật ký</button>
    </section>
  );
}
