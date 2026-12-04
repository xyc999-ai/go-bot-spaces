import { dayDistance, shiftDay } from "./storage.mjs";
export function tripDays(start, end) {
  const n = dayDistance(end, start);
  if (!Number.isInteger(n) || n < 0 || n > 365) return [];
  return Array.from({ length: n + 1 }, (_, i) => shiftDay(start, i));
}
export function moveActivity(activities, id, delta) {
  const current = activities.find((a) => a.id === id);
  if (!current) return activities;
  const day = activities.filter((a) => a.date === current.date),
    index = day.findIndex((a) => a.id === id),
    other = day[index + delta];
  if (!other) return activities;
  const result = [...activities],
    a = result.findIndex((a) => a.id === id),
    b = result.findIndex((a) => a.id === other.id);
  [result[a], result[b]] = [result[b], result[a]];
  return result;
}
export function resizeTrip(trip, patch) {
  const lostActivities = trip.activities.filter(
      (a) => a.date < patch.start || a.date > patch.end,
    ).length,
    lostEntries = trip.entries.filter(
      (e) => e.date < patch.start || e.date > patch.end,
    ).length;
  return {
    trip: {
      ...trip,
      ...patch,
      activities: trip.activities.filter(
        (a) => a.date >= patch.start && a.date <= patch.end,
      ),
      entries: trip.entries.filter(
        (e) => e.date >= patch.start && e.date <= patch.end,
      ),
    },
    lost: lostActivities + lostEntries,
  };
}
export function validate(value) {
  return (
    value?.schema === 1 &&
    ["en", "zh-CN"].includes(value.lang) &&
    Array.isArray(value.trips) &&
    value.trips.every(
      (t) =>
        typeof t.id === "string" &&
        typeof t.title === "string" &&
        typeof t.destination === "string" &&
        tripDays(t.start, t.end).length > 0 &&
        Array.isArray(t.activities) &&
        Array.isArray(t.entries) &&
        Array.isArray(t.packing),
    )
  );
}

// One journal, viewed across trips or scoped to a single trip; records stay with their owner.
export function journalEntries(trips, query = "", tripId = "") {
  const needle = query.trim().toLocaleLowerCase();
  return trips
    .filter((trip) => !tripId || trip.id === tripId)
    .flatMap((trip) => trip.entries.map((entry) => ({ trip, entry })))
    .filter(
      ({ trip, entry }) =>
        !needle ||
        [entry.title, entry.text, trip.title, trip.destination]
          .join(" ")
          .toLocaleLowerCase()
          .includes(needle),
    )
    .sort(
      (a, b) =>
        b.entry.date.localeCompare(a.entry.date) ||
        (b.entry.created || 0) - (a.entry.created || 0),
    );
}
