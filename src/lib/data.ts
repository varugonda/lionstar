import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type {
  BanEntry,
  BoatBooking,
  DuckDodgeEvent,
  GuestSignup,
  Owner,
  OwnerRsvp,
  Photo,
} from "@/lib/types";

export { isSupabaseConfigured };

export async function fetchOwners(): Promise<Owner[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("owners").select("*").order("name");
  return (data ?? []) as Owner[];
}

export async function fetchBookings(): Promise<BoatBooking[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("boat_bookings")
    .select("*, owners(name)")
    .order("start_at");
  return (data ?? []) as BoatBooking[];
}

export async function fetchDuckDodgeEvents(): Promise<DuckDodgeEvent[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("duck_dodge_events")
    .select("*, owners:skipper_owner_id(name)")
    .gte("event_date", new Date().toISOString().slice(0, 10))
    .order("event_date")
    .limit(24);
  return (data ?? []) as DuckDodgeEvent[];
}

/** Full season (or all known) Duck Dodge rows for the calendar. */
export async function fetchAllDuckDodgeEvents(): Promise<DuckDodgeEvent[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("duck_dodge_events")
    .select("*, owners:skipper_owner_id(name)")
    .order("event_date");
  return (data ?? []) as DuckDodgeEvent[];
}

export async function fetchGuestsForDates(
  dates: string[],
): Promise<GuestSignup[]> {
  if (!isSupabaseConfigured() || dates.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("guest_signups")
    .select("*")
    .in("event_date", dates)
    .order("created_at");
  return (data ?? []) as GuestSignup[];
}

export async function fetchOwnerRsvpsForDates(
  dates: string[],
): Promise<OwnerRsvp[]> {
  if (!isSupabaseConfigured() || dates.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("duck_dodge_owner_rsvps")
    .select("*, owners(name)")
    .in("event_date", dates)
    .order("updated_at");
  return (data ?? []) as OwnerRsvp[];
}

export async function fetchPendingGuests(): Promise<GuestSignup[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("guest_signups")
    .select("*")
    .eq("status", "pending")
    .order("event_date");
  return (data ?? []) as GuestSignup[];
}

export async function fetchBanList(): Promise<BanEntry[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("ban_list")
    .select("*")
    .order("created_at", { ascending: false });

  return (data ?? []).map((entry) => {
    if (!entry.image_path) {
      return { ...entry, public_url: null } as BanEntry;
    }
    const { data: urlData } = supabase.storage
      .from("photos")
      .getPublicUrl(entry.image_path);
    return { ...entry, public_url: urlData.publicUrl } as BanEntry;
  });
}

export async function fetchPhotos(): Promise<Photo[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("photos")
    .select("*, owners:uploaded_by(name)")
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  return (data ?? []).map((p) => {
    const { data: urlData } = supabase.storage
      .from("photos")
      .getPublicUrl(p.storage_path);
    return { ...p, public_url: urlData.publicUrl } as Photo;
  });
}

export async function fetchPendingPhotos(): Promise<Photo[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("photos")
    .select("*, owners:uploaded_by(name)")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  return (data ?? []).map((p) => {
    const { data: urlData } = supabase.storage
      .from("photos")
      .getPublicUrl(p.storage_path);
    return { ...p, public_url: urlData.publicUrl } as Photo;
  });
}
