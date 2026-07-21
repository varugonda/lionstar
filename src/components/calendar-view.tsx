"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  addMonths,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
} from "date-fns";
import { createBooking, deleteBooking } from "@/lib/actions/bookings";
import { getMonthGrid, monthTitle, toDateString } from "@/lib/dates";
import {
  DUCK_DODGE_SCHEDULE_2026,
  getThemeForDate,
  isDuckDodgeDay,
} from "@/lib/duck-dodge-schedule";
import type { BoatBooking, DuckDodgeEvent } from "@/lib/types";

type Props = {
  bookings: BoatBooking[];
  duckEvents?: DuckDodgeEvent[];
  isOwner: boolean;
};

export function CalendarView({ bookings, duckEvents = [], isOwner }: Props) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const days = getMonthGrid(month);

  const themeMap = new Map<string, string>();
  for (const e of DUCK_DODGE_SCHEDULE_2026) {
    themeMap.set(e.date, e.theme);
  }
  for (const e of duckEvents) {
    if (e.theme) themeMap.set(e.event_date, e.theme);
  }

  const skipperMap = new Map(
    duckEvents
      .filter((e) => e.owners?.name)
      .map((e) => [e.event_date, e.owners!.name]),
  );

  const bookingsForDay = (dateStr: string) =>
    bookings.filter((b) => {
      const start = toDateString(new Date(b.start_at));
      const end = toDateString(new Date(b.end_at));
      return dateStr >= start && dateStr <= end;
    });

  function onCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const result = await createBooking(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSelected(null);
      router.refresh();
    });
  }

  function onDelete(id: string) {
    startTransition(async () => {
      await deleteBooking(id);
      router.refresh();
    });
  }

  const selectedIsDuck = selected ? isDuckDodgeDay(selected) : false;
  const selectedTheme = selected ? getThemeForDate(selected) : null;
  const selectedSkipper = selected ? skipperMap.get(selected) : null;

  return (
    <div className="calendar">
      <div className="calendar-toolbar">
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setMonth((m) => addMonths(m, -1))}
        >
          ←
        </button>
        <h2 className="calendar-title">{monthTitle(month)}</h2>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setMonth((m) => addMonths(m, 1))}
        >
          →
        </button>
      </div>

      <div className="calendar-weekdays">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="calendar-weekday">
            {d}
          </div>
        ))}
      </div>

      <div className="calendar-grid">
        {days.map((day) => {
          const dateStr = toDateString(day);
          const inMonth = isSameMonth(day, month);
          const dayBookings = bookingsForDay(dateStr);
          const theme = themeMap.get(dateStr);
          const duck = Boolean(theme);
          return (
            <button
              key={dateStr}
              type="button"
              className={[
                "calendar-day",
                inMonth ? "" : "outside",
                isToday(day) ? "today" : "",
                duck ? "duck-day" : "",
                selected === dateStr ? "selected" : "",
                dayBookings.length ? "has-booking" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setSelected(dateStr)}
            >
              <span className="day-num">{format(day, "d")}</span>
              {duck && <span className="duck-dot" title="Duck Dodge" />}
              {theme && (
                <span className="day-theme" title={theme}>
                  {theme}
                </span>
              )}
              {!theme &&
                dayBookings.slice(0, 2).map((b) => (
                  <span key={b.id} className="day-booking">
                    {b.title}
                  </span>
                ))}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="calendar-detail panel">
          <h3>{format(new Date(selected + "T12:00:00"), "EEEE, MMM d")}</h3>

          {selectedIsDuck && (
            <div className="duck-detail">
              <p className="skipper-badge">Duck Dodge — boat reserved</p>
              {selectedTheme && (
                <p style={{ margin: "0.65rem 0 0.25rem" }}>
                  <strong>Theme:</strong> {selectedTheme}
                </p>
              )}
              {selectedSkipper && (
                <p className="muted">Skipper: {selectedSkipper}</p>
              )}
              <p className="muted" style={{ marginTop: "0.5rem" }}>
                Owner bookings are not allowed on Duck Dodge days. Guests sign
                up via the Tuesday race form.
              </p>
            </div>
          )}

          <ul className="booking-list">
            {!selectedIsDuck && bookingsForDay(selected).length === 0 && (
              <li className="muted">No bookings — boat is free.</li>
            )}
            {bookingsForDay(selected).map((b) => (
              <li key={b.id}>
                <strong>{b.title}</strong>
                <span className="muted">
                  {" "}
                  · {b.owners?.name ?? "Owner"} ·{" "}
                  {format(new Date(b.start_at), "h:mm a")}–
                  {format(new Date(b.end_at), "h:mm a")}
                </span>
                {isOwner && (
                  <button
                    type="button"
                    className="btn-text"
                    disabled={pending}
                    onClick={() => onDelete(b.id)}
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>

          {isOwner && !selectedIsDuck && (
            <form action={onCreate} className="stack-form">
              <input type="hidden" name="start_at" value={`${selected}T09:00`} />
              <input type="hidden" name="end_at" value={`${selected}T18:00`} />
              <label>
                Title
                <input
                  name="title"
                  defaultValue="I have the boat"
                  required
                />
              </label>
              <label>
                Notes
                <input name="notes" placeholder="Optional" />
              </label>
              {error && <p className="form-error">{error}</p>}
              <button type="submit" className="btn-primary" disabled={pending}>
                {pending ? "Saving…" : "Reserve this day"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
