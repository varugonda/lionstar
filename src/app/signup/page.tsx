import type { Metadata } from "next";
import { SignupForm } from "@/components/signup-form";
import { toDateString } from "@/lib/dates";
import { DUCK_DODGE_SCHEDULE_2026 } from "@/lib/duck-dodge-schedule";
import {
  fetchDuckDodgeEvents,
  fetchGuestsForDates,
  isSupabaseConfigured,
} from "@/lib/data";

export const metadata: Metadata = { title: "Guest signup" };
export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const configured = isSupabaseConfigured();
  const today = toDateString(new Date());
  const raceDates = DUCK_DODGE_SCHEDULE_2026.filter(
    (e) => e.isRace && e.date >= today,
  );
  const events = configured ? await fetchDuckDodgeEvents() : [];

  const dates = raceDates.map((e) => e.date);
  const guests = configured ? await fetchGuestsForDates(dates) : [];

  const tuesdays = raceDates.map((entry) => {
    const event = events.find((e) => e.event_date === entry.date);
    const dayGuests = guests.filter((g) => g.event_date === entry.date);
    const activeCount = dayGuests.filter(
      (g) => g.status === "pending" || g.status === "approved",
    ).length;
    const approvedCount = dayGuests.filter(
      (g) => g.status === "approved",
    ).length;
    return {
      date: entry.date,
      skipperName: event?.owners?.name ?? null,
      theme: entry.theme,
      activeCount,
      approvedCount,
    };
  });

  return (
    <>
      <h1 className="page-title">Guest signup</h1>
      <p className="lede">
        Reserve a spot on a Tuesday Duck Dodge — no account needed. An owner
        must approve you before race night.
      </p>
      {!configured && (
        <div className="setup-banner">
          Supabase is required to submit signups. The form is shown for
          preview.
        </div>
      )}
      <SignupForm tuesdays={tuesdays} />
    </>
  );
}
