"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePhoto, uploadPhoto } from "@/lib/actions/photos";
import type { Photo } from "@/lib/types";

export function PhotoGrid({
  photos,
  canUpload,
}: {
  photos: Photo[];
  canUpload: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="stack">
      {canUpload && (
        <form
          className="stack-form panel"
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const result = await uploadPhoto(fd);
              if (result.error) setError(result.error);
              else router.refresh();
            });
          }}
        >
          <h3>Upload a photo</h3>
          <label>
            Image
            <input name="file" type="file" accept="image/*" required />
          </label>
          <label>
            Caption
            <input name="caption" placeholder="Optional" />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? "Uploading…" : "Upload"}
          </button>
        </form>
      )}

      <div className="photo-grid">
        {photos.length === 0 && (
          <p className="muted">No photos yet. First one on the rail wins.</p>
        )}
        {photos.map((p) => (
          <figure key={p.id} className="photo-card">
            {p.public_url ? (
              <Image
                src={p.public_url}
                alt={p.caption ?? "Lionstar photo"}
                width={600}
                height={400}
                className="photo-img"
                unoptimized
              />
            ) : (
              <div className="photo-placeholder">No preview</div>
            )}
            {p.caption && <figcaption>{p.caption}</figcaption>}
            {canUpload && (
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
          </figure>
        ))}
      </div>
    </div>
  );
}
