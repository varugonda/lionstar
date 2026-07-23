"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { approvePhoto, denyPhoto } from "@/lib/actions/photos";
import type { Photo } from "@/lib/types";

export function PhotoApprovals({ pending }: { pending: Photo[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (pending.length === 0) {
    return <p className="muted">No pending photo submissions.</p>;
  }

  return (
    <ul className="approval-list">
      {pending.map((p) => (
        <li key={p.id} className="panel approval-item">
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            {p.public_url ? (
              <Image
                src={p.public_url}
                alt={p.caption ?? "Pending photo"}
                width={160}
                height={120}
                className="photo-img"
                style={{
                  width: 160,
                  height: 120,
                  objectFit: "cover",
                  borderRadius: 8,
                }}
                unoptimized
              />
            ) : null}
            <div>
              <strong>{p.guest_name ?? "Guest"}</strong>
              {p.caption && <p style={{ margin: "0.35rem 0 0" }}>{p.caption}</p>}
            </div>
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn-primary"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await approvePhoto(p.id);
                  router.refresh();
                })
              }
            >
              Approve
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await denyPhoto(p.id);
                  router.refresh();
                })
              }
            >
              Deny
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
