"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { assignSkipper, syncDuckDodgeSchedule } from "@/lib/actions/skipper";
import { prettyDate, toDateString } from "@/lib/dates";
import type { SkipperTally } from "@/lib/skipper-stats";
import type { DuckDodgeEvent, Owner } from "@/lib/types";

type Props = {
  events: DuckDodgeEvent[];
  owners: Owner[];
  tallies: SkipperTally[];
  canAssign: boolean;
};

export function SkipperAssignPanel({
  events,
  owners,
  tallies,
  canAssign,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const tallyById = new Map(tallies.map((t) => [t.ownerId, t]));
  const today = toDateString(new Date());

  const { upcoming, past } = useMemo(() => {
    const up: DuckDodgeEvent[] = [];
    const pa: DuckDodgeEvent[] = [];
    for (const e of events) {
      if (e.event_date < today) pa.push(e);
      else up.push(e);
    }
    // Past races newest-first so recent nights are easy to correct.
    pa.reverse();
    return { upcoming: up, past: pa };
  }, [events, today]);

  function renderEventRow(e: DuckDodgeEvent) {
    return (
      <li key={e.id} className="panel approval-item">
        <div>
          <strong>{prettyDate(e.event_date)}</strong>
          {e.theme && <p style={{ margin: "0.25rem 0" }}>{e.theme}</p>}
          <p className="muted">Skipper: {e.owners?.name ?? "Unassigned"}</p>
        </div>
        {canAssign ? (
          <label className="skipper-select">
            Assign
            <select
              disabled={pending}
              value={e.skipper_owner_id ?? ""}
              onChange={(ev) => {
                const value = ev.target.value || null;
                startTransition(async () => {
                  setError(null);
                  const result = await assignSkipper(e.event_date, value);
                  if (result.error) setError(result.error);
                  router.refresh();
                });
              }}
            >
              <option value="">Unassigned</option>
              {owners.map((o) => {
                const t = tallyById.get(o.id);
                const label = t
                  ? `${o.name} (${t.completed} done${
                      t.upcoming ? `, ${t.upcoming} up` : ""
                    })`
                  : o.name;
                return (
                  <option key={o.id} value={o.id}>
                    {label}
                  </option>
                );
              })}
            </select>
          </label>
        ) : null}
      </li>
    );
  }

  return (
    <div className="stack">
      <div className="stats-row" aria-label="Skipper counts">
        {tallies.map((t) => (
          <div key={t.ownerId} className="stat-chip">
            <span>{t.name}</span>
            <strong>{t.completed}</strong>
            <span className="muted">
              skippered
              {t.upcoming > 0 ? ` · ${t.upcoming} upcoming` : ""}
            </span>
          </div>
        ))}
      </div>

      <div className="btn-row">
        <button
          type="button"
          className="btn-ghost"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              const result = await syncDuckDodgeSchedule();
              if (result.error) setError(result.error);
              router.refresh();
            })
          }
        >
          Sync Duck Dodge schedule
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}

      {!canAssign && (
        <p className="muted">
          You can sync the official schedule themes from this account.
        </p>
      )}

      <h3 style={{ margin: "0.5rem 0 0", fontSize: "1.05rem" }}>Upcoming</h3>
      <ul className="approval-list">
        {upcoming.length === 0 && (
          <li className="panel muted">
            No upcoming events yet — sync the schedule to load race dates.
          </li>
        )}
        {upcoming.map(renderEventRow)}
      </ul>

      {canAssign && (
        <>
          <h3 style={{ margin: "0.5rem 0 0", fontSize: "1.05rem" }}>
            Past races
          </h3>
          <p className="muted" style={{ margin: 0 }}>
            Correct captains on earlier nights — counts update when you save.
          </p>
          <ul className="approval-list">
            {past.length === 0 && (
              <li className="panel muted">No past races on record yet.</li>
            )}
            {past.map(renderEventRow)}
          </ul>
        </>
      )}
    </div>
  );
}
