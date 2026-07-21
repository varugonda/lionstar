"use server";

import { revalidatePath } from "next/cache";
import { GUEST_HARD_LIMIT } from "@/lib/config";
import {
  assertTuesday,
  isGuestSignupOpen,
  prettyDate,
  signupOpensOn,
} from "@/lib/dates";
import { getScheduleEntry } from "@/lib/duck-dodge-schedule";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOwner } from "@/lib/actions/auth";

export async function submitGuestSignup(formData: FormData) {
  const eventDate = String(formData.get("event_date") ?? "");
  const guestName = String(formData.get("guest_name") ?? "").trim();
  const guestEmail = String(formData.get("guest_email") ?? "").trim() || null;
  const guestPhone = String(formData.get("guest_phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!eventDate || !assertTuesday(eventDate)) {
    return { error: "Signups are only for Tuesday Duck Dodge races" };
  }
  const schedule = getScheduleEntry(eventDate);
  if (!schedule?.isRace) {
    return { error: "That date is not on the Duck Dodge race schedule" };
  }
  if (!isGuestSignupOpen(eventDate)) {
    return {
      error: `Signup opens the Wednesday before the race (${prettyDate(signupOpensOn(eventDate))}).`,
    };
  }
  if (!guestName) return { error: "Name is required" };

  const supabase = await createClient();

  const { count } = await supabase
    .from("guest_signups")
    .select("*", { count: "exact", head: true })
    .eq("event_date", eventDate)
    .in("status", ["pending", "approved"]);

  if ((count ?? 0) >= GUEST_HARD_LIMIT) {
    return { error: `Guest list is full (max ${GUEST_HARD_LIMIT})` };
  }

  const { error } = await supabase.from("guest_signups").insert({
    event_date: eventDate,
    guest_name: guestName,
    guest_email: guestEmail,
    guest_phone: guestPhone,
    notes,
  });

  if (error) return { error: error.message };

  revalidatePath("/signup");
  revalidatePath("/duck-dodge");
  revalidatePath("/owners");
  revalidatePath("/");
  return { success: true };
}

export async function approveGuest(id: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("guest_signups")
    .update({ status: "approved", approved_by: owner.id })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/owners");
  revalidatePath("/duck-dodge");
  revalidatePath("/signup");
  revalidatePath("/");
  return { success: true };
}

export async function denyGuest(id: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("guest_signups")
    .update({ status: "denied", approved_by: owner.id })
    .eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/owners");
  revalidatePath("/duck-dodge");
  revalidatePath("/signup");
  revalidatePath("/");
  return { success: true };
}
