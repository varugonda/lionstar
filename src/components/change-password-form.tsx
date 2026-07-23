"use client";

import { useRef, useState, useTransition } from "react";
import { changePassword } from "@/lib/actions/auth";

export function ChangePasswordForm({ email }: { email?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <details className="collapse-panel panel">
      <summary>Change password</summary>
      <form
        ref={formRef}
        className="stack-form"
        style={{ marginTop: "1rem" }}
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
        {email && (
          <p className="muted" style={{ margin: 0 }}>
            Update the password for {email}.
          </p>
        )}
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
    </details>
  );
}
