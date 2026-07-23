"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addBanEntry, deleteBanEntry } from "@/lib/actions/ban";
import type { BanEntry } from "@/lib/types";

const severityLabel: Record<BanEntry["severity"], string> = {
  lifetime: "Lifetime ban",
  until_apology: "Until formal apology",
  probation: "Dock probation",
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function BanList({
  entries,
  isOwner,
}: {
  entries: BanEntry[];
  isOwner: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="stack">
      <ul className="ban-grid">
        {entries.map((e) => (
          <li key={e.id} className="ban-card">
            <div className="ban-mugshot">
              {e.public_url ? (
                <Image
                  src={e.public_url}
                  alt={`Evidence: ${e.name}`}
                  width={320}
                  height={400}
                  className="ban-mugshot-img"
                  unoptimized
                />
              ) : (
                <div className="ban-mugshot-placeholder" aria-hidden>
                  {initials(e.name) || "?"}
                </div>
              )}
            </div>
            <div className="ban-card-body">
              <div className="ban-severity">{severityLabel[e.severity]}</div>
              <h3>{e.name}</h3>
              <p>{e.reason}</p>
              {isOwner && (
                <button
                  type="button"
                  className="btn-text ban-pardon"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteBanEntry(e.id);
                      router.refresh();
                    })
                  }
                >
                  Pardon (remove)
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {isOwner && (
        <form
          className="stack-form panel"
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const result = await addBanEntry(fd);
              if (result.error) setError(result.error);
              else router.refresh();
            });
          }}
        >
          <h3>Add to the ledger</h3>
          <label>
            Name / alias
            <input name="name" required />
          </label>
          <label>
            Crime against seamanship
            <textarea name="reason" rows={3} required />
          </label>
          <label>
            Sentence
            <select name="severity" defaultValue="lifetime">
              <option value="lifetime">Lifetime ban</option>
              <option value="until_apology">Until formal apology</option>
              <option value="probation">Dock probation</option>
            </select>
          </label>
          <label>
            Mugshot / evidence (optional)
            <input name="image" type="file" accept="image/*" />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn-primary" disabled={pending}>
            Inscribe
          </button>
        </form>
      )}
    </div>
  );
}
