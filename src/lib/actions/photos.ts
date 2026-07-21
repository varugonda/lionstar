"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOwner } from "@/lib/actions/auth";

function revalidatePhotoPaths() {
  revalidatePath("/photos");
  revalidatePath("/owners");
  revalidatePath("/");
}

async function uploadOneFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File,
  folder: string,
  caption: string | null,
  guestName: string | null,
  ownerId: string | null,
) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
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
    guest_name: ownerId ? null : guestName,
    uploaded_by: ownerId,
    status: ownerId ? "approved" : "pending",
  });

  if (error) {
    await supabase.storage.from("photos").remove([path]);
    return { error: error.message };
  }

  return { success: true as const };
}

export async function uploadPhoto(formData: FormData) {
  const owner = await getCurrentOwner();
  const caption = String(formData.get("caption") ?? "").trim() || null;
  const guestName = String(formData.get("guest_name") ?? "").trim() || null;

  const files = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File && f.size > 0);

  // Back-compat single file field
  const single = formData.get("file");
  if (single instanceof File && single.size > 0) {
    files.push(single);
  }

  if (files.length === 0) return { error: "Choose at least one photo" };

  const supabase = await createClient();
  const folder = owner ? `owners/${owner.id}` : "guests";
  let uploaded = 0;
  const errors: string[] = [];

  for (const file of files) {
    const result = await uploadOneFile(
      supabase,
      file,
      folder,
      caption,
      guestName,
      owner?.id ?? null,
    );
    if (result.error) errors.push(`${file.name}: ${result.error}`);
    else uploaded += 1;
  }

  if (uploaded === 0) {
    return { error: errors[0] ?? "Upload failed" };
  }

  revalidatePhotoPaths();
  return {
    success: true,
    pending: !owner,
    uploaded,
    failed: errors.length,
  };
}

export async function approvePhoto(id: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("photos")
    .update({ status: "approved", approved_by: owner.id })
    .eq("id", id)
    .eq("status", "pending");

  if (error) return { error: error.message };

  revalidatePhotoPaths();
  return { success: true };
}

export async function denyPhoto(id: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("photos")
    .update({ status: "denied", approved_by: owner.id })
    .eq("id", id)
    .eq("status", "pending");

  if (error) return { error: error.message };

  revalidatePhotoPaths();
  return { success: true };
}

export async function deletePhoto(id: string, storagePath: string) {
  const owner = await getCurrentOwner();
  if (!owner) return { error: "Not authorized" };

  const supabase = await createClient();
  await supabase.storage.from("photos").remove([storagePath]);
  const { error } = await supabase.from("photos").delete().eq("id", id);

  if (error) return { error: error.message };

  revalidatePhotoPaths();
  return { success: true };
}
