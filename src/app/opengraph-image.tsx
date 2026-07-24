import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BOAT_NAME } from "@/lib/config";

export const alt = BOAT_NAME;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  const logoData = await readFile(
    join(process.cwd(), "public/icons/icon-512.png"),
  );
  const logoSrc = `data:image/png;base64,${logoData.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 36,
          background:
            "linear-gradient(180deg, #0f2a40 0%, #0b1f33 48%, #071524 100%)",
          color: "#f3f6f8",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(900px 420px at 18% 12%, rgba(42,111,143,0.28), transparent 58%), radial-gradient(700px 360px at 88% 8%, rgba(196,163,90,0.18), transparent 52%)",
          }}
        />
        <img
          src={logoSrc}
          width={220}
          height={220}
          alt=""
          style={{
            borderRadius: 28,
            border: "1px solid rgba(196,163,90,0.45)",
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 96,
            fontWeight: 700,
            letterSpacing: "0.02em",
            color: "#c4a35a",
            lineHeight: 1,
          }}
        >
          {BOAT_NAME}
        </div>
      </div>
    ),
    { ...size },
  );
}
