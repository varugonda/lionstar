"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentOwner } from "@/lib/actions/auth";

function revalidatePhotoPaths() {
  revalidatePath("/photos");
  revalidatePath("/owners");
  revalidatePath("/");
}

function uploadFolderFor(ownerId: string | null) {
  return ownerId ? `owners/${ownerId}` : "guests";
}

/** Where the browser should put files before we register them. */
export async function getPhotoUploadContext() {
  const owner = await getCurrentOwner();
  return {
    folder: uploadFolderFor(owner?.id ?? null),
    pending: !owner,
  };
}

export async function registerPhotoUploads(input: {
  paths: string[];
  caption?: string | null;
  guestName?: string | null;
}) {
  const owner = await getCurrentOwner();
  const caption = input.caption?.trim() || null;
  const guestName = input.guestName?.trim() || null;
  const folder = uploadFolderFor(owner?.id ?? null);
  const paths = [...new Set(input.paths.map((p) => p.trim()).filter(Boolean))];

  if (paths.length === 0) return { error: "Choose at least one photo" };

  for (const path of paths) {
    if (path.includes("..") || path.startsWith("/") || !path.startsWith(`${folder}/`)) {
      return { error: "Invalid upload path" };
    }
  }

  const supabase = await createClient();
  let uploaded = 0;
  const errors: string[] = [];

  for (const path of paths) {
    const { error } = await supabase.from("photos").insert({
      storage_path: path,
      caption,
      guest_name: owner ? null : guestName,
      uploaded_by: owner?.id ?? null,
      status: owner ? "approved" : "pending",
    });

    if (error) {
      await supabase.storage.from("photos").remove([path]);
      errors.push(`${path.split("/").pop()}: ${error.message}`);
    } else {
      uploaded += 1;
    }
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
