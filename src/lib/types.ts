export type Owner = {
  id: string;
  name: string;
  email: string;
  created_at: string;
};

export type BoatBooking = {
  id: string;
  owner_id: string;
  start_at: string;
  end_at: string;
  title: string;
  notes: string | null;
  created_at: string;
  owners?: Pick<Owner, "name"> | null;
};

export type DuckDodgeEvent = {
  id: string;
  event_date: string;
  skipper_owner_id: string | null;
  theme: string | null;
  notes: string | null;
  created_at: string;
  owners?: Pick<Owner, "name"> | null;
};

export type OwnerRsvpStatus = "going" | "not_going";

export type OwnerRsvp = {
  id: string;
  event_date: string;
  owner_id: string;
  status: OwnerRsvpStatus;
  created_at: string;
  updated_at: string;
  owners?: Pick<Owner, "name"> | null;
};

export type GuestSignup = {
  id: string;
  event_date: string;
  guest_name: string;
  guest_email: string | null;
  guest_phone: string | null;
  notes: string | null;
  status: "pending" | "approved" | "denied";
  approved_by: string | null;
  created_at: string;
};

export type BanEntry = {
  id: string;
  name: string;
  reason: string;
  severity: "lifetime" | "until_apology" | "probation";
  image_path: string | null;
  created_by: string | null;
  created_at: string;
  public_url?: string | null;
};

export type Photo = {
  id: string;
  storage_path: string;
  caption: string | null;
  guest_name: string | null;
  status: "pending" | "approved" | "denied";
  uploaded_by: string | null;
  approved_by: string | null;
  created_at: string;
  public_url?: string;
  owners?: Pick<Owner, "name"> | null;
};

/** Guest name, or owner name when an owner uploaded. */
export function photoAddedBy(photo: Photo): string | null {
  return photo.guest_name ?? photo.owners?.name ?? null;
}
