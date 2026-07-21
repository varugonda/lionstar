import type { Metadata } from "next";
import { BanList } from "@/components/ban-list";
import { getCurrentOwner } from "@/lib/actions/auth";
import { fetchBanList, isSupabaseConfigured } from "@/lib/data";

export const metadata: Metadata = { title: "Banned" };
export const dynamic = "force-dynamic";

export default async function BannedPage() {
  const configured = isSupabaseConfigured();
  const [owner, entries] = configured
    ? await Promise.all([getCurrentOwner(), fetchBanList()])
    : [null, []];

  return (
    <>
      <h1 className="page-title">The Ban Ledger</h1>
      <p className="lede">
        Crimes Against Seamanship — a mostly serious, somewhat satirical
        record of shoreside offenses. Appeal via formal apology and/or baked
        goods.
      </p>
      {!configured && (
        <div className="setup-banner">
          Connect Supabase to load the official ledger. Seed data includes a
          few legendary offenders.
        </div>
      )}
      <BanList entries={entries} isOwner={Boolean(owner)} />
    </>
  );
}
