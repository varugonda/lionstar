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
        Race finishes, dock chaos, and golden-hour sails. Anyone can share a
        photo — guest posts wait for owner approval; owner uploads appear
        right away.
      </p>
      {!configured && (
        <div className="setup-banner">Connect Supabase to load the gallery.</div>
      )}
      <PhotoGrid photos={photos} isOwner={Boolean(owner)} />
    </>
  );
}
