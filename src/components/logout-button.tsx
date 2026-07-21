"use client";

import { useRouter } from "next/navigation";
import { logout } from "@/lib/actions/auth";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="btn-ghost"
      onClick={async () => {
        await logout();
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
