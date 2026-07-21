"use server";

import { revalidatePath } from "next/cache";
import { DUCK_DODGE_SCHEDULE_2026 } from "@/lib/duck-dodge-schedule";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOwner } from "@/lib/actions/auth";

function revalidateSkipperPaths() {
  revalidatePath("/duck-dodge");
  revalidatePath("/calendar");
  revalidatePath("/");
  revalidatePath("/owners");
  revalidatePath("/signup");
}

/** Sync official schedule themes into duck_dodge_events (preserves skippers). */
export async function syncDuckDodgeSchedule() {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();

  for (const entry of DUCK_DODGE_SCHEDULE_2026) {
    const { data: existing } = await supabase
      .from("duck_dodge_events")
      .select("id, skipper_owner_id")
      .eq("event_date", entry.date)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("duck_dodge_events")
        .update({ theme: entry.theme })
        .eq("event_date", entry.date);
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("duck_dodge_events").insert({
        event_date: entry.date,
        theme: entry.theme,
        skipper_owner_id: null,
      });
      if (error) return { error: error.message };
    }
  }

  revalidateSkipperPaths();
  return { success: true };
}

/** Set or clear the skipper for a Duck Dodge date (restricted owner). */
export async function assignSkipper(
  eventDate: string,
  skipperOwnerId: string | null,
) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };
  if (owner.name.toLowerCase() !== "vamshi") {
    return { error: "Not authorized to assign skippers" };
  }

  const supabase = await createClient();

  if (skipperOwnerId) {
    const { data: target } = await supabase
      .from("owners")
      .select("id")
      .eq("id", skipperOwnerId)
      .maybeSingle();
    if (!target) return { error: "Unknown owner" };
  }

  const { data: existing } = await supabase
    .from("duck_dodge_events")
    .select("id")
    .eq("event_date", eventDate)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("duck_dodge_events")
      .update({ skipper_owner_id: skipperOwnerId })
      .eq("event_date", eventDate);
    if (error) return { error: error.message };
  } else {
    const theme =
      DUCK_DODGE_SCHEDULE_2026.find((e) => e.date === eventDate)?.theme ??
      null;
    const { error } = await supabase.from("duck_dodge_events").insert({
      event_date: eventDate,
      theme,
      skipper_owner_id: skipperOwnerId,
    });
    if (error) return { error: error.message };
  }

  revalidateSkipperPaths();
  return { success: true };
}
