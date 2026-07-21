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
  const file = formData.get("image") as File | null;

  if (!name || !reason) return { error: "Name and reason required" };

  const supabase = await createClient();
  let imagePath: string | null = null;

  if (file && file.size > 0) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    imagePath = `bans/${owner.id}/${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await supabase.storage
      .from("photos")
      .upload(imagePath, buffer, {
        contentType: file.type || "image/jpeg",
        upsert: false,
      });
    if (uploadError) return { error: uploadError.message };
  }

  const { error } = await supabase.from("ban_list").insert({
    name,
    reason,
    severity,
    image_path: imagePath,
    created_by: owner.id,
  });

  if (error) {
    if (imagePath) {
      await supabase.storage.from("photos").remove([imagePath]);
    }
    return { error: error.message };
  }

  revalidatePath("/banned");
  revalidatePath("/owners");
  return { success: true };
}

export async function deleteBanEntry(id: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("ban_list")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.from("ban_list").delete().eq("id", id);

  if (error) return { error: error.message };

  if (existing?.image_path) {
    await supabase.storage.from("photos").remove([existing.image_path]);
  }

  revalidatePath("/banned");
  revalidatePath("/owners");
  return { success: true };
}
