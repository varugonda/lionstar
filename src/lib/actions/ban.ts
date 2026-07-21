"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOwner } from "@/lib/actions/auth";

export async function addBanEntry(formData: FormData) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const name = String(formData.get("name") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  const severity = String(formData.get("severity") ?? "lifetime") as
    | "lifetime"
    | "until_apology"
    | "probation";

  if (!name || !reason) return { error: "Name and reason required" };

  const supabase = await createClient();
  const { error } = await supabase.from("ban_list").insert({
    name,
    reason,
    severity,
    created_by: owner.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/banned");
  revalidatePath("/owners");
  return { success: true };
}

export async function deleteBanEntry(id: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  const { error } = await supabase.from("ban_list").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePath("/banned");
  revalidatePath("/owners");
  return { success: true };
}
