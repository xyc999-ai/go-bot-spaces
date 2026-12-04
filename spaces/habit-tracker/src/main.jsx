import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  CalendarDays,
  SlidersHorizontal,
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowRight,
  Flame,
  Target,
  Pencil,
  Trash2,
  Leaf,
} from "lucide-react";
import { createStore, dateKey, parseDay, shiftDay, newId } from "./storage.mjs";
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
  templates,
  colors,
  isDue,
  completion,
  streak,
  weekRate,
  toggle,
  validate,
} from "./domain.mjs";
import { copy } from "./i18n.mjs";
import { HabitArtwork } from "./artwork.jsx";
import "./base.css";
import "./style.css";
const store = createStore({
  id: "habit-tracker",
  defaults: () => ({ schema: 1, lang: "zh-CN", habits: [] }),
  validate,
});
function App() {
  const s = useAppStore(store),
    lang = s.value?.lang ?? "zh-CN",
    en = lang === "en",
    t = copy[lang];
  useTitle(t.title, lang);
  const [tab, setTab] = useState("today"),
    [today, setToday] = useState(dateKey()),
    [selected, setSelected] = useState(dateKey()),
    [month, setMonth] = useState(dateKey().slice(0, 7)),
    [form, setForm] = useState(null),
    [choosing, setChoosing] = useState(false),
    [deleting, setDeleting] = useState(null);
  useEffect(() => {
    const id = setInterval(() => setToday(dateKey()), 30000);
    return () => clearInterval(id);
  }, []);
  if (!s.value) return <Loading phase={s.phase} retry={() => store.retry()} />;
  const habits = s.value.habits,
    title = (h) =>
      h.name ||
      (en
        ? templates.find((a) => a.id === h.template)?.en
        : templates.find((a) => a.id === h.template)?.zh) ||
      "",
    localDay = (d, options) =>
      new Intl.DateTimeFormat(lang, options).format(parseDay(d)),
    due = completion(habits, selected),
    rate = weekRate(habits, today),
    maxStreak = Math.max(0, ...habits.map((h) => streak(h, today))),
    weekStart = shiftDay(selected, -((parseDay(selected).getDay() + 6) % 7)),
    week = Array.from({ length: 7 }, (_, i) => shiftDay(weekStart, i)),
    days = Array.from({ length: 7 }, (_, i) =>
      en
        ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][i]
        : ["日", "一", "二", "三", "四", "五", "六"][i],
    );
  const setDate = (d) => {
    setSelected(d);
    setMonth(d.slice(0, 7));
  };
  const add = (template) => {
    setChoosing(false);
    setForm({
      name: "",
      template: template?.id ?? null,
      icon: template?.icon ?? "Sun",
      color: template?.color ?? colors[0],
      time: template?.time ?? "",
      days: [0, 1, 2, 3, 4, 5, 6],
      start: today,
      checks: {},
    });
  };
  const check = (h) =>
    store.update((v) => ({
      ...v,
      habits: v.habits.map((a) => (a.id === h.id ? toggle(a, selected) : a)),
    }));
  const save = (f) => {
    store.update((v) => ({
      ...v,
      habits: f.id
        ? v.habits.map((h) => (h.id === f.id ? f : h))
        : [...v.habits, { ...f, id: newId() }],
    }));
    setForm(null);
  };
  function renderHabitList() {
    if (selected > today)
      return <Empty icon={Sun} title={t.future} detail={t.futureText} />;
    if (!due.total)
      return (
        <Empty
          icon={Leaf}
          title={habits.length ? t.notScheduled : t.noHabits}
          detail={habits.length ? t.notScheduledText : t.noHabitsText}
          action={t.add}
          onAction={() => setChoosing(true)}
        />
      );
    return (
      <div className="habits-list">
        {[...due.due]
          .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"))
          .map((h) => {
            const done = !!h.checks[selected];
            return (
              <article
                className={"habit-row " + (done ? "checked" : "")}
                key={h.id}
              >
                <button
                  className="habit-main"
                  onClick={() => setForm(h)}
                  aria-label={`${t.edit}: ${title(h)}`}
                >
                  <HabitArtwork icon={h.icon} />
                  <span className="habit-row-text">
                    <small>
                      {h.time
                        ? new Intl.DateTimeFormat(lang, {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: en,
                          }).format(
                            new Date(
                              2026,
                              0,
                              1,
                              ...h.time.split(":").map(Number),
                            ),
                          )
                        : t.anyTime}
                    </small>
                    <strong>{title(h)}</strong>
                    <span className="habit-streak">
                      <Flame size={12} />
                      {streak(h, today)} {t.days}
                    </span>
                  </span>
                </button>
                <button
                  className="check-button"
                  aria-label={`${done ? t.undo : t.mark}: ${title(h)}`}
                  aria-pressed={done}
                  onClick={() => check(h)}
                >
                  {done ? <Check size={22} /> : <span />}
                </button>
              </article>
            );
          })}
      </div>
    );
  }
  const nav = [
    ["today", Sun],
    ["calendar", CalendarDays],
    ["habits", SlidersHorizontal],
  ];
  return (
    <div className="habit-shell">
      <header className="topbar">
        <div className="habit-brand">
          <span>
            <Sun size={22} />
          </span>
          <strong>{t.title}</strong>
        </div>
        <nav className="nav" aria-label={en ? "Main navigation" : "主导航"}>
          {nav.map(([id, Icon]) => (
            <button
              key={id}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => {
                setTab(id);
                if (id === "today") setDate(today);
              }}
            >
              <Icon size={18} />
              <span>{t[id]}</span>
            </button>
          ))}
        </nav>
        <div className="heading-actions">
          <SaveState phase={s.phase} lang={lang} retry={() => store.retry()} />
          <Language
            lang={lang}
            onChange={(lang) => store.update((v) => ({ ...v, lang }))}
          />
        </div>
      </header>
      <main className="habit-content">
        <section
          className={
            "routine-header " + (tab === "today" ? "today-header" : "")
          }
        >
          <div className="page-heading">
            <div>
              <p className="eyebrow">
                {localDay(today, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <h1>
                {tab === "today"
                  ? t.today
                  : tab === "calendar"
                    ? t.history
                    : t.habits}
              </h1>
              <p className="page-subtitle">
                {tab === "today"
                  ? t.subhead
                  : tab === "calendar"
                    ? t.historySub
                    : t.manageSub}
              </p>
            </div>
            <button
              className="primary desktop-add"
              aria-label={t.add}
              onClick={() => setChoosing(true)}
            >
              <Plus size={18} />
              {t.add}
            </button>
          </div>
          {tab === "today" && (
            <div className="week-strip">
              <button
                className="week-arrow"
                aria-label={en ? "Previous week" : "上一周"}
                onClick={() => setDate(shiftDay(selected, -7))}
              >
                <ChevronLeft size={16} />
              </button>
              {week.map((d) => (
                <button
                  key={d}
                  disabled={d > today}
                  className={"week-day " + (selected === d ? "selected" : "")}
                  aria-pressed={selected === d}
                  onClick={() => setDate(d)}
                >
                  <span>{localDay(d, { weekday: "short" })}</span>
                  <strong>{parseDay(d).getDate()}</strong>
                  <i
                    className={completion(habits, d).done ? "has-check" : ""}
                  />
                </button>
              ))}
              <button
                className="week-arrow"
                aria-label={en ? "Next week" : "下一周"}
                disabled={shiftDay(weekStart, 7) > today}
                onClick={() =>
                  setDate(
                    shiftDay(selected, 7) > today
                      ? today
                      : shiftDay(selected, 7),
                  )
                }
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </section>
        <div className="fade-in" key={tab}>
          {tab === "today" && (
            <>
              <div className="today-layout">
                <section className="daily-section">
                  <div className="daily-progress">
                    <h2>{t.todayList}</h2>
                    <span>
                      {due.done}
                      <span> / {due.total}</span> {t.completed}
                    </span>
                  </div>
                  {selected !== today && (
                    <div className="selected-label">
                      <span>
                        {localDay(selected, { month: "short", day: "numeric" })}
                      </span>
                      <button
                        className="text-button"
                        onClick={() => setDate(today)}
                      >
                        {t.backToday}
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  )}
                  {renderHabitList()}
                </section>
                <aside className="habit-insights">
                  <div className="stat-pair">
                    <div>
                      <Target size={20} />
                      <strong>
                        {rate.rate}
                        <small>%</small>
                      </strong>
                      <p>{t.weekRate}</p>
                    </div>
                    <div>
                      <Flame size={20} />
                      <strong>
                        {maxStreak}
                        <small>{t.days}</small>
                      </strong>
                      <p>{t.bestStreak}</p>
                    </div>
                  </div>
                  <section className="week-panel">
                    <div className="section-heading">
                      <h3>{t.week}</h3>
                      <CalendarDays size={17} />
                    </div>
                    <div className="weekly-bars">
                      {Array.from({ length: 7 }, (_, i) => {
                        const day = shiftDay(today, i - 6),
                          c = completion(habits, day);
                        return (
                          <div key={day} title={`${day}: ${c.done}/${c.total}`}>
                            <div>
                              <span
                                style={{
                                  height:
                                    (c.total ? (c.done / c.total) * 100 : 0) +
                                    "%",
                                }}
                              />
                            </div>
                            <span>{localDay(day, { weekday: "narrow" })}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="weekly-total">
                      <strong>
                        {rate.done}
                        <small> / {rate.total}</small>
                      </strong>
                      <span>{t.completed}</span>
                    </div>
                  </section>
                  <div className="quiet-note">
                    <Leaf size={23} strokeWidth={1.3} />
                    <p>{t.journal}</p>
                  </div>
                </aside>
              </div>
            </>
          )}
          {tab === "calendar" && (
            <div className="calendar-layout">
              <section className="panel habit-calendar">
                <div className="section-heading">
                  <h2>
                    {localDay(month + "-01", {
                      year: "numeric",
                      month: "long",
                    })}
                  </h2>
                  <div className="calendar-actions">
                    <button
                      className="icon-button"
                      aria-label={t.previous}
                      onClick={() => {
                        const d = parseDay(month + "-01");
                        d.setMonth(d.getMonth() - 1);
                        setMonth(dateKey(d).slice(0, 7));
                      }}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={t.next}
                      onClick={() => {
                        const d = parseDay(month + "-01");
                        d.setMonth(d.getMonth() + 1);
                        setMonth(dateKey(d).slice(0, 7));
                      }}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
                <div className="calendar-grid">
                  {[1, 2, 3, 4, 5, 6, 0].map((i) => (
                    <span className="calendar-weekday" key={i}>
                      {days[i]}
                    </span>
                  ))}
                  {Array.from(
                    { length: (parseDay(month + "-01").getDay() + 6) % 7 },
                    (_, i) => (
                      <span key={"pad" + i} />
                    ),
                  )}
                  {Array.from(
                    {
                      length: new Date(
                        +month.slice(0, 4),
                        +month.slice(5),
                        0,
                      ).getDate(),
                    },
                    (_, i) => {
                      const d = month + "-" + String(i + 1).padStart(2, "0"),
                        c = completion(habits, d);
                      return (
                        <button
                          key={d}
                          className={
                            "calendar-day " +
                            (d === selected ? "selected" : "") +
                            " " +
                            (d === today ? "is-today" : "")
                          }
                          aria-label={`${localDay(d, { month: "long", day: "numeric" })}: ${c.done}/${c.total}`}
                          aria-pressed={d === selected}
                          onClick={() => setSelected(d)}
                        >
                          <strong>{i + 1}</strong>
                          <span
                            className={
                              c.total && c.done === c.total ? "full" : ""
                            }
                          >
                            {d <= today && c.total
                              ? c.done + "/" + c.total
                              : "·"}
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
                <p className="calendar-hint">
                  <span />
                  {t.calendarLegend}
                </p>
              </section>
              <section>
                <div className="section-heading">
                  <h2>
                    {localDay(selected, {
                      month: "short",
                      day: "numeric",
                      weekday: "short",
                    })}
                  </h2>
                  <button
                    className="text-button"
                    onClick={() => setDate(today)}
                  >
                    {t.backToday}
                  </button>
                </div>
                {renderHabitList()}
              </section>
            </div>
          )}
          {tab === "habits" && (
            <>
              {habits.length ? (
                <div className="manage-grid">
                  {habits.map((h) => {
                    return (
                      <article className="manage-card" key={h.id}>
                        <div className="manage-card-top">
                          <HabitArtwork icon={h.icon} />
                          <button
                            className="icon-button"
                            aria-label={`${t.edit}: ${title(h)}`}
                            onClick={() => setForm(h)}
                          >
                            <Pencil size={17} />
                          </button>
                        </div>
                        <h2>{title(h)}</h2>
                        <p>
                          {h.days.length === 7
                            ? t.everyday
                            : h.days.map((d) => days[d]).join(en ? ", " : "、")}
                          {h.time ? " · " + h.time : ""}
                        </p>
                        <div className="manage-card-foot">
                          <span>
                            <Flame size={15} />
                            {streak(h, today)} {t.days}
                          </span>
                          <span>
                            {
                              Object.keys(h.checks).filter(
                                (d) =>
                                  d.startsWith(today.slice(0, 7)) &&
                                  isDue(h, d),
                              ).length
                            }{" "}
                            {t.checkIns}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                  <button
                    className="new-habit-card"
                    onClick={() => setChoosing(true)}
                  >
                    <Plus size={28} />
                    <span>{t.add}</span>
                  </button>
                </div>
              ) : (
                <section className="panel">
                  <Empty
                    icon={Sun}
                    title={t.emptyTitle}
                    detail={t.emptyText}
                    action={t.add}
                    onAction={() => setChoosing(true)}
                  />
                </section>
              )}
            </>
          )}
        </div>
        <footer className="habit-footer">
          <span>{t.journal}</span>
          <SaveState phase={s.phase} lang={lang} retry={() => store.retry()} />
        </footer>
        <button
          className="mobile-fab"
          aria-label={t.add}
          onClick={() => setChoosing(true)}
        >
          <Plus size={25} />
        </button>
      </main>
      {choosing && (
        <Modal
          className="habit-picker"
          title={t.choose}
          onClose={() => setChoosing(false)}
        >
          <div className="template-grid">
            {templates.map((a) => {
              return (
                <button key={a.id} onClick={() => add(a)}>
                  <HabitArtwork icon={a.icon} className="template-art" />
                  <strong>{en ? a.en : a.zh}</strong>
                  <p>{en ? a.description.en : a.description.zh}</p>
                </button>
              );
            })}
          </div>
          <button className="primary template-custom" onClick={() => add(null)}>
            <Plus size={17} />
            {t.custom}
          </button>
        </Modal>
      )}
      {form && (
        <HabitForm
          key={form.id || "new"}
          initial={form}
          title={title(form)}
          t={t}
          days={days}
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
              habits: v.habits.filter((h) => h.id !== deleting),
            }));
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}
function HabitForm({ initial, title, t, days, en, onSave, onClose, onDelete }) {
  const [f, setF] = useState({ ...initial, name: title }),
    [error, setError] = useState("");
  const patch = (key, value) => setF((v) => ({ ...v, [key]: value }));
  const type =
    f.days.length === 7
      ? "everyday"
      : JSON.stringify([...f.days].sort()) === "[1,2,3,4,5]"
        ? "weekdays"
        : JSON.stringify([...f.days].sort()) === "[0,6]"
          ? "weekends"
          : "customDays";
  return (
    <Modal title={initial.id ? t.edit : t.add} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.name.trim()) {
            setError(t.noName);
            return;
          }
          if (!f.days.length) {
            setError(t.noDays);
            return;
          }
          onSave({
            ...f,
            name: initial.template && f.name === title ? "" : f.name.trim(),
          });
        }}
      >
        <div className="form-grid">
          <Field label={t.name} className="span-2">
            <input
              autoFocus
              required
              maxLength={70}
              value={f.name}
              placeholder={t.namePlaceholder}
              onChange={(e) => patch("name", e.target.value)}
            />
          </Field>
          <Field label={t.time}>
            <input
              type="time"
              value={f.time}
              onChange={(e) => patch("time", e.target.value)}
            />
          </Field>
          <Field label={t.start}>
            <input
              type="date"
              min="1900-01-01"
              max="9999-12-31"
              required
              value={f.start}
              onChange={(e) => patch("start", e.target.value)}
            />
          </Field>
        </div>
        <p className="form-note">{t.reminderNote}</p>
        <fieldset className="habit-fieldset">
          <legend>{t.frequency}</legend>
          <div className="frequency-presets">
            {["everyday", "weekdays", "weekends"].map((k) => (
              <button
                type="button"
                aria-pressed={type === k}
                key={k}
                onClick={() =>
                  patch(
                    "days",
                    k === "everyday"
                      ? [0, 1, 2, 3, 4, 5, 6]
                      : k === "weekdays"
                        ? [1, 2, 3, 4, 5]
                        : [0, 6],
                  )
                }
              >
                {t[k]}
              </button>
            ))}
          </div>
          <div className="day-choices">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <button
                type="button"
                key={d}
                aria-pressed={f.days.includes(d)}
                onClick={() =>
                  patch(
                    "days",
                    f.days.includes(d)
                      ? f.days.filter((a) => a !== d)
                      : [...f.days, d],
                  )
                }
              >
                {days[d]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="habit-fieldset">
          <legend>{t.icon}</legend>
          <div className="icon-choices">
            {templates.map((a) => {
              return (
                <button
                  type="button"
                  key={a.id}
                  aria-label={en ? a.en : a.zh}
                  aria-pressed={f.icon === a.icon}
                  onClick={() => patch("icon", a.icon)}
                >
                  <HabitArtwork icon={a.icon} />
                </button>
              );
            })}
          </div>
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          {initial.id && (
            <button
              className="text-button delete-action"
              type="button"
              onClick={onDelete}
            >
              <Trash2 size={16} />
              {t.delete}
            </button>
          )}
          <button className="secondary" type="button" onClick={onClose}>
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
createRoot(document.getElementById("root")).render(<App />);
