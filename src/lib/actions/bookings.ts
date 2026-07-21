"use server";

import { revalidatePath } from "next/cache";
import { bookingOverlapsDuckDodge } from "@/lib/duck-dodge-schedule";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOwner } from "@/lib/actions/auth";

export async function createBooking(formData: FormData) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const title = String(formData.get("title") ?? "Boat reserved").trim();
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const startAt = String(formData.get("start_at") ?? "");
  const endAt = String(formData.get("end_at") ?? "");

  if (!startAt || !endAt) return { error: "Start and end are required" };
  if (new Date(endAt) <= new Date(startAt)) {
    return { error: "End must be after start" };
  }

  const duckBlock = bookingOverlapsDuckDodge(startAt, endAt);
  if (duckBlock.blocked) {
    return {
      error: `Boat is reserved for Duck Dodge on ${duckBlock.date} (${duckBlock.theme}). Bookings are not allowed on race/theme days.`,
    };
  }

  const supabase = await createClient();

  // Also block if a duck_dodge_events row exists (covers generated race days)
  const startDate = startAt.slice(0, 10);
  const endDate = endAt.slice(0, 10);
  const { data: duckEvents } = await supabase
    .from("duck_dodge_events")
    .select("event_date, theme")
    .gte("event_date", startDate)
    .lte("event_date", endDate);

  if (duckEvents && duckEvents.length > 0) {
    const hit = duckEvents[0];
    return {
      error: `Boat is reserved for Duck Dodge on ${hit.event_date}${
        hit.theme ? ` (${hit.theme})` : ""
      }. Bookings are not allowed on Duck Dodge days.`,
    };
  }

  const { data: conflicts } = await supabase
    .from("boat_bookings")
    .select("id, title, start_at, end_at")
    .lt("start_at", endAt)
    .gt("end_at", startAt);

  if (conflicts && conflicts.length > 0) {
    return {
      error: `Conflicts with existing booking: ${conflicts[0].title}`,
      conflict: true,
    };
  }

  const { error } = await supabase.from("boat_bookings").insert({
    owner_id: owner.id,
    title,
    notes,
    start_at: new Date(startAt).toISOString(),
    end_at: new Date(endAt).toISOString(),
  });

  if (error) return { error: error.message };

  revalidatePath("/calendar");
  revalidatePath("/");
  revalidatePath("/owners");
  return { success: true };
}

export async function deleteBooking(id: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("boat_bookings")
    .delete()
    .eq("id", id)
    .eq("owner_id", owner.id);

  if (error) return { error: error.message };

  revalidatePath("/calendar");
  revalidatePath("/");
  revalidatePath("/owners");
  return { success: true };
}
