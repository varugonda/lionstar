import Link from "next/link";
import { BOAT_NAME } from "@/lib/config";

export default function OfflinePage() {
  return (
    <>
      <h1 className="page-title">You&apos;re offline</h1>
      <p className="lede">
        {BOAT_NAME} needs a connection to load live calendar and signup data.
        Cached pages may still work.
      </p>
      <Link href="/" className="btn-primary">
        Try home
      </Link>
    </>
  );
}
