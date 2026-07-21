import type { DuckDodgeEvent, Owner } from "@/lib/types";
import { toDateString } from "@/lib/dates";

export type SkipperTally = {
  ownerId: string;
  name: string;
  /** Past race nights where they were skipper */
  completed: number;
  /** Upcoming race nights currently assigned to them */
  upcoming: number;
  /** completed + upcoming */
  total: number;
};

export function tallySkippers(
  owners: Owner[],
  events: Pick<DuckDodgeEvent, "event_date" | "skipper_owner_id">[],
  today: string = toDateString(new Date()),
): SkipperTally[] {
  const tallies = new Map<string, SkipperTally>();
  for (const owner of owners) {
    tallies.set(owner.id, {
      ownerId: owner.id,
      name: owner.name,
      completed: 0,
      upcoming: 0,
      total: 0,
    });
  }

  for (const event of events) {
    if (!event.skipper_owner_id) continue;
    const row = tallies.get(event.skipper_owner_id);
    if (!row) continue;
    if (event.event_date < today) {
      row.completed += 1;
    } else {
      row.upcoming += 1;
    }
    row.total = row.completed + row.upcoming;
  }

  return [...tallies.values()].sort(
    (a, b) => b.completed - a.completed || a.name.localeCompare(b.name),
  );
}
