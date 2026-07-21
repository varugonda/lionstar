"use client";

import { useRef, useState, useTransition } from "react";
import { changePassword } from "@/lib/actions/auth";

export function ChangePasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      className="stack-form panel"
      action={(fd) => {
        setError(null);
        setSuccess(false);
        startTransition(async () => {
          const result = await changePassword(fd);
          if (result.error) {
            setError(result.error);
            return;
          }
          setSuccess(true);
          formRef.current?.reset();
        });
      }}
    >
      <h3 style={{ margin: 0, fontFamily: "var(--font-display)" }}>
        Change password
      </h3>
      <label>
        Current password
        <input
          name="current_password"
          type="password"
          required
          autoComplete="current-password"
        />
      </label>
      <label>
        New password
        <input
          name="new_password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </label>
      <label>
        Confirm new password
        <input
          name="confirm_password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
        />
      </label>
      {error && <p className="form-error">{error}</p>}
      {success && (
        <p className="form-success">Password updated successfully.</p>
      )}
      <button type="submit" className="btn-primary" disabled={pending}>
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
