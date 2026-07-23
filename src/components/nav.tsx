"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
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
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    const onResize = () => {
      if (window.matchMedia("(min-width: 721px)").matches) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <header className="site-header" ref={rootRef}>
      <div className="site-header-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          {BOAT_NAME}
        </Link>

        <button
          type="button"
          className="nav-menu-toggle"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="nav-menu-toggle-bars" aria-hidden />
          Menu
        </button>

        <nav
          id={menuId}
          className={`nav-links${open ? " is-open" : ""}`}
          aria-label="Main"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="nav-link"
              onClick={() => setOpen(false)}
            >
              {l.label}
            </Link>
          ))}
          {ownerName ? (
            <span className="nav-owner">Ahoy, {ownerName}</span>
          ) : (
            <Link
              href="/login"
              className="nav-link nav-login"
              onClick={() => setOpen(false)}
            >
              Owner login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
