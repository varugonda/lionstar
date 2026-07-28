"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOwner } from "@/lib/actions/auth";
import { assertTuesday, toDateString } from "@/lib/dates";
import { getScheduleEntry } from "@/lib/duck-dodge-schedule";
import { createClient } from "@/lib/supabase/server";
import type { OwnerRsvpStatus } from "@/lib/types";

function revalidateRsvpPaths() {
  revalidatePath("/duck-dodge");
  revalidatePath("/owners");
  revalidatePath("/");
  revalidatePath("/signup");
}

export async function setOwnerRsvp(
  eventDate: string,
  status: OwnerRsvpStatus | null,
): Promise<{ error?: string; success?: boolean }> {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  if (!assertTuesday(eventDate)) {
    return { error: "RSVPs are only for Tuesday Duck Dodge races" };
  }
  const schedule = getScheduleEntry(eventDate);
  if (!schedule?.isRace) {
    return { error: "That date is not on the Duck Dodge race schedule" };
  }
  if (eventDate < toDateString(new Date())) {
    return { error: "Cannot change RSVP for a past race" };
  }

  const supabase = await createClient();

  if (status === null) {
    const { error } = await supabase
      .from("duck_dodge_owner_rsvps")
      .delete()
      .eq("event_date", eventDate)
      .eq("owner_id", owner.id);
    if (error) return { error: error.message };
    revalidateRsvpPaths();
    return { success: true };
  }

  if (status !== "going" && status !== "not_going") {
    return { error: "Invalid RSVP status" };
  }

  const { error } = await supabase.from("duck_dodge_owner_rsvps").upsert(
    {
      event_date: eventDate,
      owner_id: owner.id,
      status,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "event_date,owner_id" },
  );

  if (error) return { error: error.message };
  revalidateRsvpPaths();
  return { success: true };
}
