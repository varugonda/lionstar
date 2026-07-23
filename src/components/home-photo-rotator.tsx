"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { photoAddedBy, type Photo } from "@/lib/types";

export function HomePhotoRotator({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState(0);
  const usable = photos.filter((p) => p.public_url);

  useEffect(() => {
    if (usable.length < 2) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % usable.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [usable.length]);

  if (usable.length === 0) return null;

  const current = usable[index % usable.length];

  return (
    <section className="section home-photos">
      <div className="home-photos-header">
        <h2>From the rail</h2>
        <Link href="/photos" className="btn-text">
          Full gallery →
        </Link>
      </div>
      <div className="home-photo-stage">
        {usable.map((p, i) => {
          const addedBy = photoAddedBy(p);
          return (
          <div
            key={p.id}
            className={`home-photo-slide${i === index % usable.length ? " active" : ""}`}
            aria-hidden={i !== index % usable.length}
          >
            {p.public_url && (
              <Image
                src={p.public_url}
                alt={p.caption ?? "Lionstar photo"}
                width={1400}
                height={1000}
                className="home-photo-img"
                unoptimized
                priority={i === 0}
              />
            )}
            {(p.caption || addedBy) && (
              <p className="home-photo-caption">
                {p.caption}
                {addedBy
                  ? `${p.caption ? " · " : ""}Taken by ${addedBy}`
                  : ""}
              </p>
            )}
          </div>
          );
        })}
      </div>
      {usable.length > 1 && (
        <div className="home-photo-dots" role="tablist" aria-label="Photos">
          {usable.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={`home-photo-dot${i === index % usable.length ? " active" : ""}`}
              aria-label={`Show photo ${i + 1}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
      {/* keep current in sync for caption accessibility */}
      <span className="sr-only">{current.caption}</span>
    </section>
  );
}
