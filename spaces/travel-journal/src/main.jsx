import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Compass,
  Plus,
  MapPin,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Search,
  BookOpen,
  Backpack,
  Route,
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Check,
  Clock,
  ImagePlus,
  X,
  Plane,
  Mountain,
  Shapes,
  Navigation,
} from "lucide-react";
import { createStore, dateKey, parseDay, newId, shiftDay } from "./storage.mjs";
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
import { tripDays, moveActivity, resizeTrip, validate } from "./domain.mjs";
import { copy } from "./i18n.mjs";
import { Photo, PhotoPicker, covers } from "./media.jsx";
import { TripCarousel } from "./TripCarousel.jsx";
import { JournalCollection, EntryReader } from "./Journal.jsx";
import glassLandscape from "./assets/forest-dusk.jpg";
import "./base.css";
import "./style.css";
import "./appearance.css";
const store = createStore({
  id: "travel-journal",
  defaults: () => ({ schema: 1, lang: "zh-CN", trips: [] }),
  validate,
});
function App() {
  const s = useAppStore(store),
    lang = s.value?.lang ?? "zh-CN",
    en = lang === "en",
    t = copy[lang];
  useTitle(t.title, lang);
  const [active, setActive] = useState(null),
    [tab, setTab] = useState("itinerary"),
    [rootView, setRootView] = useState("trips"),
    [journalQuery, setJournalQuery] = useState(""),
    [journalTrip, setJournalTrip] = useState(""),
    [reading, setReading] = useState(null),
    [selected, setSelected] = useState(""),
    [filter, setFilter] = useState("all"),
    [search, setSearch] = useState(""),
    [tripForm, setTripForm] = useState(null),
    [activityForm, setActivityForm] = useState(null),
    [entryForm, setEntryForm] = useState(null),
    [confirm, setConfirm] = useState(null),
    [item, setItem] = useState("");
  if (!s.value) return <Loading phase={s.phase} retry={() => store.retry()} />;
  const trips = s.value.trips,
    trip = trips.find((tr) => tr.id === active),
    readingTrip = trips.find((tr) => tr.id === reading?.tripId),
    readingEntry = readingTrip?.entries.find(
      (entry) => entry.id === reading?.entryId,
    ),
    journalTripId = trips.some((tr) => tr.id === journalTrip)
      ? journalTrip
      : "",
    today = dateKey(),
    fmt = (d, o = { month: "short", day: "numeric" }) =>
      new Intl.DateTimeFormat(lang, o).format(parseDay(d)),
    status = (tr) =>
      tr.end < today ? "past" : tr.start > today ? "upcoming" : "ongoing",
    filtered = trips
      .filter(
        (tr) =>
          (filter === "all" || status(tr) === filter) &&
          `${tr.title} ${tr.destination}`
            .toLocaleLowerCase()
            .includes(search.toLocaleLowerCase()),
      )
      .sort((a, b) => {
        const priority = { ongoing: 0, upcoming: 1, past: 2 };
        return (
          priority[status(a)] - priority[status(b)] ||
          (status(a) === "past"
            ? b.start.localeCompare(a.start)
            : a.start.localeCompare(b.start))
        );
      });
  const open = (tr) => {
    setActive(tr.id);
    setItem("");
    setTab("itinerary");
    setSelected(tr.start <= today && tr.end >= today ? today : tr.start);
    window.scrollTo(0, 0);
  };
  const updateTrip = (fn, ownerId = active) =>
    store.update((v) => ({
      ...v,
      trips: v.trips.map((a) => (a.id === ownerId ? fn(a) : a)),
    }));
  const saveTrip = (data) => {
    const save = () => {
      if (tripForm.id)
        store.update((v) => ({
          ...v,
          trips: v.trips.map((tr) =>
            tr.id === tripForm.id ? resizeTrip(tr, data).trip : tr,
          ),
        }));
      else {
        const tr = {
          ...data,
          id: newId(),
          activities: [],
          entries: [],
          packing: [],
        };
        store.update((v) => ({ ...v, trips: [...v.trips, tr] }));
        open(tr);
      }
      if (tripForm.id && (selected < data.start || selected > data.end))
        setSelected(data.start);
      setTripForm(null);
      setConfirm(null);
    };
    if (tripForm.id) {
      const existing = trips.find((tr) => tr.id === tripForm.id),
        { lost } = resizeTrip(existing, data);
      if (lost) {
        setConfirm({
          title: t.resizeWarning + " " + lost,
          description: t.resizeText,
          customLabel: t.confirmResize,
          action: save,
        });
        return;
      }
    }
    save();
  };
  const remove = (type, id, ownerId = active) =>
    setConfirm({
      title: t["delete" + type],
      description: t["delete" + type + "Text"],
      action: () => {
        if (type === "Trip") {
          store.update((v) => ({
            ...v,
            trips: v.trips.filter((a) => a.id !== id),
          }));
          setActive(null);
        } else
          updateTrip(
            (tr) => ({
              ...tr,
              [type === "Activity" ? "activities" : "entries"]: tr[
                type === "Activity" ? "activities" : "entries"
              ].filter((a) => a.id !== id),
            }),
            ownerId,
          );
        if (
          type === "Entry" &&
          reading?.tripId === ownerId &&
          reading?.entryId === id
        )
          setReading(null);
        setConfirm(null);
      },
    });
  const addTrip = () =>
    setTripForm({
      title: "",
      destination: "",
      start: today,
      end: shiftDay(today, 3),
      cover: "mountains",
    });
  const startEntry = (owner, entry) => {
    const chosen =
      owner ||
      trips.find((tr) => tr.id === journalTripId) ||
      (trips.length === 1 ? trips[0] : null);
    const date =
      owner && selected >= owner.start && selected <= owner.end
        ? selected
        : chosen
          ? today < chosen.start
            ? chosen.start
            : today > chosen.end
              ? chosen.end
              : today
          : today;
    setEntryForm({
      tripId: chosen?.id || "",
      entry: entry || { date, title: "", text: "", photos: [] },
      chooseTrip: !entry && !owner,
      fromCollection: !trip,
    });
  };
  const day = trip
      ? selected >= trip.start && selected <= trip.end
        ? selected
        : trip.start
      : "",
    dayPlans = trip?.activities.filter((a) => a.date === day) ?? [],
    packed = trip?.packing.filter((p) => p.done).length ?? 0;
  return (
    <div
      className={"travel-shell " + (trip ? "trip-open" : "")}
      data-view={rootView}
    >
      <div className="travel-backdrop" aria-hidden="true">
        <img src={glassLandscape} alt="" />
        <span />
      </div>
      <header className="travel-topbar">
        <button
          className="travel-brand"
          onClick={() => {
            setActive(null);
            setRootView("trips");
          }}
        >
          <span>
            <Compass size={23} />
          </span>
          <strong>{t.title}</strong>
        </button>
        <span className="topbar-note">{t.privacy}</span>
        <div className="heading-actions">
          <SaveState phase={s.phase} lang={lang} retry={() => store.retry()} />
          <Language
            lang={lang}
            onChange={(lang) => store.update((v) => ({ ...v, lang }))}
          />
        </div>
      </header>
      <main className={"travel-content " + (trip ? "detail-content" : "")}>
        {!trip ? (
          <div className="fade-in">
            <header className="trips-heading">
              <div>
                <p className="eyebrow">
                  {en ? "YOUR TRAVEL NOTEBOOK" : "我的旅行笔记"}
                </p>
                <h1>{t[rootView]}</h1>
                <p>{t.subtitle}</p>
              </div>
              <button
                className="primary"
                onClick={rootView === "trips" ? addTrip : () => startEntry()}
                aria-label={rootView === "trips" ? t.newTrip : t.write}
                disabled={rootView === "journal" && !trips.length}
              >
                <Plus size={18} />
                <span>{rootView === "trips" ? t.newTrip : t.write}</span>
              </button>
            </header>
            {rootView === "trips" &&
              (!trips.length ? (
                <section className="first-journey">
                  <Photo
                    photo="mountains"
                    className="empty-travel-photo"
                    t={t}
                  />
                  <div className="first-journey-copy">
                    <span className="tag">
                      <MapPin size={14} />
                      {t.onePlace}
                    </span>
                    <h2>{t.empty}</h2>
                    <p>{t.emptyText}</p>
                    <button className="primary" onClick={addTrip}>
                      {t.newTrip}
                      <ArrowUpRight size={18} />
                    </button>
                  </div>
                  <span className="journey-index">01 / ∞</span>
                </section>
              ) : (
                <>
                  <div className="trip-filters">
                    <div className="trip-chips">
                      {["all", "upcoming", "ongoing", "past"].map((f) => {
                        const FilterIcon = {
                          all: Shapes,
                          upcoming: CalendarDays,
                          ongoing: Navigation,
                          past: BookOpen,
                        }[f];
                        return (
                          <button
                            key={f}
                            aria-pressed={filter === f}
                            onClick={() => setFilter(f)}
                          >
                            <FilterIcon size={16} strokeWidth={1.5} />
                            <span>{t[f]}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="search-field">
                      <Search size={18} />
                      <input
                        type="search"
                        value={search}
                        aria-label={t.search}
                        placeholder={t.search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                  </div>
                  {filtered.length ? (
                    <TripCarousel
                      items={filtered}
                      title={t.tripCollection}
                      labels={{
                        gallery: t.tripGallery,
                        carousel: t.carousel,
                        slide: t.slide,
                        swipe: t.swipeTrips,
                        previous: t.previousTrip,
                        next: t.nextTrip,
                      }}
                    >
                      {(tr) => {
                        const TripStatusIcon = {
                          upcoming: CalendarDays,
                          ongoing: Navigation,
                          past: BookOpen,
                        }[status(tr)];
                        return (
                          <button
                            key={tr.id}
                            className="trip-card"
                            onClick={() => open(tr)}
                          >
                            <Photo
                              photo={tr.cover}
                              allowRetry={false}
                              className="trip-card-image"
                              alt=""
                              t={t}
                            />
                            <span className="trip-location-glass">
                              <MapPin size={17} strokeWidth={1.5} />
                              <span>{tr.destination}</span>
                            </span>
                            <span className="trip-status" title={t[status(tr)]}>
                              <TripStatusIcon size={19} strokeWidth={1.5} />
                              <span className="sr-only">{t[status(tr)]}</span>
                            </span>
                            <div className="trip-card-copy">
                              <h2
                                data-cjk={
                                  /[\u3400-\u9fff]/.test(tr.title)
                                    ? "true"
                                    : undefined
                                }
                              >
                                {tr.title}
                              </h2>
                              <div className="trip-card-meta">
                                <span>
                                  <CalendarDays size={13} />
                                  {fmt(tr.start)} — {fmt(tr.end)}
                                </span>
                                <span>
                                  {tripDays(tr.start, tr.end).length} {t.days}
                                </span>
                              </div>
                              <div className="trip-card-bottom">
                                <span>{t.viewTrip}</span>
                                <ChevronRight size={19} strokeWidth={1.5} />
                              </div>
                            </div>
                          </button>
                        );
                      }}
                    </TripCarousel>
                  ) : (
                    <Empty
                      icon={Search}
                      title={t.noResults}
                      detail={t.noResultsText}
                    />
                  )}
                </>
              ))}
            {rootView === "journal" && (
              <JournalCollection
                trips={trips}
                t={t}
                fmt={fmt}
                query={journalQuery}
                tripId={journalTripId}
                onQuery={setJournalQuery}
                onTrip={setJournalTrip}
                onWrite={() => startEntry()}
                onNewTrip={addTrip}
                onRead={(owner, entry) =>
                  setReading({ tripId: owner.id, entryId: entry.id })
                }
              />
            )}
          </div>
        ) : (
          <div className="fade-in">
            <div className="trip-backbar">
              <button className="text-button" onClick={() => setActive(null)}>
                <ArrowLeft size={17} />
                {rootView === "journal" ? t.backJournal : t.back}
              </button>
              <div>
                <button
                  className="icon-button"
                  aria-label={t.editTrip}
                  onClick={() => setTripForm(trip)}
                >
                  <Pencil size={17} />
                </button>
                <button
                  className="icon-button"
                  aria-label={t.deleteTrip}
                  onClick={() => remove("Trip", trip.id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
            <section className="trip-hero">
              <Photo photo={trip.cover} className="trip-hero-image" t={t} />
              <div className="trip-hero-copy">
                <span className="tag">
                  <MapPin size={14} />
                  {trip.destination}
                </span>
                <h1
                  data-cjk={
                    /[\u3400-\u9fff]/.test(trip.title) ? "true" : undefined
                  }
                >
                  {trip.title}
                </h1>
                <div className="trip-hero-meta">
                  <span>
                    <CalendarDays size={15} />
                    {fmt(trip.start, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}{" "}
                    — {fmt(trip.end)}
                  </span>
                  <span>
                    {tripDays(trip.start, trip.end).length} {t.days}
                  </span>
                  <span>
                    {trip.entries.length} {t.notes}
                  </span>
                </div>
              </div>
            </section>
            <nav
              className="detail-nav"
              aria-label={en ? "Trip sections" : "旅程分区"}
            >
              {[
                ["itinerary", Route],
                ["journal", BookOpen],
                ["packing", Backpack],
              ].map(([id, Icon]) => (
                <button
                  key={id}
                  aria-current={tab === id ? "page" : undefined}
                  onClick={() => setTab(id)}
                >
                  <Icon size={18} />
                  {t[id]}
                </button>
              ))}
            </nav>
            {tab === "itinerary" && (
              <div className="itinerary-layout">
                <aside className="day-selector">
                  <p className="eyebrow">{t.itinerary}</p>
                  <div>
                    {tripDays(trip.start, trip.end).map((d, i) => (
                      <button
                        key={d}
                        aria-pressed={d === day}
                        onClick={() => setSelected(d)}
                      >
                        <strong>
                          {t.day}
                          {String(i + 1).padStart(2, "0")}
                          {t.daySuffix}
                        </strong>
                        <span>
                          {fmt(d, {
                            month: "short",
                            day: "numeric",
                            weekday: "short",
                          })}
                        </span>
                        <i>
                          {trip.activities.filter((a) => a.date === d).length ||
                            "—"}
                        </i>
                      </button>
                    ))}
                  </div>
                </aside>
                <section className="day-plans">
                  <div className="section-heading">
                    <div>
                      <p className="eyebrow">{fmt(day, { weekday: "long" })}</p>
                      <h2>{fmt(day, { month: "long", day: "numeric" })}</h2>
                    </div>
                    <button
                      className="primary"
                      onClick={() =>
                        setActivityForm({
                          title: "",
                          date: day,
                          time: "",
                          place: "",
                          note: "",
                        })
                      }
                    >
                      <Plus size={17} />
                      {t.addActivity}
                    </button>
                  </div>
                  {dayPlans.length ? (
                    <div className="timeline">
                      {dayPlans.map((a, i) => (
                        <article className="activity" key={a.id}>
                          <div className="activity-time">
                            <span>
                              {a.time || String(i + 1).padStart(2, "0")}
                            </span>
                            <i />
                          </div>
                          <div className="activity-card">
                            <div>
                              <button
                                className="activity-title"
                                onClick={() => setActivityForm(a)}
                              >
                                {a.title}
                              </button>
                              <button
                                className="icon-button"
                                aria-label={`${t.edit}: ${a.title}`}
                                onClick={() => setActivityForm(a)}
                              >
                                <Pencil size={15} />
                              </button>
                            </div>
                            {a.place && (
                              <p className="activity-place">
                                <MapPin size={13} />
                                {a.place}
                              </p>
                            )}
                            {a.note && (
                              <p className="activity-note">{a.note}</p>
                            )}
                            <div className="activity-bottom">
                              <span>{String(i + 1).padStart(2, "0")}</span>
                              <div>
                                <button
                                  className="icon-button"
                                  disabled={i === 0}
                                  aria-label={`${t.moveUp}: ${a.title}`}
                                  onClick={() =>
                                    updateTrip((tr) => ({
                                      ...tr,
                                      activities: moveActivity(
                                        tr.activities,
                                        a.id,
                                        -1,
                                      ),
                                    }))
                                  }
                                >
                                  <ChevronUp size={15} />
                                </button>
                                <button
                                  className="icon-button"
                                  disabled={i === dayPlans.length - 1}
                                  aria-label={`${t.moveDown}: ${a.title}`}
                                  onClick={() =>
                                    updateTrip((tr) => ({
                                      ...tr,
                                      activities: moveActivity(
                                        tr.activities,
                                        a.id,
                                        1,
                                      ),
                                    }))
                                  }
                                >
                                  <ChevronDown size={15} />
                                </button>
                                <button
                                  className="icon-button"
                                  aria-label={`${t.delete}: ${a.title}`}
                                  onClick={() => remove("Activity", a.id)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <Empty
                      icon={Route}
                      title={t.noActivities}
                      detail={t.noActivitiesText}
                      action={t.addActivity}
                      onAction={() =>
                        setActivityForm({
                          title: "",
                          date: day,
                          time: "",
                          place: "",
                          note: "",
                        })
                      }
                    />
                  )}
                </section>
              </div>
            )}
            {tab === "journal" && (
              <section className="journal-section">
                <div className="section-heading">
                  <h2>
                    {t.journal}
                    <small>{trip.entries.length}</small>
                  </h2>
                  <button className="primary" onClick={() => startEntry(trip)}>
                    <Plus size={17} />
                    {t.write}
                  </button>
                </div>
                {trip.entries.length ? (
                  <div className="journal-grid">
                    {[...trip.entries]
                      .sort(
                        (a, b) =>
                          b.date.localeCompare(a.date) || b.created - a.created,
                      )
                      .map((e) => (
                        <article className="journal-card" key={e.id}>
                          {e.photos.length > 0 && (
                            <div className="journal-photos">
                              {e.photos.map((photo, i) => (
                                <Photo
                                  key={i}
                                  photo={photo}
                                  alt={e.title || t.photo}
                                  t={t}
                                />
                              ))}
                            </div>
                          )}
                          <div className="journal-card-copy">
                            <div className="journal-card-date">
                              <span>
                                {fmt(e.date, {
                                  month: "long",
                                  day: "numeric",
                                  weekday: "short",
                                })}
                              </span>
                              <div>
                                <button
                                  className="icon-button"
                                  aria-label={`${t.edit}: ${e.title || t.untitled}`}
                                  onClick={() => startEntry(trip, e)}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  className="icon-button"
                                  aria-label={t.deleteEntry}
                                  onClick={() => remove("Entry", e.id)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                            <h3>{e.title || t.untitled}</h3>
                            <p>{e.text}</p>
                          </div>
                        </article>
                      ))}
                  </div>
                ) : (
                  <Empty
                    icon={BookOpen}
                    title={t.noEntries}
                    detail={t.noEntriesText}
                    action={t.write}
                    onAction={() => startEntry(trip)}
                  />
                )}
              </section>
            )}
            {tab === "packing" && (
              <section className="packing-section">
                <div className="packing-summary">
                  <div className="packing-illustration">
                    <Backpack size={53} strokeWidth={1.2} />
                  </div>
                  <div>
                    <p className="eyebrow">{t.packingProgress}</p>
                    <h2>
                      {packed}
                      <span> / {trip.packing.length}</span>
                    </h2>
                    <p>
                      {packed} {t.packed}
                    </p>
                  </div>
                  <div className="packing-bar">
                    <div className="progress-track">
                      <span
                        style={{
                          width:
                            (trip.packing.length
                              ? (packed / trip.packing.length) * 100
                              : 0) + "%",
                        }}
                      />
                    </div>
                    <span>
                      {trip.packing.length
                        ? Math.round((packed / trip.packing.length) * 100)
                        : 0}
                      %
                    </span>
                  </div>
                </div>
                <form
                  className="packing-add"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!item.trim()) return;
                    updateTrip((tr) => ({
                      ...tr,
                      packing: [
                        ...tr.packing,
                        { id: newId(), name: item.trim(), done: false },
                      ],
                    }));
                    setItem("");
                  }}
                >
                  <label>
                    <span className="sr-only">{t.addItem}</span>
                    <input
                      maxLength={80}
                      value={item}
                      placeholder={t.itemPlaceholder}
                      onChange={(e) => setItem(e.target.value)}
                      required
                    />
                  </label>
                  <button className="primary">
                    <Plus size={17} />
                    {t.addItem}
                  </button>
                </form>
                {trip.packing.length ? (
                  <>
                    <div className="packing-list">
                      {trip.packing.map((p) => (
                        <article key={p.id} className={p.done ? "packed" : ""}>
                          <button
                            className="packing-check"
                            aria-pressed={p.done}
                            onClick={() =>
                              updateTrip((tr) => ({
                                ...tr,
                                packing: tr.packing.map((a) =>
                                  a.id === p.id ? { ...a, done: !a.done } : a,
                                ),
                              }))
                            }
                          >
                            <span>{p.done && <Check size={17} />}</span>
                            <strong>{p.name}</strong>
                          </button>
                          <button
                            className="icon-button"
                            aria-label={`${t.deleteItem}: ${p.name}`}
                            onClick={() =>
                              updateTrip((tr) => ({
                                ...tr,
                                packing: tr.packing.filter(
                                  (a) => a.id !== p.id,
                                ),
                              }))
                            }
                          >
                            <X size={17} />
                          </button>
                        </article>
                      ))}
                    </div>
                    {packed > 0 && (
                      <button
                        className="text-button clear-packed"
                        onClick={() =>
                          setConfirm({
                            title: t.clearPackedTitle,
                            description: t.clearPackedText,
                            action: () => {
                              updateTrip((tr) => ({
                                ...tr,
                                packing: tr.packing.filter((p) => !p.done),
                              }));
                              setConfirm(null);
                            },
                          })
                        }
                      >
                        {t.clearPacked}
                        <Trash2 size={14} />
                      </button>
                    )}
                  </>
                ) : (
                  <Empty
                    icon={Backpack}
                    title={t.noPacking}
                    detail={t.noPackingText}
                  />
                )}
              </section>
            )}
          </div>
        )}
      </main>
      {!trip && (
        <nav className="travel-dock" aria-label={t.mainNavigation}>
          {[
            ["trips", Compass],
            ["journal", BookOpen],
          ].map(([id, Icon]) => (
            <button
              key={id}
              aria-label={id === "trips" ? t.navTrips : t[id]}
              title={id === "trips" ? t.navTrips : t[id]}
              aria-current={rootView === id ? "page" : undefined}
              onClick={() => {
                setRootView(id);
                window.scrollTo(0, 0);
              }}
            >
              <Icon size={24} strokeWidth={1.5} />
            </button>
          ))}
        </nav>
      )}
      {tripForm && (
        <TripForm
          initial={tripForm}
          t={t}
          onClose={() => setTripForm(null)}
          onSave={saveTrip}
        />
      )}{" "}
      {activityForm && (
        <ActivityForm
          initial={activityForm}
          trip={trip}
          t={t}
          onClose={() => setActivityForm(null)}
          onSave={(f) => {
            updateTrip((tr) => ({
              ...tr,
              activities: f.id
                ? tr.activities.map((a) => (a.id === f.id ? f : a))
                : [...tr.activities, { ...f, id: newId() }],
            }));
            setSelected(f.date);
            setActivityForm(null);
          }}
        />
      )}
      {readingEntry && !entryForm && !confirm && (
        <EntryReader
          trip={readingTrip}
          entry={readingEntry}
          phase={s.phase}
          lang={lang}
          onRetry={() => store.retry()}
          t={t}
          fmt={fmt}
          onClose={() => setReading(null)}
          onEdit={() => startEntry(readingTrip, readingEntry)}
          onDelete={() => remove("Entry", readingEntry.id, readingTrip.id)}
          onViewTrip={() => {
            setReading(null);
            open(readingTrip);
          }}
        />
      )}
      {entryForm && (
        <EntryForm
          initial={entryForm}
          trips={trips}
          t={t}
          onClose={() => setEntryForm(null)}
          onSave={({ tripId, entry }) => {
            const id = entry.id || newId();
            updateTrip(
              (tr) => ({
                ...tr,
                entries: entry.id
                  ? tr.entries.map((existing) =>
                      existing.id === id ? entry : existing,
                    )
                  : [...tr.entries, { ...entry, id, created: Date.now() }],
              }),
              tripId,
            );
            if (entryForm.fromCollection || reading)
              setReading({ tripId, entryId: id });
            if (entryForm.fromCollection && !entry.id) {
              setJournalQuery("");
              if (journalTripId && journalTripId !== tripId)
                setJournalTrip(tripId);
            }
            setEntryForm(null);
          }}
        />
      )}
      {confirm &&
        (confirm.customLabel ? (
          <Modal title={confirm.title} onClose={() => setConfirm(null)}>
            <p className="muted">{confirm.description}</p>
            <div className="form-actions">
              <button className="secondary" onClick={() => setConfirm(null)}>
                {t.cancel}
              </button>
              <button className="danger" onClick={confirm.action}>
                {confirm.customLabel}
              </button>
            </div>
          </Modal>
        ) : (
          <Confirm
            lang={lang}
            title={confirm.title}
            description={confirm.description}
            onClose={() => setConfirm(null)}
            onConfirm={confirm.action}
          />
        ))}
    </div>
  );
}
function TripForm({ initial, t, onClose, onSave }) {
  const [f, setF] = useState(initial),
    [error, setError] = useState(""),
    [uploading, setUploading] = useState(false);
  const patch = (k, v) => setF((a) => ({ ...a, [k]: v }));
  return (
    <Modal title={initial.id ? t.editTrip : t.newTrip} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (uploading) return;
          if (!f.title.trim() || !f.destination.trim()) {
            setError(t.required);
            return;
          }
          if (!tripDays(f.start, f.end).length) {
            setError(t.dateError);
            return;
          }
          onSave({
            title: f.title.trim(),
            destination: f.destination.trim(),
            start: f.start,
            end: f.end,
            cover: f.cover,
          });
        }}
      >
        <div className="form-grid">
          <Field label={t.tripName} className="span-2">
            <input
              autoFocus
              required
              maxLength={80}
              value={f.title}
              placeholder={t.tripPlaceholder}
              onChange={(e) => patch("title", e.target.value)}
            />
          </Field>
          <Field label={t.destination} className="span-2">
            <input
              required
              maxLength={80}
              value={f.destination}
              placeholder={t.destinationPlaceholder}
              onChange={(e) => patch("destination", e.target.value)}
            />
          </Field>
          <Field label={t.start}>
            <input
              type="date"
              required
              min="1900-01-01"
              max="9999-12-31"
              value={f.start}
              onChange={(e) => patch("start", e.target.value)}
            />
          </Field>
          <Field label={t.end}>
            <input
              type="date"
              required
              min="1900-01-01"
              max="9999-12-31"
              value={f.end}
              onChange={(e) => patch("end", e.target.value)}
            />
          </Field>
        </div>
        <fieldset className="cover-fieldset">
          <legend>{t.cover}</legend>
          <div className="cover-choices">
            {Object.keys(covers).map((id) => (
              <button
                type="button"
                key={id}
                aria-label={t[id]}
                aria-pressed={f.cover === id}
                onClick={() => patch("cover", id)}
              >
                <Photo photo={id} t={t} />
                <span>{t[id]}</span>
                {f.cover === id && (
                  <i>
                    <Check size={14} />
                  </i>
                )}
              </button>
            ))}
          </div>
          {typeof f.cover === "object" && (
            <Photo
              photo={f.cover}
              className="own-cover-preview"
              alt={t.cover}
              t={t}
            />
          )}
          <PhotoPicker
            t={t}
            onBusyChange={setUploading}
            label={t.ownCover}
            onPick={(photo) => patch("cover", photo)}
          />
          <p className="form-note">{t.coverNote}</p>
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="secondary" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="primary" type="submit" disabled={uploading}>
            {initial.id ? t.save : t.addTrip}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function ActivityForm({ initial, trip, t, onClose, onSave }) {
  const [f, setF] = useState(initial),
    [error, setError] = useState("");
  const patch = (k, v) => setF((a) => ({ ...a, [k]: v }));
  return (
    <Modal title={initial.id ? t.edit : t.addActivity} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim()) {
            setError(t.required);
            return;
          }
          onSave({
            ...f,
            title: f.title.trim(),
            place: f.place.trim(),
            note: f.note.trim(),
          });
        }}
      >
        <div className="form-grid">
          <Field label={t.activityTitle} className="span-2">
            <input
              autoFocus
              required
              maxLength={120}
              value={f.title}
              placeholder={t.activityPlaceholder}
              onChange={(e) => patch("title", e.target.value)}
            />
          </Field>
          <Field label={t.scheduleDate}>
            <input
              type="date"
              required
              min={trip.start}
              max={trip.end}
              value={f.date}
              onChange={(e) => patch("date", e.target.value)}
            />
          </Field>
          <Field label={t.time}>
            <input
              type="time"
              value={f.time}
              onChange={(e) => patch("time", e.target.value)}
            />
          </Field>
          <Field label={t.place} className="span-2">
            <input
              maxLength={180}
              value={f.place}
              placeholder={t.placePlaceholder}
              onChange={(e) => patch("place", e.target.value)}
            />
          </Field>
          <Field label={t.note} className="span-2">
            <textarea
              maxLength={4000}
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
function EntryForm({ initial, trips, t, onClose, onSave }) {
  const [ownerId, setOwnerId] = useState(initial.tripId),
    [f, setF] = useState(initial.entry),
    [error, setError] = useState(""),
    [uploading, setUploading] = useState(false);
  const trip = trips.find((tr) => tr.id === ownerId);
  const patch = (k, v) => setF((a) => ({ ...a, [k]: v }));
  return (
    <Modal
      title={initial.entry.id ? t.editEntry : t.write}
      wide
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (uploading) return;
          if (!trip) {
            setError(t.chooseJournalTrip);
            return;
          }
          if (f.date < trip.start || f.date > trip.end) {
            setError(t.entryDateError);
            return;
          }
          if (!f.text.trim()) {
            setError(t.required);
            return;
          }
          onSave({
            tripId: ownerId,
            entry: { ...f, title: f.title.trim(), text: f.text.trim() },
          });
        }}
      >
        <div className="form-grid">
          <Field label={t.belongsToTrip} className="span-2">
            {initial.chooseTrip ? (
              <select
                aria-label={t.belongsToTrip}
                required
                value={ownerId}
                onChange={(e) => {
                  const id = e.target.value;
                  setOwnerId(id);
                  const owner = trips.find((tr) => tr.id === id);
                  if (owner)
                    setF((v) => ({
                      ...v,
                      date:
                        v.date < owner.start
                          ? owner.start
                          : v.date > owner.end
                            ? owner.end
                            : v.date,
                    }));
                }}
              >
                <option value="">{t.chooseJournalTrip}</option>
                {trips.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.title}
                  </option>
                ))}
              </select>
            ) : (
              <input readOnly value={trip?.title || ""} />
            )}
          </Field>
          <Field label={t.entryDate} className="span-2">
            <input
              type="date"
              required
              min={trip?.start}
              max={trip?.end}
              disabled={!trip}
              value={f.date}
              onChange={(e) => patch("date", e.target.value)}
            />
          </Field>
          <Field label={t.entryTitle} className="span-2">
            <input
              maxLength={120}
              value={f.title}
              placeholder={t.entryTitlePlaceholder}
              onChange={(e) => patch("title", e.target.value)}
            />
          </Field>
          <Field label={t.entryText} className="span-2">
            <textarea
              autoFocus
              required
              maxLength={20000}
              className="entry-textarea"
              value={f.text}
              placeholder={t.entryPlaceholder}
              onChange={(e) => patch("text", e.target.value)}
            />
          </Field>
        </div>
        <div className="entry-photos">
          {f.photos.map((photo, i) => (
            <div key={i}>
              <Photo photo={photo} alt={t.photo} t={t} />
              <button
                type="button"
                className="icon-button"
                aria-label={t.removePhoto + " " + (i + 1)}
                onClick={() =>
                  patch(
                    "photos",
                    f.photos.filter((_, j) => i !== j),
                  )
                }
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
        <PhotoPicker
          t={t}
          onBusyChange={setUploading}
          onPick={(photo) =>
            setF((a) => ({ ...a, photos: [...a.photos, photo] }))
          }
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="secondary" type="button" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="primary" type="submit" disabled={uploading}>
            {t.save}
          </button>
        </div>
      </form>
    </Modal>
  );
}
createRoot(document.getElementById("root")).render(<App />);
