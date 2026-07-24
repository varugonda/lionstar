import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { photoAddedBy, type Photo } from "@/lib/types";

/** Repeat the set so the strip stays filled on wide screens. */
const MIN_TILES = 8;
const SECONDS_PER_TILE = 10;

export function HomePhotoRail({ photos }: { photos: Photo[] }) {
  const usable = photos.filter((p) => p.public_url);
  if (usable.length === 0) return null;

  const tiles: Photo[] = [];
  while (tiles.length < MIN_TILES) tiles.push(...usable);

  return (
    <section className="section home-photos">
      <div className="home-photos-header">
        <h2>From the rail</h2>
        <Link href="/photos" className="btn-text">
          Full gallery →
        </Link>
      </div>
      <div className="photo-rail">
        <ul
          className="photo-rail-track"
          style={
            {
              "--rail-duration": `${tiles.length * SECONDS_PER_TILE}s`,
            } as CSSProperties
          }
        >
          {/* The set is rendered twice so the scroll can loop seamlessly. */}
          {[...tiles, ...tiles].map((p, i) => {
            const addedBy = photoAddedBy(p);
            const caption = [
              p.caption,
              addedBy ? `Taken by ${addedBy}` : null,
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <li
                key={`${p.id}-${i}`}
                className="photo-rail-item"
                aria-hidden={i >= tiles.length}
              >
                <Image
                  src={p.public_url!}
                  alt={p.caption ?? "Lionstar photo"}
                  width={640}
                  height={480}
                  className="photo-rail-img"
                  unoptimized
                  priority={i < 3}
                />
                {caption && <p className="photo-rail-caption">{caption}</p>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
