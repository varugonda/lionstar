"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOwner } from "@/lib/actions/auth";

export async function uploadPhoto(formData: FormData) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const file = formData.get("file") as File | null;
  const caption = String(formData.get("caption") ?? "").trim() || null;

  if (!file || file.size === 0) return { error: "Choose a photo" };

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${owner.id}/${Date.now()}.${ext}`;

  const supabase = await createClient();
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from("photos")
    .upload(path, buffer, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });

  if (uploadError) return { error: uploadError.message };

  const { error } = await supabase.from("photos").insert({
    storage_path: path,
    caption,
    uploaded_by: owner.id,
  });

  if (error) return { error: error.message };

  revalidatePath("/photos");
  return { success: true };
}

export async function deletePhoto(id: string, storagePath: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  await supabase.storage.from("photos").remove([storagePath]);
  const { error } = await supabase
    .from("photos")
    .delete()
    .eq("id", id)
    .eq("uploaded_by", owner.id);

  if (error) return { error: error.message };

  revalidatePath("/photos");
  return { success: true };
}
