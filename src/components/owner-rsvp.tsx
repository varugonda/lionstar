"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setOwnerRsvp } from "@/lib/actions/rsvp";
import type { Owner, OwnerRsvp, OwnerRsvpStatus } from "@/lib/types";

type Props = {
  eventDate: string;
  owners: Owner[];
  rsvps: OwnerRsvp[];
  currentOwnerId: string;
};

export function OwnerRsvpPanel({
  eventDate,
  owners,
  rsvps,
  currentOwnerId,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const mine = rsvps.find((r) => r.owner_id === currentOwnerId)?.status ?? null;
  const byOwner = new Map(rsvps.map((r) => [r.owner_id, r.status]));

  const going = owners.filter((o) => byOwner.get(o.id) === "going");
  const out = owners.filter((o) => byOwner.get(o.id) === "not_going");
  const undecided = owners.filter((o) => !byOwner.has(o.id));

  function choose(status: OwnerRsvpStatus | null) {
    setError(null);
    startTransition(async () => {
      const next = mine === status ? null : status;
      const result = await setOwnerRsvp(eventDate, next);
      if (result.error) setError(result.error);
      router.refresh();
    });
  }

  return (
    <div className="owner-rsvp">
      <p className="owner-rsvp-label">Your participation</p>
      <div className="owner-rsvp-actions">
        <button
          type="button"
          className={`btn-ghost owner-rsvp-btn${mine === "going" ? " is-selected is-going" : ""}`}
          disabled={pending}
          onClick={() => choose("going")}
        >
          Going
        </button>
        <button
          type="button"
          className={`btn-ghost owner-rsvp-btn${mine === "not_going" ? " is-selected is-out" : ""}`}
          disabled={pending}
          onClick={() => choose("not_going")}
        >
          Not going
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="owner-rsvp-roster muted">
        {going.length > 0 && (
          <p>
            <strong>Going:</strong> {going.map((o) => o.name).join(", ")}
          </p>
        )}
        {out.length > 0 && (
          <p>
            <strong>Out:</strong> {out.map((o) => o.name).join(", ")}
          </p>
        )}
        {undecided.length > 0 && (
          <p>
            <strong>Undecided:</strong>{" "}
            {undecided.map((o) => o.name).join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}
