import Link from "next/link";
import { BOAT_NAME } from "@/lib/config";

const links = [
  { href: "/", label: "Home" },
  { href: "/calendar", label: "Calendar" },
  { href: "/duck-dodge", label: "Duck Dodge" },
  { href: "/signup", label: "Sign up" },
  { href: "/banned", label: "Banned" },
  { href: "/photos", label: "Photos" },
  { href: "/owners", label: "Owners" },
];

export function Nav({ ownerName }: { ownerName?: string | null }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand">
          {BOAT_NAME}
        </Link>
        <nav className="nav-links" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="nav-link">
              {l.label}
            </Link>
          ))}
          {ownerName ? (
            <span className="nav-owner">Ahoy, {ownerName}</span>
          ) : (
            <Link href="/login" className="nav-link nav-login">
              Owner login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
