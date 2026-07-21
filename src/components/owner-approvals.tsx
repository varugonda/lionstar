"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { approveGuest, denyGuest } from "@/lib/actions/guests";
import { prettyDate } from "@/lib/dates";
import type { GuestSignup } from "@/lib/types";

export function OwnerApprovals({ pending }: { pending: GuestSignup[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (pending.length === 0) {
    return <p className="muted">No pending guest requests.</p>;
  }

  return (
    <ul className="approval-list">
      {pending.map((g) => (
        <li key={g.id} className="panel approval-item">
          <div>
            <strong>{g.guest_name}</strong>
            <span className="muted"> · {prettyDate(g.event_date)}</span>
            {g.guest_email && <p className="muted">{g.guest_email}</p>}
            {g.notes && <p>{g.notes}</p>}
          </div>
          <div className="btn-row">
            <button
              type="button"
              className="btn-primary"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await approveGuest(g.id);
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
                  await denyGuest(g.id);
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
