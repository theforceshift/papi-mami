import { useMemo, useState } from "react";
import type { Store } from "../lib/store";
import { CATEGORIES, categoryStyle, type Expense, type Settings } from "../lib/types";
import { dayMonth, monthKey, monthLabel, vnd, vndShort } from "../lib/format";
import { today } from "../lib/pregnancy";

interface Props {
  store: Store;
  expenses: Expense[];
  settings: Settings;
  onAdd: () => void;
  onEdit: (e: Expense) => void;
}

export function ExpenseTab({ expenses, settings, onAdd, onEdit }: Props) {
  const months = useMemo(() => {
    const set = new Set(expenses.map((e) => monthKey(e.date)));
    set.add(monthKey(today()));
    return [...set].sort().reverse();
  }, [expenses]);
  const [month, setMonth] = useState(monthKey(today()));
  const [filter, setFilter] = useState<string>("all");

  const inMonth = expenses.filter((e) => monthKey(e.date) === month);
  const shown = filter === "all" ? inMonth : inMonth.filter((e) => e.category === filter);
  const monthTotal = inMonth.reduce((s, e) => s + e.amount, 0);
  const shownTotal = shown.reduce((s, e) => s + e.amount, 0);
  const allTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const budget = settings.monthly_budget;
  const left = budget - monthTotal;
  const usedPct = budget > 0 ? Math.min(100, (monthTotal / budget) * 100) : 0;

  const byCat = CATEGORIES.map((c) => ({ ...c, total: inMonth.filter((e) => e.category === c.name).reduce((s, e) => s + e.amount, 0) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
  const maxCat = byCat[0]?.total ?? 1;

  function exportCSV() {
    const rows = [["Ngày", "Khoản chi", "Phân loại", "Ghi chú", "Số tiền"]];
    for (const e of [...expenses].sort((a, b) => a.date.localeCompare(b.date))) rows.push([e.date, e.name, e.category, e.note, String(e.amount)]);
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `chi-tieu-papi-mami-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section aria-label="Chi tiêu">
      <div className="section-head">
        <h2>Chi tiêu</h2>
        <div className="actions">
          <select className="btn" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Chọn tháng">
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </select>
          <button className="btn" onClick={exportCSV} disabled={!expenses.length}>Xuất CSV</button>
          <button className="btn dark hide-mobile" onClick={onAdd}>+ Thêm khoản chi</button>
        </div>
      </div>

      <div className="grid-3">
        <div className="tile">
          <span className="label">{monthLabel(month)}</span>
          <span className="value">{vnd(monthTotal)}</span>
        </div>
        <div className="tile">
          <span className="label">{left >= 0 ? "Ngân sách còn lại" : "Vượt ngân sách"}</span>
          <span className="value">{vnd(Math.abs(left))}</span>
          <div className={`bar ${left < 0 ? "over" : ""}`}><span style={{ width: `${usedPct}%` }} /></div>
        </div>
        <div className="tile">
          <span className="label">Tổng từ đầu thai kỳ</span>
          <span className="value">{vnd(allTotal)}</span>
        </div>
      </div>

      <div className="filters" role="group" aria-label="Lọc theo phân loại">
        <button className="filter" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
          <span className="dot" style={{ background: "#232326" }} />Tất cả
        </button>
        {CATEGORIES.map((c) => (
          <button key={c.name} className="filter" aria-pressed={filter === c.name} onClick={() => setFilter(c.name)}>
            <span className="dot" style={{ background: c.color }} />{c.name}
          </button>
        ))}
      </div>

      <div className="row-wrap">
        <div className="card main-col">
          {shown.length === 0 ? (
            <div className="empty">Chưa có khoản chi nào {filter !== "all" ? `loại "${filter}" ` : ""}trong {monthLabel(month).toLowerCase()}.</div>
          ) : (
            <>
              <table className="sheet">
                <thead>
                  <tr><th>Ngày</th><th>Khoản chi</th><th>Phân loại</th><th>Ghi chú</th><th className="num">Số tiền</th></tr>
                </thead>
                <tbody>
                  {shown.map((e) => (
                    <tr key={e.id} className="click" onClick={() => onEdit(e)} tabIndex={0} onKeyDown={(k) => k.key === "Enter" && onEdit(e)}>
                      <td style={{ color: "var(--muted)", whiteSpace: "nowrap" }}>{dayMonth(e.date)}</td>
                      <td style={{ fontWeight: 500 }}>{e.name}{e.receipt ? <span className="pill" style={{ marginLeft: 6 }}>có bill</span> : null}</td>
                      <td style={{ whiteSpace: "nowrap", fontSize: 12 }}><span className="dot" style={{ background: categoryStyle(e.category).color, marginRight: 6 }} />{e.category}</td>
                      <td style={{ color: "var(--muted)" }}>{e.note}</td>
                      <td className="num">{vnd(e.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><td colSpan={4}>Tổng {filter === "all" ? monthLabel(month).toLowerCase() : filter}</td><td className="num" style={{ fontSize: 17 }}>{vnd(shownTotal)}</td></tr>
                </tfoot>
              </table>
              <div className="list">
                {shown.map((e) => {
                  const c = categoryStyle(e.category);
                  return (
                    <button key={e.id} className="list-item" onClick={() => onEdit(e)}>
                      <span className="list-icon" style={{ background: c.tint }}><span className="dot" style={{ background: c.color, width: 10, height: 10 }} /></span>
                      <span className="list-main">
                        <b>{e.name}</b>
                        <span>{[dayMonth(e.date), e.category, e.note].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span style={{ fontSize: 14, whiteSpace: "nowrap" }}>{vnd(e.amount)}</span>
                    </button>
                  );
                })}
                <div className="list-total"><span>Tổng</span><span>{vnd(shownTotal)}</span></div>
              </div>
            </>
          )}
        </div>
        {byCat.length > 0 && (
          <div className="side-col">
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Theo phân loại ({monthLabel(month).toLowerCase()})</span>
              {byCat.map((c) => (
                <div key={c.name} className="cat-row">
                  <div className="top-line">
                    <span><span className="dot" style={{ background: c.color, marginRight: 6 }} />{c.name}</span>
                    <span style={{ color: "#55555c" }}>{vndShort(c.total)}</span>
                  </div>
                  <div className="bar"><span style={{ width: `${(c.total / maxCat) * 100}%`, background: c.color }} /></div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <button className="fab" onClick={onAdd}>+ Thêm khoản chi</button>
    </section>
  );
}
