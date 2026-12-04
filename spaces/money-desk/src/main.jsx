import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Wallet,
  ChartPie,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowRight,
  ReceiptText,
  Trash2,
} from "lucide-react";
import {
  House as HomeIcon,
  Receipt as RecordsIcon,
  ChartPieSlice as ReportIcon,
  ForkKnife,
  ShoppingBag as ShoppingIcon,
  Train,
  Heartbeat,
  FilmSlate,
  DotsThree,
  Briefcase,
  Money,
  Gift as GiftIcon,
  Plus as AddIcon,
} from "@phosphor-icons/react";
import { createStore, newId, dateKey, parseDay } from "./storage.mjs";
import {
  useAppStore,
  Language,
  SaveState,
  Loading,
  Modal,
  Confirm,
  Empty,
  Field,
  useTitle,
} from "./ui.jsx";
import {
  categories,
  amountToCents,
  monthly,
  breakdown,
  validate,
} from "./domain.mjs";
import { copy } from "./i18n.mjs";
import "./base.css";
import "./style.css";
const icons = {
  Utensils: ForkKnife,
  ShoppingBag: ShoppingIcon,
  TrainFront: Train,
  House: HomeIcon,
  HeartPulse: Heartbeat,
  Clapperboard: FilmSlate,
  Ellipsis: DotsThree,
  BriefcaseBusiness: Briefcase,
  Banknote: Money,
  Gift: GiftIcon,
};
const store = createStore({
  id: "money-desk",
  defaults: () => ({ schema: 1, lang: "zh-CN", records: [] }),
  validate,
});
function App() {
  const s = useAppStore(store),
    lang = s.value?.lang ?? "zh-CN",
    t = copy[lang],
    en = lang === "en";
  useTitle(t.title, lang);
  const [tab, setTab] = useState("overview"),
    [month, setMonth] = useState(dateKey().slice(0, 7)),
    [form, setForm] = useState(null),
    [deleting, setDeleting] = useState(null),
    [kind, setKind] = useState("all"),
    [cat, setCat] = useState("all"),
    [search, setSearch] = useState(""),
    [chartKind, setChartKind] = useState("expense");
  if (!s.value) return <Loading phase={s.phase} retry={() => store.retry()} />;
  const records = s.value.records,
    { rows, income, expense } = monthly(records, month),
    groups = breakdown(rows, chartKind),
    money = (n) =>
      new Intl.NumberFormat(lang, {
        style: "currency",
        currency: "CNY",
        currencyDisplay: "narrowSymbol",
        minimumFractionDigits: 2,
      }).format(n / 100),
    label = (c) => (en ? c.en : c.zh);
  const sorted = [...rows].sort(
      (a, b) => b.date.localeCompare(a.date) || b.created - a.created,
    ),
    filtered = sorted.filter(
      (r) =>
        (kind === "all" || r.kind === kind) &&
        (cat === "all" || r.category === cat) &&
        (!search ||
          `${r.note} ${label(categories.find((c) => c.id === r.category))}`
            .toLocaleLowerCase()
            .includes(search.toLocaleLowerCase())),
    );
  const changeMonth = (delta) => {
    const d = parseDay(month + "-01");
    d.setMonth(d.getMonth() + delta);
    setMonth(dateKey(d).slice(0, 7));
  };
  const save = (record) => {
    store.update((v) => ({
      ...v,
      records: form.id
        ? v.records.map((r) => (r.id === form.id ? { ...r, ...record } : r))
        : [...v.records, { ...record, id: newId(), created: Date.now() }],
    }));
    setMonth(record.date.slice(0, 7));
    setForm(null);
  };
  const openNew = () =>
    setForm({
      kind: "expense",
      category: "food",
      date: month === dateKey().slice(0, 7) ? dateKey() : month + "-01",
      note: "",
      amount: "",
    });
  function renderMonthPicker() {
    return (
      <div className="month-picker">
        <button
          className="icon-button"
          aria-label={t.previous}
          onClick={() => changeMonth(-1)}
        >
          <ChevronLeft size={18} />
        </button>
        <label>
          <span className="sr-only">{t.month}</span>
          <input
            type="month"
            value={month}
            min="1900-01"
            max="9999-12"
            onChange={(e) => e.target.value && setMonth(e.target.value)}
          />
        </label>
        <button
          className="icon-button"
          aria-label={t.next}
          onClick={() => changeMonth(1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    );
  }
  function renderEntryList(items) {
    return (
      <div className="entry-list">
        {items.map((r) => {
          const c = categories.find((c) => c.id === r.category),
            Icon = icons[c.icon];
          return (
            <button
              key={r.id}
              className="entry"
              onClick={() =>
                setForm({ ...r, amount: (r.cents / 100).toFixed(2) })
              }
              aria-label={`${t.edit}: ${r.note || label(c)}, ${money(r.cents)}`}
            >
              <span className="category-icon" style={{ "--category": c.color }}>
                <Icon size={21} weight="duotone" />
              </span>
              <span className="entry-name">
                <strong>{r.note || label(c)}</strong>
                <small>
                  {label(c)}
                  <span>·</span>
                  {new Intl.DateTimeFormat(lang, {
                    month: "short",
                    day: "numeric",
                  }).format(parseDay(r.date))}
                </small>
              </span>
              <strong className={"entry-amount currency " + r.kind}>
                {r.kind === "income" ? "+" : "−"}
                {money(r.cents)}
              </strong>
              <ArrowUpRight size={16} className="entry-arrow" />
            </button>
          );
        })}
      </div>
    );
  }
  function renderDonut() {
    const total = groups.reduce((s, g) => s + g.cents, 0);
    let pos = 0;
    const gradient = groups
      .map((g) => {
        const begin = pos;
        pos += (g.cents / total) * 100;
        return `${g.color} ${begin}% ${pos}%`;
      })
      .join(",");
    return (
      <div className="donut-wrap">
        <div
          className="donut"
          role="img"
          aria-label={groups
            .map((g) => `${label(g)} ${money(g.cents)}`)
            .join(", ")}
          style={{
            background: total ? `conic-gradient(${gradient})` : "var(--soft)",
          }}
        >
          <div>
            <span>{t[chartKind]}</span>
            <strong className="currency">{money(total)}</strong>
          </div>
        </div>
        {!total && <p className="muted small">{t.noStats}</p>}
      </div>
    );
  }
  const nav = [
    ["overview", HomeIcon],
    ["ledger", RecordsIcon],
    ["reports", ReportIcon],
  ];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">
            <Wallet size={23} />
          </span>
          <div>
            <strong>{t.title}</strong>
            <p>{en ? "GO BOT SPACE" : "GO BOT SPACE"}</p>
          </div>
        </div>
        <nav
          className="nav money-nav"
          aria-label={en ? "Main navigation" : "主导航"}
        >
          {nav.map(([id, Icon]) => (
            <React.Fragment key={id}>
              <button
                data-page={id}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => {
                  setTab(id);
                  if (id === "overview") setChartKind("expense");
                }}
              >
                <Icon size={21} weight={tab === id ? "fill" : "regular"} />
                <span className="nav-label">{t[id]}</span>
              </button>
              {id === "ledger" && (
                <button
                  className="nav-add"
                  aria-label={t.add}
                  onClick={openNew}
                >
                  <span className="nav-add-mark">
                    <AddIcon size={25} weight="light" />
                  </span>
                  <span className="nav-add-label">{t.add}</span>
                </button>
              )}
            </React.Fragment>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="foot-art">
            <span />
            <span />
            <span />
          </div>
          <p>{t.savedHint}</p>
          <span>Money Desk</span>
        </div>
      </aside>
      <main className={"content " + (tab === "overview" ? "money-home" : "")}>
        <header className="page-heading">
          <div>
            <p className="eyebrow">{en ? "YOUR DAILY LEDGER" : "日常账本"}</p>
            <h1>{tab === "overview" ? t.title : t[tab]}</h1>
            <p className="heading-subtitle">
              {tab === "overview" ? t.subtitle : t.currencyNote}
            </p>
          </div>
          <div className="heading-actions">
            <SaveState
              phase={s.phase}
              lang={lang}
              retry={() => store.retry()}
            />
            <Language
              lang={lang}
              onChange={(lang) => store.update((v) => ({ ...v, lang }))}
            />
          </div>
        </header>
        <div className="toolbar">
          {renderMonthPicker()}
          <button className="primary" onClick={openNew}>
            <Plus size={19} />
            {t.add}
          </button>
        </div>
        <div key={tab} className="fade-in">
          {tab === "overview" && (
            <>
              <section className="summary-grid">
                <div className="balance-card">
                  <span className="balance-pattern" aria-hidden="true" />
                  <p>{t.balance}</p>
                  <h2 className="currency">{money(income - expense)}</h2>
                  <small>{t.balanceNote}</small>
                  <Wallet size={28} className="balance-wallet" />
                </div>
                <div className="summary-card">
                  <span className="trend-icon income">
                    <ArrowDownLeft size={22} />
                  </span>
                  <p>{t.income}</p>
                  <strong className="currency">{money(income)}</strong>
                  <small>
                    {rows.filter((r) => r.kind === "income").length} {t.records}
                  </small>
                </div>
                <div className="summary-card">
                  <span className="trend-icon expense">
                    <ArrowUpRight size={22} />
                  </span>
                  <p>{t.expense}</p>
                  <strong className="currency">{money(expense)}</strong>
                  <small>
                    {rows.filter((r) => r.kind === "expense").length}{" "}
                    {t.records}
                  </small>
                </div>
              </section>
              <div className="overview-grid">
                <section className="panel recent-panel">
                  <div className="section-heading">
                    <div>
                      <h2>{t.recent}</h2>
                      <p className="muted small">{t.recentSubtitle}</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setTab("ledger")}
                    >
                      {t.seeAll}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                  {rows.length ? (
                    renderEntryList(sorted.slice(0, 6))
                  ) : (
                    <Empty
                      icon={ReceiptText}
                      title={t.noRecords}
                      detail={t.noRecordsText}
                      action={t.add}
                      onAction={openNew}
                    />
                  )}
                </section>
                <section className="panel breakdown-panel">
                  <div className="section-heading">
                    <h2>{t.spending}</h2>
                    <ChartPie size={19} className="muted" />
                  </div>
                  {renderDonut()}
                  {groups.slice(0, 4).map((g) => (
                    <div key={g.id} className="legend-row">
                      <span style={{ background: g.color }} />
                      <span>{label(g)}</span>
                      <strong>
                        {Math.round((g.cents / expense) * 100) || 0}%
                      </strong>
                    </div>
                  ))}
                  <button
                    className="text-button report-link"
                    onClick={() => setTab("reports")}
                  >
                    {t.reports}
                    <ArrowRight size={16} />
                  </button>
                </section>
              </div>
            </>
          )}
          {tab === "ledger" && (
            <section className="panel">
              <div className="ledger-filters">
                <div className="search-field">
                  <Search size={18} />
                  <input
                    type="search"
                    aria-label={t.search}
                    placeholder={t.search}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  aria-label={t.category}
                  value={cat}
                  onChange={(e) => setCat(e.target.value)}
                >
                  <option value="all">{t.allCategories}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {label(c)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ledger-subhead">
                <div className="segmented">
                  {["all", "expense", "income"].map((k) => (
                    <button
                      key={k}
                      aria-pressed={kind === k}
                      onClick={() => setKind(k)}
                    >
                      {t[k]}
                    </button>
                  ))}
                </div>
                <span className="muted small">
                  {filtered.length} {t.records}
                </span>
              </div>
              {filtered.length ? (
                renderEntryList(filtered)
              ) : (
                <Empty
                  icon={ReceiptText}
                  title={t.nothing}
                  detail={t.nothingText}
                />
              )}
            </section>
          )}
          {tab === "reports" && (
            <>
              <section className="report-summary">
                {[
                  ["earned", income],
                  ["spent", expense],
                  ["net", income - expense],
                ].map(([key, n]) => (
                  <div key={key}>
                    <span>{t[key]}</span>
                    <strong className="currency">{money(n)}</strong>
                  </div>
                ))}
              </section>
              {rows.length ? (
                <div className="reports-grid">
                  <section className="panel">
                    <div className="section-heading">
                      <h2>{t.byCategory}</h2>
                      <div className="segmented">
                        {["expense", "income"].map((k) => (
                          <button
                            key={k}
                            aria-pressed={chartKind === k}
                            onClick={() => setChartKind(k)}
                          >
                            {t[k]}
                          </button>
                        ))}
                      </div>
                    </div>
                    {renderDonut()}
                    <div className="category-details">
                      {groups.map((g) => (
                        <div className="category-stat" key={g.id}>
                          <div>
                            <span
                              className="legend-dot"
                              style={{ background: g.color }}
                            />
                            {label(g)}
                            <strong className="currency">
                              {money(g.cents)}
                            </strong>
                          </div>
                          <div className="progress-track">
                            <span
                              style={{
                                width:
                                  (g.cents /
                                    (chartKind === "income"
                                      ? income
                                      : expense)) *
                                    100 +
                                  "%",
                                background: g.color,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section className="panel">
                    <div className="section-heading">
                      <div>
                        <h2>{t.daily}</h2>
                        <p className="muted small">{t.dailyCaption}</p>
                      </div>
                    </div>
                    <DailyChart
                      rows={rows}
                      month={month}
                      t={t}
                      lang={lang}
                      money={money}
                    />
                    <div className="chart-legend">
                      <span>
                        <i style={{ background: "#c4b1ef" }} />
                        {t.income}
                      </span>
                      <span>
                        <i style={{ background: "#6043bc" }} />
                        {t.expense}
                      </span>
                    </div>
                  </section>
                </div>
              ) : (
                <section className="panel">
                  <Empty
                    icon={ChartPie}
                    title={t.noStats}
                    detail={t.noStatsText}
                    action={t.add}
                    onAction={openNew}
                  />
                </section>
              )}
            </>
          )}
        </div>
        <footer className="content-foot">
          <span>{t.strap}</span>
          <SaveState phase={s.phase} lang={lang} retry={() => store.retry()} />
        </footer>
      </main>
      {form && (
        <EntryForm
          key={form.id || "new"}
          initial={form}
          t={t}
          en={en}
          onClose={() => setForm(null)}
          onSave={save}
          onDelete={() => {
            setDeleting(form.id);
            setForm(null);
          }}
        />
      )}
      {deleting && (
        <Confirm
          lang={lang}
          title={t.deleteTitle}
          description={t.deleteText}
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            store.update((v) => ({
              ...v,
              records: v.records.filter((r) => r.id !== deleting),
            }));
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}
function EntryForm({ initial, t, en, onClose, onSave, onDelete }) {
  const [f, setF] = useState(initial),
    [error, setError] = useState("");
  const patch = (key, value) => setF((v) => ({ ...v, [key]: value }));
  return (
    <Modal title={initial.id ? t.edit : t.add} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const cents = amountToCents(f.amount);
          if (!cents) {
            setError(t.invalidAmount);
            return;
          }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) {
            setError(t.invalidDate);
            return;
          }
          onSave({
            kind: f.kind,
            cents,
            category: f.category,
            date: f.date,
            note: f.note.trim(),
          });
        }}
      >
        <div className="segmented entry-kind">
          {["expense", "income"].map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={f.kind === k}
              onClick={() =>
                setF((v) => ({
                  ...v,
                  kind: k,
                  category: categories.find((c) => c.kind === k).id,
                }))
              }
            >
              {t[k]}
            </button>
          ))}
        </div>
        <Field label={t.amount}>
          <div className="amount-input">
            <span>¥</span>
            <input
              autoFocus
              aria-label={t.amount}
              required
              inputMode="decimal"
              placeholder="0.00"
              value={f.amount}
              onChange={(e) => patch("amount", e.target.value)}
            />
          </div>
        </Field>
        <p className="form-note">{t.amountHint}</p>
        <div className="form-grid entry-fields">
          <Field label={t.category}>
            <select
              value={f.category}
              onChange={(e) => patch("category", e.target.value)}
            >
              {categories
                .filter((c) => c.kind === f.kind)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {en ? c.en : c.zh}
                  </option>
                ))}
            </select>
          </Field>
          <Field label={t.date}>
            <input
              type="date"
              required
              min="1900-01-01"
              max="9999-12-31"
              value={f.date}
              onChange={(e) => patch("date", e.target.value)}
            />
          </Field>
          <Field label={t.note} className="span-2">
            <input
              maxLength={160}
              value={f.note}
              placeholder={t.notePlaceholder}
              onChange={(e) => patch("note", e.target.value)}
            />
          </Field>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          {initial.id && (
            <button
              type="button"
              className="text-button delete-action"
              onClick={onDelete}
            >
              <Trash2 size={17} />
              {t.delete}
            </button>
          )}
          <button type="button" className="secondary" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="primary" type="submit">
            {t.save}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function DailyChart({ rows, month, t, lang, money }) {
  const [y, m] = month.split("-").map(Number),
    days = new Date(y, m, 0).getDate(),
    data = Array.from({ length: days }, (_, i) => {
      const date = month + "-" + String(i + 1).padStart(2, "0"),
        r = rows.filter((r) => r.date === date);
      return {
        date,
        income: r
          .filter((r) => r.kind === "income")
          .reduce((a, r) => a + r.cents, 0),
        expense: r
          .filter((r) => r.kind === "expense")
          .reduce((a, r) => a + r.cents, 0),
      };
    }),
    max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  return (
    <div className="daily-chart">
      <div className="chart-scale">
        <span>{money(max)}</span>
        <span>{money(max / 2)}</span>
        <span>{money(0)}</span>
      </div>
      <div
        className="bars"
        role="img"
        aria-label={data
          .filter((d) => d.income || d.expense)
          .map(
            (d) =>
              `${d.date}: ${t.income} ${money(d.income)}, ${t.expense} ${money(d.expense)}`,
          )
          .join("; ")}
      >
        {data.map((d, i) => (
          <div
            className="bar-pair"
            key={d.date}
            title={`${d.date}: ${money(d.income)} / ${money(d.expense)}`}
          >
            <div className="bar-height">
              <i
                style={{
                  height:
                    Math.max(d.income ? 2 : 0, (d.income / max) * 100) + "%",
                  background: "#c4b1ef",
                }}
              />
              <i
                style={{
                  height:
                    Math.max(d.expense ? 2 : 0, (d.expense / max) * 100) + "%",
                  background: "#6043bc",
                }}
              />
            </div>
            <span>{i === 0 || i === days - 1 || i % 7 === 0 ? i + 1 : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
