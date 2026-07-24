/** Single place to rename the boat later */
export const BOAT_NAME = "Lionstar";

/** Soft capacity for race night (guests + owners assumed aboard). */
export const GUEST_SOFT_LIMIT = 8;
/** Hard cap on guest signups (pending + approved); owners are not in this table. */
export const GUEST_HARD_LIMIT = 10;

/** Owner display names */
export const OWNER_NAMES = ["Vamshi", "Doug", "Erik", "Logan"] as const;

/** Owners counted toward soft capacity every Duck Dodge week. */
export const OWNER_COUNT = OWNER_NAMES.length;

/** Soft headcount: approved guests plus owners expected each week. */
export function softOccupancy(approvedGuests: number): number {
  return approvedGuests + OWNER_COUNT;
}
