"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { submitGuestSignup } from "@/lib/actions/guests";
import {
  GUEST_HARD_LIMIT,
  GUEST_SOFT_LIMIT,
  OWNER_COUNT,
  softOccupancy,
} from "@/lib/config";
import { prettyDate } from "@/lib/dates";

type TuesdayOption = {
  date: string;
  skipperName: string | null;
  theme?: string | null;
  activeCount: number;
  approvedCount: number;
  ownersExpected?: number;
  signupOpen: boolean;
  opensOn: string;
};

export function SignupForm({
  tuesdays,
  initialDate,
}: {
  tuesdays: TuesdayOption[];
  initialDate?: string;
}) {
  const openTuesdays = useMemo(
    () => tuesdays.filter((t) => t.signupOpen),
    [tuesdays],
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [selected, setSelected] = useState(
    initialDate ?? openTuesdays[0]?.date ?? "",
  );
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const current = tuesdays.find((t) => t.date === selected);
  // Soft capacity includes owners still expected aboard (RSVP-aware).
  const softWarn =
    current != null &&
    softOccupancy(current.approvedCount, current.ownersExpected) >=
      GUEST_SOFT_LIMIT;
  const full =
    current != null && current.activeCount >= GUEST_HARD_LIMIT;
  const closed = current != null && !current.signupOpen;

  function onSubmit(formData: FormData) {
    setError(null);
    setSuccess(false);
    startTransition(async () => {
      const result = await submitGuestSignup(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setSuccess(true);
      router.refresh();
    });
  }

  if (tuesdays.length === 0) {
    return (
      <p className="muted">
        No upcoming Duck Dodge dates yet. Check back soon.
      </p>
    );
  }

  if (openTuesdays.length === 0) {
    const next = tuesdays[0];
    return (
      <div className="panel">
        <p className="muted" style={{ margin: 0 }}>
          Guest signup opens two weeks before each race. The next race is{" "}
          <strong>{prettyDate(next.date)}</strong>
          {next.theme ? ` (${next.theme})` : ""} — signup opens{" "}
          <strong>{prettyDate(next.opensOn)}</strong>.
        </p>
      </div>
    );
  }

  return (
    <form action={onSubmit} className="stack-form panel">
      <p className="muted" style={{ margin: 0 }}>
        Signup opens two weeks before each Tuesday race.
      </p>
      <label>
        Tuesday race
        <select
          name="event_date"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          required
        >
          {tuesdays.map((t) => (
            <option key={t.date} value={t.date} disabled={!t.signupOpen}>
              {prettyDate(t.date)}
              {t.theme ? ` · ${t.theme}` : ""}
              {t.skipperName ? ` · Skipper: ${t.skipperName}` : ""}
              {t.signupOpen
                ? ` · ${t.activeCount}/${GUEST_HARD_LIMIT} spots`
                : ` · Opens ${prettyDate(t.opensOn)}`}
            </option>
          ))}
        </select>
      </label>

      {closed && current && (
        <p className="form-warn">
          Signup for this race opens {prettyDate(current.opensOn)}.
        </p>
      )}

      {softWarn && !full && !closed && current && (
        <p className="form-warn">
          Soft capacity reached ({GUEST_SOFT_LIMIT}+, counting{" "}
          {current.ownersExpected ?? OWNER_COUNT} owners expected aboard).
          The boat is getting cozy — owners may be selective.
        </p>
      )}
      {full && !closed && (
        <p className="form-error">
          This Tuesday is full (hard limit {GUEST_HARD_LIMIT}). Try another
          date.
        </p>
      )}

      <label>
        Your name
        <input name="guest_name" required disabled={full || closed} />
      </label>
      <label>
        Phone (optional)
        <input name="guest_phone" type="tel" disabled={full || closed} />
      </label>
      <label>
        Notes (optional)
        <span className="muted" style={{ display: "block", fontWeight: 400 }}>
          Please bring a snack, drinks, or something to contribute to the boat.
        </span>
        <textarea name="notes" rows={3} disabled={full || closed} />
      </label>

      {error && <p className="form-error">{error}</p>}
      {success && (
        <p className="form-success">
          Request submitted — an owner will approve you before race day.
        </p>
      )}

      <button
        type="submit"
        className="btn-primary"
        disabled={pending || full || closed || !selected}
      >
        {pending ? "Submitting…" : "Request a spot"}
      </button>
    </form>
  );
}
