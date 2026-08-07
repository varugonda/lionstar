import Link from "next/link";
import { HomePhotoRail } from "@/components/home-photo-rail";
import { getCurrentOwner } from "@/lib/actions/auth";
import { BOAT_NAME, GUEST_HARD_LIMIT, occupiedCapacity } from "@/lib/config";
import { prettyDate, toDateString } from "@/lib/dates";
import {
  DUCK_DODGE_SCHEDULE_2026,
  getThemeForDate,
} from "@/lib/duck-dodge-schedule";
import {
  fetchBookings,
  fetchDuckDodgeEvents,
  fetchGuestsForDates,
  fetchOwnerRsvpsForDates,
  fetchPhotos,
  isSupabaseConfigured,
} from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();
  const today = toDateString(new Date());
  const nextRace =
    DUCK_DODGE_SCHEDULE_2026.find((e) => e.isRace && e.date >= today) ??
    DUCK_DODGE_SCHEDULE_2026.find((e) => e.date >= today);
  const nextTueStr = nextRace?.date ?? today;

  const owner = configured ? await getCurrentOwner() : null;
  const [events, bookings, guests, rsvps, photos] = configured
    ? await Promise.all([
        fetchDuckDodgeEvents(),
        owner ? fetchBookings() : Promise.resolve([]),
        fetchGuestsForDates([nextTueStr]),
        fetchOwnerRsvpsForDates([nextTueStr]),
        fetchPhotos(),
      ])
    : [[], [], [], [], []];

  const nextEvent =
    events.find((e) => e.event_date === nextTueStr) ?? events[0];
  const eventDate = nextEvent?.event_date ?? nextTueStr;
  const theme =
    nextEvent?.theme ?? getThemeForDate(eventDate) ?? nextRace?.theme ?? null;
  const approved = guests.filter(
    (g) => g.event_date === eventDate && g.status === "approved",
  ).length;
  const pendingGuests = guests.filter(
    (g) => g.event_date === eventDate && g.status === "pending",
  ).length;
  const ownersGoing = rsvps.filter(
    (r) => r.event_date === eventDate && r.status === "going",
  ).length;
  const occupied = occupiedCapacity(approved, ownersGoing);
  const upcomingBookings = owner
    ? bookings.filter((b) => new Date(b.end_at) >= new Date()).slice(0, 3)
    : [];

  return (
    <>
      {!configured && (
        <div className="setup-banner">
          Supabase is not configured yet. Copy{" "}
          <code>.env.example</code> to <code>.env.local</code>, add your
          project URL and anon key, then run the SQL in{" "}
          <code>supabase/migrations/001_initial.sql</code>.
        </div>
      )}

      <section className="hero">
        <h1 className="hero-brand">{BOAT_NAME}</h1>
        <div className="hero-line" />
        <p>
          Shared logistics for the co-owners — boat calendar, Tuesday Duck
          Dodge nights, and guest sign-up for race evenings.
        </p>
        <div className="hero-actions">
          <Link href="/signup" className="btn-primary">
            Sign up for Tuesday
          </Link>
          <Link href="/duck-dodge" className="btn-ghost">
            Who&apos;s skippering?
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="card-grid">
          <article className="info-card">
            <h3>Next Duck Dodge</h3>
            <p>{prettyDate(eventDate)}</p>
            {theme && (
              <p style={{ marginTop: "0.35rem", fontWeight: 600 }}>{theme}</p>
            )}
            <p style={{ marginTop: "0.5rem" }}>
              <span className="skipper-badge">
                Skipper: {nextEvent?.owners?.name ?? "TBD"}
              </span>
            </p>
          </article>
          <article className="info-card">
            <h3>Capacity</h3>
            <p>
              {occupied}/{GUEST_HARD_LIMIT} occupied
              {pendingGuests > 0 ? ` · ${pendingGuests} pending` : ""}
            </p>
            <p style={{ marginTop: "0.5rem" }}>
              <Link href="/signup" className="btn-text">
                Request a seat →
              </Link>
            </p>
          </article>
          {owner && (
            <article className="info-card">
              <h3>Boat calendar</h3>
              {upcomingBookings.length === 0 ? (
                <p>No upcoming owner bookings.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: "1.1rem" }}>
                  {upcomingBookings.map((b) => (
                    <li key={b.id}>
                      {b.title}{" "}
                      <span className="muted">({b.owners?.name})</span>
                    </li>
                  ))}
                </ul>
              )}
              <p style={{ marginTop: "0.5rem" }}>
                <Link href="/calendar" className="btn-text">
                  Open calendar →
                </Link>
              </p>
            </article>
          )}
        </div>
        {owner && (
          <p className="muted" style={{ marginTop: "1.25rem" }}>
            Signed in as {owner.name}.{" "}
            <Link href="/owners">Owner console →</Link>
          </p>
        )}
      </section>

      <HomePhotoRail photos={photos.slice(0, 12)} />
    </>
  );
}
