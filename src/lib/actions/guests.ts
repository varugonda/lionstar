"use server";

import { revalidatePath } from "next/cache";
import { getCurrentOwner } from "@/lib/actions/auth";
import {
  GUEST_HARD_LIMIT,
  occupiedCapacity,
} from "@/lib/config";
import {
  assertTuesday,
  isGuestSignupOpen,
  prettyDate,
  signupOpensOn,
} from "@/lib/dates";
import { getScheduleEntry } from "@/lib/duck-dodge-schedule";
import { createClient } from "@/lib/supabase/server";

async function occupiedForDate(eventDate: string): Promise<number> {
  const supabase = await createClient();
  const [{ count: approved }, { count: going }] = await Promise.all([
    supabase
      .from("guest_signups")
      .select("*", { count: "exact", head: true })
      .eq("event_date", eventDate)
      .eq("status", "approved"),
    supabase
      .from("duck_dodge_owner_rsvps")
      .select("*", { count: "exact", head: true })
      .eq("event_date", eventDate)
      .eq("status", "going"),
  ]);
  return occupiedCapacity(approved ?? 0, going ?? 0);
}

export async function submitGuestSignup(formData: FormData) {
  const eventDate = String(formData.get("event_date") ?? "");
  const guestName = String(formData.get("guest_name") ?? "").trim();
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
      error: `Signup opens two weeks before the race (${prettyDate(signupOpensOn(eventDate))}).`,
    };
  }
  if (!guestName) return { error: "Name is required" };

  const occupied = await occupiedForDate(eventDate);
  if (occupied >= GUEST_HARD_LIMIT) {
    return {
      error: `This race is full (${GUEST_HARD_LIMIT} occupied seats). Try another date.`,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("guest_signups").insert({
    event_date: eventDate,
    guest_name: guestName,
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
  const { data: guest } = await supabase
    .from("guest_signups")
    .select("id, event_date, status")
    .eq("id", id)
    .maybeSingle();

  if (!guest) return { error: "Guest request not found" };
  if (guest.status === "approved") return { success: true };

  const occupied = await occupiedForDate(guest.event_date);
  if (occupied >= GUEST_HARD_LIMIT) {
    return {
      error: `Boat is full (${GUEST_HARD_LIMIT} occupied). Deny or wait for someone to drop.`,
    };
  }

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
