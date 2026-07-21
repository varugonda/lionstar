import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { BOAT_NAME } from "@/lib/config";
import { isSupabaseConfigured } from "@/lib/data";

export const metadata: Metadata = { title: "Owner login" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next || "/owners";

  return (
    <>
      <h1 className="page-title">Owner login</h1>
      <p className="lede">
        Sign in to manage {BOAT_NAME} bookings, guest approvals, and (for
        Vamshi) Duck Dodge skippers.
      </p>
      {!isSupabaseConfigured() && (
        <div className="setup-banner">
          Add Supabase credentials to <code>.env.local</code> before signing
          in.
        </div>
      )}
      <LoginForm next={next} />
    </>
  );
}
