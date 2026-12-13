import type { Milestone, Settings } from "../lib/types";
import type { Store } from "../lib/store";
import { babySize, parseDate, progress } from "../lib/pregnancy";
import { dayMonth } from "../lib/format";
import { ImageIcon, Photo } from "./common";
import { BabyIllustration, FruitIcon, WeekRing } from "./Illustrations";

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

  const name = settings.baby_name ? `bé ${settings.baby_name}` : "bé";

  return (
    <div className="journey hero" aria-label="Hành trình thai kỳ">
      <div className="hero-head">
        <div>
          <div className="hero-kicker">Tuần này</div>
          <div className="journey-title">
            {p.daysLeft > 0 ? `${name[0].toUpperCase()}${name.slice(1)} đang lớn từng ngày` : `Đã tới ngày gặp ${name}`}
          </div>
        </div>
        <span className="hero-chip">Tam cá nguyệt {p.trimester}</span>
      </div>
      <div className="hero-main">
        <WeekRing week={p.week} extraDays={p.extraDays} fraction={p.days / 280} />
        <BabyIllustration trimester={p.trimester as 1 | 2 | 3} />
      </div>
      {size && (
        <div className="fruit">
          <FruitIcon />
          <div className="fruit-name">
            <span>Bé to bằng</span>
            <strong>{size.fruit}</strong>
          </div>
          <div className="fruit-stats">
            <div><b>{size.length.replace("~", "")}</b><span>dài</span></div>
            <div><b>{size.weight.replace("~", "")}</b><span>nặng</span></div>
          </div>
        </div>
      )}
      <div className="hero-dates">
        <span>{`Dự sinh ${dayMonth(settings.due_date)}/${settings.due_date.slice(0, 4)}`}</span>
        <span>{p.daysLeft > 0 ? `Còn ${p.daysLeft} ngày` : "Đã tới ngày dự sinh"}</span>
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
