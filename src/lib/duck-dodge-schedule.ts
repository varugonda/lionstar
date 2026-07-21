/**
 * Official Duck Dodge 2026 themes from
 * https://www.duckdodge.org/schedule.html
 * (Google Doc embed on that page)
 */
export type ScheduleEntry = {
  date: string; // yyyy-MM-dd
  theme: string;
  /** Race night with guest signup (typically Tuesday) */
  isRace: boolean;
};

export const DUCK_DODGE_SCHEDULE_2026: ScheduleEntry[] = [
  {
    date: "2026-04-28",
    theme: "🦆 IntroDUCKtions (Kick Off Party) 🍺",
    isRace: false,
  },
  {
    date: "2026-05-05",
    theme: "$$ Cinco de Aprecio al Comité $$",
    isRace: true,
  },
  { date: "2026-05-12", theme: "🥱 Sleepover 😴", isRace: true },
  { date: "2026-05-19", theme: "🌕 Goth Night 🦇", isRace: true },
  { date: "2026-05-26", theme: "🧑‍🚀 Space Night 👽", isRace: true },
  { date: "2026-06-02", theme: "👒 Derby Night 🐴", isRace: true },
  { date: "2026-06-09", theme: "🦆 Ducks 🦆", isRace: true },
  { date: "2026-06-16", theme: "💃 Barbie Night 👠🧜", isRace: true },
  { date: "2026-06-23", theme: "»»»»≡ PRIDE ≡", isRace: true },
  {
    date: "2026-06-30",
    theme: "🎉 Red White and Blue 🎉",
    isRace: true,
  },
  {
    date: "2026-07-07",
    theme: "👺 Masquerade Ball 🎭",
    isRace: true,
  },
  { date: "2026-07-14", theme: "⚔️🛡️ Ren Faire 🍗👑", isRace: true },
  {
    date: "2026-07-21",
    theme: "🐡🦑 Sea Creatures 🦈🐙",
    isRace: true,
  },
  {
    date: "2026-07-28",
    theme: "🌴🌅 Tropical Night 🍍🏝️🧜‍♀️",
    isRace: true,
  },
  {
    date: "2026-08-04",
    theme: "🦹💀 Summerween (Halloween in July) 🎃🧟",
    isRace: true,
  },
  { date: "2026-08-11", theme: "🏴‍☠️ Pirate Night 🏴‍☠️", isRace: true },
  {
    date: "2026-08-18",
    theme: "⛵ Skipper's Choice ⛵",
    isRace: true,
  },
  { date: "2026-08-25", theme: "💡 LED Night 🌟", isRace: true },
  {
    date: "2026-09-01",
    theme: "🥂 Committee Re-Appreciation 🙌",
    isRace: true,
  },
  { date: "2026-09-26", theme: "🥃 Rum Run 🥃", isRace: false },
];

const themeByDate = new Map(
  DUCK_DODGE_SCHEDULE_2026.map((e) => [e.date, e]),
);

export function getScheduleEntry(date: string): ScheduleEntry | undefined {
  return themeByDate.get(date);
}

export function getThemeForDate(date: string): string | null {
  return themeByDate.get(date)?.theme ?? null;
}

export function isDuckDodgeDay(date: string): boolean {
  return themeByDate.has(date);
}

/** Inclusive local-date range overlap check against Duck Dodge days. */
export function bookingOverlapsDuckDodge(
  startAt: string | Date,
  endAt: string | Date,
): { blocked: true; date: string; theme: string } | { blocked: false } {
  const start = typeof startAt === "string" ? new Date(startAt) : startAt;
  const end = typeof endAt === "string" ? new Date(endAt) : endAt;

  const cursor = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  // If end is exactly midnight, the prior day is the last occupied day
  if (
    end.getHours() === 0 &&
    end.getMinutes() === 0 &&
    end.getSeconds() === 0 &&
    end.getMilliseconds() === 0 &&
    end > start
  ) {
    last.setDate(last.getDate() - 1);
  }

  while (cursor <= last) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, "0");
    const d = String(cursor.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${d}`;
    const entry = themeByDate.get(dateStr);
    if (entry) {
      return { blocked: true, date: dateStr, theme: entry.theme };
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return { blocked: false };
}
