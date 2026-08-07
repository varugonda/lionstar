import type { Metadata } from "next";
import { SignupForm } from "@/components/signup-form";
import {
  isGuestSignupOpen,
  signupOpensOn,
  toDateString,
} from "@/lib/dates";
import { DUCK_DODGE_SCHEDULE_2026 } from "@/lib/duck-dodge-schedule";
import {
  fetchDuckDodgeEvents,
  fetchGuestsForDates,
  fetchOwnerRsvpsForDates,
  isSupabaseConfigured,
} from "@/lib/data";
import { occupiedCapacity } from "@/lib/config";

export const metadata: Metadata = { title: "Guest signup" };
export const dynamic = "force-dynamic";

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const configured = isSupabaseConfigured();
  const today = toDateString(new Date());
  const params = await searchParams;
  const raceDates = DUCK_DODGE_SCHEDULE_2026.filter(
    (e) => e.isRace && e.date >= today,
  );
  const events = configured ? await fetchDuckDodgeEvents() : [];

  const dates = raceDates.map((e) => e.date);
  const [guests, rsvps] = configured
    ? await Promise.all([
        fetchGuestsForDates(dates),
        fetchOwnerRsvpsForDates(dates),
      ])
    : [[], []];

  const tuesdays = raceDates.map((entry) => {
    const event = events.find((e) => e.event_date === entry.date);
    const dayGuests = guests.filter((g) => g.event_date === entry.date);
    const pendingCount = dayGuests.filter((g) => g.status === "pending").length;
    const approvedCount = dayGuests.filter(
      (g) => g.status === "approved",
    ).length;
    const ownersGoing = rsvps.filter(
      (r) => r.event_date === entry.date && r.status === "going",
    ).length;
    const opensOn = signupOpensOn(entry.date);
    return {
      date: entry.date,
      skipperName: event?.owners?.name ?? null,
      theme: entry.theme,
      approvedCount,
      ownersGoing,
      occupied: occupiedCapacity(approvedCount, ownersGoing),
      pendingCount,
      opensOn,
      signupOpen: isGuestSignupOpen(entry.date, today),
    };
  });

  const preferred =
    params.date && tuesdays.some((t) => t.date === params.date && t.signupOpen)
      ? params.date
      : undefined;

  return (
    <>
      <h1 className="page-title">Guest signup</h1>
      <p className="lede">
        Reserve a spot on a Tuesday Duck Dodge — no account needed. Signup
        opens two weeks before each race. An owner must approve you before
        race night. Pending requests do not hold a seat.
      </p>
      {!configured && (
        <div className="setup-banner">
          Supabase is required to submit signups. The form is shown for
          preview.
        </div>
      )}
      <SignupForm tuesdays={tuesdays} initialDate={preferred} />
    </>
  );
}
