"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { submitGuestSignup } from "@/lib/actions/guests";
import { GUEST_HARD_LIMIT, GUEST_SOFT_LIMIT } from "@/lib/config";
import { prettyDate } from "@/lib/dates";

type TuesdayOption = {
  date: string;
  skipperName: string | null;
  theme?: string | null;
  activeCount: number;
  approvedCount: number;
};

export function SignupForm({ tuesdays }: { tuesdays: TuesdayOption[] }) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [selected, setSelected] = useState(tuesdays[0]?.date ?? "");
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const current = tuesdays.find((t) => t.date === selected);
  const softWarn =
    current != null && current.approvedCount >= GUEST_SOFT_LIMIT;
  const full =
    current != null && current.activeCount >= GUEST_HARD_LIMIT;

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

  return (
    <form action={onSubmit} className="stack-form panel">
      <label>
        Tuesday race
        <select
          name="event_date"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          required
        >
          {tuesdays.map((t) => (
            <option key={t.date} value={t.date}>
              {prettyDate(t.date)}
              {t.theme ? ` · ${t.theme}` : ""}
              {t.skipperName ? ` · Skipper: ${t.skipperName}` : ""}
              {` · ${t.activeCount}/${GUEST_HARD_LIMIT} spots`}
            </option>
          ))}
        </select>
      </label>

      {softWarn && !full && (
        <p className="form-warn">
          Soft capacity reached ({GUEST_SOFT_LIMIT}+). The boat is getting
          cozy — owners may be selective.
        </p>
      )}
      {full && (
        <p className="form-error">
          This Tuesday is full (hard limit {GUEST_HARD_LIMIT}). Try another
          date.
        </p>
      )}

      <label>
        Your name
        <input name="guest_name" required disabled={full} />
      </label>
      <label>
        Email (optional)
        <input name="guest_email" type="email" disabled={full} />
      </label>
      <label>
        Phone (optional)
        <input name="guest_phone" type="tel" disabled={full} />
      </label>
      <label>
        Notes (optional)
        <textarea name="notes" rows={3} disabled={full} />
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
        disabled={pending || full}
      >
        {pending ? "Submitting…" : "Request a spot"}
      </button>
    </form>
  );
}
