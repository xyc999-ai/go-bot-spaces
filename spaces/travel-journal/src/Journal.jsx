import React from "react";
import {
  BookOpen,
  MapPin,
  ChevronRight,
  Search,
  Pencil,
  Trash2,
} from "lucide-react";
import { Photo } from "./media.jsx";
import { Empty, Modal, SaveState } from "./ui.jsx";
import { journalEntries } from "./domain.mjs";
import "./journal.css";

export function JournalCollection({
  trips,
  t,
  fmt,
  query,
  tripId,
  onQuery,
  onTrip,
  onRead,
  onWrite,
  onNewTrip,
}) {
  const all = journalEntries(trips);
  const entries = journalEntries(trips, query, tripId);
  return (
    <section className="journal-library" aria-label={t.journal}>
      {all.length > 0 && (
        <div className="journal-filters">
          <div className="search-field">
            <Search size={18} />
            <input
              type="search"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              aria-label={t.searchJournal}
              placeholder={t.searchJournal}
            />
          </div>
          <label className="journal-trip-filter">
            <span className="sr-only">{t.filterJournalTrip}</span>
            <select
              aria-label={t.filterJournalTrip}
              value={tripId}
              onChange={(e) => onTrip(e.target.value)}
            >
              <option value="">{t.allJournalTrips}</option>
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.title}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {entries.length ? (
        <div className="memory-collection">
          {entries.map(({ trip, entry }) => (
            <button
              className="memory-preview"
              key={`${trip.id}:${entry.id}`}
              aria-label={`${t.readEntry}: ${entry.title || t.untitled}`}
              onClick={() => onRead(trip, entry)}
            >
              {entry.photos.length > 0 && (
                <Photo
                  photo={entry.photos[0]}
                  allowRetry={false}
                  className="memory-preview-photo"
                  t={t}
                />
              )}
              <div className="memory-preview-copy">
                <span className="collection-date">
                  {fmt(entry.date, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <h2
                  data-cjk={
                    /[\u3400-\u9fff]/.test(entry.title) ? "true" : undefined
                  }
                >
                  {entry.title || t.untitled}
                </h2>
                <p>{entry.text}</p>
                <span className="memory-trip">
                  <MapPin size={14} strokeWidth={1.5} />
                  <span>{trip.title}</span>
                  <BookOpen size={16} strokeWidth={1.5} />
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : all.length ? (
        <Empty
          icon={Search}
          title={t.noMemoriesFound}
          detail={t.noMemoriesFoundText}
          action={t.clearJournalFilters}
          onAction={() => {
            onQuery("");
            onTrip("");
          }}
        />
      ) : (
        <Empty
          icon={BookOpen}
          title={t.noEntries}
          detail={trips.length ? t.collectionJournalEmpty : t.journalNeedsTrip}
          action={trips.length ? t.write : t.newTrip}
          onAction={trips.length ? onWrite : onNewTrip}
        />
      )}
    </section>
  );
}

export function EntryReader({
  trip,
  entry,
  t,
  fmt,
  onClose,
  onEdit,
  onDelete,
  onViewTrip,
  phase,
  lang,
  onRetry,
}) {
  return (
    <Modal title={entry.title || t.untitled} wide onClose={onClose}>
      <article className="memory-reader">
        {(phase === "saving" || phase === "save-error") && (
          <SaveState phase={phase} lang={lang} retry={onRetry} />
        )}
        <div className="memory-reader-meta">
          <time dateTime={entry.date}>
            {fmt(entry.date, {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "short",
            })}
          </time>
          <span>
            <MapPin size={14} />
            {trip.title}
          </span>
        </div>
        <div className="memory-reader-actions">
          <button
            className="secondary"
            onClick={onEdit}
            aria-label={t.editEntry}
          >
            <Pencil size={16} />
            {t.edit}
          </button>
          <button
            className="text-button"
            onClick={onDelete}
            aria-label={t.deleteEntry}
          >
            <Trash2 size={16} />
            {t.delete}
          </button>
        </div>
        <p className="memory-reader-text">{entry.text}</p>
        {entry.photos.length > 0 && (
          <div className="memory-reader-photos" aria-label={t.photos}>
            {entry.photos.map((photo, index) => (
              <Photo
                key={index}
                photo={photo}
                className="memory-reader-photo"
                alt={`${entry.title || t.photo} ${index + 1}`}
                t={t}
              />
            ))}
          </div>
        )}
        <button className="memory-reader-trip text-button" onClick={onViewTrip}>
          {t.viewJournalTrip}
          <ChevronRight size={17} />
        </button>
      </article>
    </Modal>
  );
}
