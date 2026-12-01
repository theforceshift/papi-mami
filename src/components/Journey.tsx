import type { Milestone, Settings } from "../lib/types";
import type { Store } from "../lib/store";
import { babySize, parseDate, progress } from "../lib/pregnancy";
import { dayMonth } from "../lib/format";
import { ImageIcon, Photo } from "./common";

interface Props {
  store: Store;
  settings: Settings;
  milestones: Milestone[];
  onAddMilestone: () => void;
  onOpenMilestone: (m: Milestone) => void;
  onOpenSettings: () => void;
}

const DAY = 86400000;

export function Journey({ store, settings, milestones, onAddMilestone, onOpenMilestone, onOpenSettings }: Props) {
  if (!settings.due_date) {
    return (
      <div className="journey">
        <div className="journey-head">
          <div>
            <div className="journey-title">Chào Papi Mami</div>
            <div className="journey-sub">Nhập tên bé và ngày thụ thai để app tự tính tuần thai và vẽ timeline 40 tuần.</div>
          </div>
          <button className="btn lime" onClick={onOpenSettings}>Bắt đầu</button>
        </div>
      </div>
    );
  }
  const p = progress(settings.due_date);
  const size = babySize(p.week);
  const lmp = parseDate(settings.due_date).getTime() - 280 * DAY;
  const pos = (date: string) => Math.min(100, Math.max(0, ((parseDate(date).getTime() - lmp) / (280 * DAY)) * 100));
  const latest = [...milestones].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <div className="journey" aria-label="Hành trình thai kỳ">
      <div className="journey-head">
        <div>
          <div className="journey-sub">
            {p.daysLeft > 0 ? `Dự sinh ${dayMonth(settings.due_date)}/${settings.due_date.slice(0, 4)}` : "Đã tới ngày dự sinh"}
          </div>
          <div className="journey-title">
            Tuần {p.week}
            {p.extraDays ? ` + ${p.extraDays} ngày` : ""}
            {size ? ` · ${settings.baby_name ? `bé ${settings.baby_name}` : "bé"} to bằng ${size.fruit}` : ""}
          </div>
        </div>
        <div className="journey-stats">
          <div>
            <div className="stat-num">{p.daysLeft}</div>
            <div className="stat-label">ngày nữa</div>
          </div>
          <div className="hide-mobile">
            <div className="stat-num">{p.trimester}</div>
            <div className="stat-label">tam cá nguyệt</div>
          </div>
        </div>
      </div>
      <div className="track">
        {milestones.map((m) => (
          <button
            key={m.id}
            className="mile"
            style={{ left: `${pos(m.date)}%` }}
            onClick={() => onOpenMilestone(m)}
            aria-label={`Mốc: ${m.title}`}
            title={`${m.title} · ${dayMonth(m.date)}`}
          >
            {m.photo ? <Photo store={store} refId={m.photo} alt={m.title} /> : <ImageIcon />}
          </button>
        ))}
        <div className="ticks" aria-hidden="true">
          {Array.from({ length: 40 }, (_, i) => i + 1).map((w) => (
            <span key={w} className={`tick ${w % 4 === 0 ? "big" : ""} ${w === p.week ? "now" : w < p.week ? "done" : ""}`} />
          ))}
        </div>
      </div>
      <div className="journey-foot">
        <span>{latest ? `Mốc gần nhất: ${latest.title} · ${dayMonth(latest.date)}` : "Chưa có mốc ảnh nào"}</span>
        <button className="chip-btn" onClick={onAddMilestone}>+ Mốc ảnh</button>
      </div>
    </div>
  );
}
