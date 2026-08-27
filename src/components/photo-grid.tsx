"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  deletePhoto,
  getPhotoUploadContext,
  registerPhotoUploads,
} from "@/lib/actions/photos";
import { createClient } from "@/lib/supabase/client";
import { photoAddedBy, type Photo } from "@/lib/types";

/** Alternate short/tall aspect ratios so masonry columns feel less uniform. */
function arrangeByAspect(photos: Photo[], aspects: Map<string, number>): Photo[] {
  const sorted = [...photos].sort(
    (a, b) => (aspects.get(a.id) ?? 1) - (aspects.get(b.id) ?? 1),
  );
  const arranged: Photo[] = [];
  let lo = 0;
  let hi = sorted.length - 1;
  while (lo <= hi) {
    arranged.push(sorted[lo++]);
    if (lo <= hi) arranged.push(sorted[hi--]);
  }
  return arranged;
}

function loadAspect(url: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      resolve(
        img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1,
      );
    };
    img.onerror = () => resolve(1);
    img.src = url;
  });
}

function uniqueStoragePath(folder: string, file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  return `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}

export function PhotoGrid({
  photos,
  isOwner,
}: {
  photos: Photo[];
  isOwner: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [ordered, setOrdered] = useState(photos);

  useEffect(() => {
    setOrdered(photos);
    let cancelled = false;
    const withUrls = photos.filter((p) => p.public_url);
    if (withUrls.length === 0) return;

    Promise.all(
      withUrls.map(async (p) => [p.id, await loadAspect(p.public_url!)] as const),
    ).then((entries) => {
      if (cancelled) return;
      setOrdered(arrangeByAspect(photos, new Map(entries)));
    });

    return () => {
      cancelled = true;
    };
  }, [photos]);

  function onSubmit(formData: FormData) {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      try {
        const files = formData
          .getAll("files")
          .filter((f): f is File => f instanceof File && f.size > 0);

        if (files.length === 0) {
          setError("Choose at least one photo");
          return;
        }

        const context = await getPhotoUploadContext();
        const supabase = createClient();
        const uploadedPaths: string[] = [];

        for (const file of files) {
          const path = uniqueStoragePath(context.folder, file);
          const { error: uploadError } = await supabase.storage
            .from("photos")
            .upload(path, file, {
              contentType: file.type || "image/jpeg",
              upsert: false,
            });

          if (uploadError) {
            if (uploadedPaths.length > 0) {
              await supabase.storage.from("photos").remove(uploadedPaths);
            }
            setError(`${file.name}: ${uploadError.message}`);
            return;
          }
          uploadedPaths.push(path);
        }

        const result = await registerPhotoUploads({
          paths: uploadedPaths,
          caption: String(formData.get("caption") ?? ""),
          guestName: String(formData.get("guest_name") ?? ""),
        });

        if (result.error) {
          setError(result.error);
          return;
        }

        const count = result.uploaded ?? 1;
        if (result.pending) {
          setSuccess(
            count === 1
              ? "Photo submitted — an owner will approve it before it appears."
              : `${count} photos submitted for owner approval.`,
          );
        } else {
          setSuccess(
            count === 1
              ? "Photo posted to the gallery."
              : `${count} photos posted to the gallery.`,
          );
        }
        router.refresh();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Upload failed — try again.";
        setError(message);
      }
    });
  }

  return (
    <div className="stack">
      <div className="photo-grid">
        {ordered.length === 0 && (
          <p className="muted">No photos yet. First one on the rail wins.</p>
        )}
        {ordered.map((p) => {
          const addedBy = photoAddedBy(p);
          return (
          <figure key={p.id} className="photo-card">
            {p.public_url ? (
              <Image
                src={p.public_url}
                alt={p.caption ?? "Lionstar photo"}
                width={1200}
                height={900}
                className="photo-img"
                style={{ width: "100%", height: "auto" }}
                sizes="(max-width: 600px) 100vw, 220px"
                unoptimized
              />
            ) : (
              <div className="photo-placeholder">No preview</div>
            )}
            {(p.caption || addedBy || isOwner) && (
              <figcaption>
                <span>
                  {p.caption}
                  {addedBy ? (
                    <span className="muted">
                      {p.caption ? " · " : ""}
                      Taken by {addedBy}
                    </span>
                  ) : null}
                </span>
                {isOwner && (
                  <button
                    type="button"
                    className="btn-text"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await deletePhoto(p.id, p.storage_path);
                        router.refresh();
                      })
                    }
                  >
                    Delete
                  </button>
                )}
              </figcaption>
            )}
          </figure>
          );
        })}
      </div>

      <details className="photo-upload panel">
        <summary>
          {isOwner ? "Upload photos" : "Share photos"}
        </summary>
        <form
          className="stack-form"
          style={{ marginTop: "1rem" }}
          action={onSubmit}
        >
          {!isOwner && (
            <p className="muted" style={{ margin: 0 }}>
              Guest uploads need owner approval before they show in the
              gallery. You can select multiple images.
            </p>
          )}
          {!isOwner && (
            <label>
              Your name (optional)
              <input name="guest_name" placeholder="Who took these?" />
            </label>
          )}
          <label>
            Images
            <input
              name="files"
              type="file"
              accept="image/*"
              multiple
              required
            />
          </label>
          <label>
            Caption (applied to all)
            <input name="caption" placeholder="Optional" />
          </label>
          {error && <p className="form-error">{error}</p>}
          {success && <p className="form-success">{success}</p>}
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending
              ? "Uploading…"
              : isOwner
                ? "Upload"
                : "Submit for approval"}
          </button>
        </form>
      </details>
    </div>
  );
}
