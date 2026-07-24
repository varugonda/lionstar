import type { Metadata } from "next";
import { CalendarView } from "@/components/calendar-view";
import { getCurrentOwner } from "@/lib/actions/auth";
import { BOAT_NAME } from "@/lib/config";
import {
  fetchAllDuckDodgeEvents,
  fetchBookings,
  isSupabaseConfigured,
} from "@/lib/data";

export const metadata: Metadata = { title: "Calendar" };
export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const configured = isSupabaseConfigured();
  const [owner, bookings, duckEvents] = configured
    ? await Promise.all([
        getCurrentOwner(),
        fetchBookings(),
        fetchAllDuckDodgeEvents(),
      ])
    : [null, [], []];

  return (
    <>
      <h1 className="page-title">Boat calendar</h1>
      <p className="lede">
        See who&apos;s taking {configured ? BOAT_NAME : "the boat"} out. Duck
        Dodge theme days are reserved for racing — owners can&apos;t book those
        dates. Other days: owners only.
      </p>
      {!configured && (
        <div className="setup-banner">Connect Supabase to load bookings.</div>
      )}
      <CalendarView
        bookings={bookings}
        duckEvents={duckEvents}
        isOwner={Boolean(owner)}
      />
    </>
  );
}
