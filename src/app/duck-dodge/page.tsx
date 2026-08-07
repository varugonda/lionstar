import type { Metadata } from "next";
import Link from "next/link";
import { OwnerRsvpPanel } from "@/components/owner-rsvp";
import { getCurrentOwner } from "@/lib/actions/auth";
import { GUEST_HARD_LIMIT, occupiedCapacity } from "@/lib/config";
import {
  isGuestSignupOpen,
  prettyDate,
  signupOpensOn,
} from "@/lib/dates";
import {
  DUCK_DODGE_SCHEDULE_2026,
  getThemeForDate,
} from "@/lib/duck-dodge-schedule";
import {
  fetchAllDuckDodgeEvents,
  fetchDuckDodgeEvents,
  fetchGuestsForDates,
  fetchOwnerRsvpsForDates,
  fetchOwners,
  isSupabaseConfigured,
} from "@/lib/data";
import { tallySkippers } from "@/lib/skipper-stats";

export const metadata: Metadata = { title: "Duck Dodge" };
export const dynamic = "force-dynamic";

export default async function DuckDodgePage() {
  const configured = isSupabaseConfigured();
  const owner = configured ? await getCurrentOwner() : null;
  const [events, allEvents, owners] = configured
    ? await Promise.all([
        fetchDuckDodgeEvents(),
        fetchAllDuckDodgeEvents(),
        fetchOwners(),
      ])
    : [[], [], []];
  const today = new Date().toISOString().slice(0, 10);
  const tallies = tallySkippers(owners, allEvents, today);

  // Prefer DB events; fall back to static schedule for display
  const upcoming =
    events.length > 0
      ? events
      : DUCK_DODGE_SCHEDULE_2026.filter((e) => e.date >= today).map((e) => ({
          id: e.date,
          event_date: e.date,
          theme: e.theme,
          skipper_owner_id: null,
          notes: null,
          created_at: "",
          owners: null,
        }));

  const dates = upcoming.map((e) => e.event_date);
  const [guests, rsvps] = configured
    ? await Promise.all([
        owner ? fetchGuestsForDates(dates) : Promise.resolve([]),
        owner ? fetchOwnerRsvpsForDates(dates) : Promise.resolve([]),
      ])
    : [[], []];

  return (
    <>
      <h1 className="page-title">Duck Dodge</h1>
      <p className="lede">
        Tuesday evening races on Lake Union. Themes from the{" "}
        <a
          href="https://www.duckdodge.org/schedule.html"
          target="_blank"
          rel="noreferrer"
        >
          official schedule
        </a>
        . Skippers are listed for each race night.
        {owner
          ? " Mark whether you are going on each race night."
          : ""}
      </p>
      {!configured && (
        <div className="setup-banner">
          Connect Supabase, then use the Owners console to sync the schedule
          and assign skippers.
        </div>
      )}

      {tallies.length > 0 && (
        <div className="stats-row" style={{ marginBottom: "1.5rem" }}>
          {tallies.map((t) => (
            <div key={t.ownerId} className="stat-chip">
              <span>{t.name}</span>
              <strong>{t.completed}</strong>
              <span className="muted">times skippered</span>
            </div>
          ))}
        </div>
      )}
      <ul className="race-list">
        {upcoming.length === 0 && (
          <li className="panel muted">
            No races scheduled yet.{" "}
            <Link href="/owners">Owners can generate them</Link>.
          </li>
        )}
        {upcoming.map((e) => {
          const theme = e.theme ?? getThemeForDate(e.event_date);
          const dayGuests = guests.filter(
            (g) => g.event_date === e.event_date && g.status === "approved",
          );
          const pending = guests.filter(
            (g) => g.event_date === e.event_date && g.status === "pending",
          );
          const dayRsvps = rsvps.filter((r) => r.event_date === e.event_date);
          const ownersGoing = dayRsvps.filter((r) => r.status === "going")
            .length;
          const capacity = occupiedCapacity(dayGuests.length, ownersGoing);
          const isRaceNight =
            DUCK_DODGE_SCHEDULE_2026.find((s) => s.date === e.event_date)
              ?.isRace ?? true;

          return (
            <li key={e.id} className="panel race-item">
              <div>
                <h2 style={{ margin: "0 0 0.35rem", fontSize: "1.25rem" }}>
                  {prettyDate(e.event_date)}
                </h2>
                {theme && (
                  <p style={{ margin: "0 0 0.5rem", fontWeight: 600 }}>
                    {theme}
                  </p>
                )}
                {isRaceNight && (
                  <span className="skipper-badge">
                    Skipper: {e.owners?.name ?? "TBD"}
                  </span>
                )}
                {owner && isRaceNight && (
                  <p className="muted" style={{ marginTop: "0.75rem" }}>
                    Capacity: {capacity}/{GUEST_HARD_LIMIT}
                    {pending.length > 0 ? ` · ${pending.length} pending` : ""}
                  </p>
                )}
                {owner && dayGuests.length > 0 && (
                  <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.1rem" }}>
                    {dayGuests.map((g) => (
                      <li key={g.id}>{g.guest_name}</li>
                    ))}
                  </ul>
                )}
                {owner && isRaceNight && (
                  <OwnerRsvpPanel
                    eventDate={e.event_date}
                    owners={owners}
                    rsvps={dayRsvps}
                    currentOwnerId={owner.id}
                  />
                )}
              </div>
              {isRaceNight &&
                (isGuestSignupOpen(e.event_date, today) ? (
                  <Link
                    href={`/signup?date=${e.event_date}`}
                    className="btn-ghost"
                  >
                    Sign up
                  </Link>
                ) : (
                  <span className="muted">
                    Signup opens {prettyDate(signupOpensOn(e.event_date))}
                  </span>
                ))}
            </li>
          );
        })}
      </ul>
    </>
  );
}
