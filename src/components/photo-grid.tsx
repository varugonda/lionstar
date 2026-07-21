"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePhoto, uploadPhoto } from "@/lib/actions/photos";
import type { Photo } from "@/lib/types";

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

  return (
    <div className="stack">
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
                width={1200}
                height={900}
                className="photo-img"
                unoptimized
              />
            ) : (
              <div className="photo-placeholder">No preview</div>
            )}
            {(p.caption || p.guest_name || isOwner) && (
              <figcaption>
                <span>
                  {p.caption}
                  {p.guest_name ? (
                    <span className="muted">
                      {p.caption ? " · " : ""}
                      {p.guest_name}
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
        ))}
      </div>

      <details className="photo-upload panel">
        <summary>
          {isOwner ? "Upload photos" : "Share photos"}
        </summary>
        <form
          className="stack-form"
          style={{ marginTop: "1rem" }}
          action={(fd) => {
            setError(null);
            setSuccess(null);
            startTransition(async () => {
              const result = await uploadPhoto(fd);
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
            });
          }}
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
