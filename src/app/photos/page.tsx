import type { Metadata } from "next";
import { PhotoGrid } from "@/components/photo-grid";
import { getCurrentOwner } from "@/lib/actions/auth";
import { fetchPhotos, isSupabaseConfigured } from "@/lib/data";

export const metadata: Metadata = { title: "Photos" };
export const dynamic = "force-dynamic";

export default async function PhotosPage() {
  const configured = isSupabaseConfigured();
  const owner = configured ? await getCurrentOwner() : null;
  const photos = configured ? await fetchPhotos() : [];

  return (
    <>
      <h1 className="page-title">Photos</h1>
      <p className="lede">
        Owner gallery — race finishes, dock chaos, and golden-hour sails.
      </p>
      {!configured && (
        <div className="setup-banner">Connect Supabase Storage to upload.</div>
      )}
      <PhotoGrid photos={photos} canUpload={Boolean(owner)} />
    </>
  );
}
