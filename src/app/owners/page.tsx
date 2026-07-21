import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/change-password-form";
import { LogoutButton } from "@/components/logout-button";
import { OwnerApprovals } from "@/components/owner-approvals";
import { PhotoApprovals } from "@/components/photo-approvals";
import { SkipperAssignPanel } from "@/components/skipper-assign";
import { getCurrentOwner } from "@/lib/actions/auth";
import {
  fetchAllDuckDodgeEvents,
  fetchDuckDodgeEvents,
  fetchOwners,
  fetchPendingGuests,
  fetchPendingPhotos,
  isSupabaseConfigured,
} from "@/lib/data";
import { tallySkippers } from "@/lib/skipper-stats";

export const metadata: Metadata = { title: "Owners" };
export const dynamic = "force-dynamic";

export default async function OwnersPage() {
  const configured = isSupabaseConfigured();
  const owner = configured ? await getCurrentOwner() : null;

  if (!owner) {
    return (
      <>
        <h1 className="page-title">Owners</h1>
        <p className="lede">You need to be signed in as an owner.</p>
      </>
    );
  }

  const [pending, pendingPhotos, upcomingEvents, allEvents, owners] =
    await Promise.all([
      fetchPendingGuests(),
      fetchPendingPhotos(),
      fetchDuckDodgeEvents(),
      fetchAllDuckDodgeEvents(),
      fetchOwners(),
    ]);

  const canAssign = owner.name.toLowerCase() === "vamshi";
  const tallies = tallySkippers(owners, allEvents);

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <div>
          <h1 className="page-title">Owner console</h1>
          <p className="lede" style={{ marginBottom: 0 }}>
            Welcome, {owner.name}. Approve guests, photos, and manage Duck
            Dodge.
          </p>
        </div>
        <LogoutButton />
      </div>

      <section className="section">
        <h2>Pending guest approvals</h2>
        <OwnerApprovals pending={pending} />
      </section>

      <section className="section">
        <h2>Pending photo approvals</h2>
        <PhotoApprovals pending={pendingPhotos} />
      </section>

      <section className="section">
        <h2>Duck Dodge skippers</h2>
        <p className="lede">
          Counts are past race nights with that owner as skipper. Upcoming
          assignments are shown separately.
        </p>
        <SkipperAssignPanel
          events={upcomingEvents}
          owners={owners}
          tallies={tallies}
          canAssign={canAssign}
        />
      </section>

      <section className="section">
        <h2>Account</h2>
        <p className="lede">Update the password for {owner.email}.</p>
        <ChangePasswordForm />
      </section>
    </>
  );
}
