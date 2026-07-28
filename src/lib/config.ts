/** Single place to rename the boat later */
export const BOAT_NAME = "Lionstar";

/** Soft capacity for race night (guests + owners expected aboard). */
export const GUEST_SOFT_LIMIT = 8;
/** Hard cap on guest signups (pending + approved); owners are not in this table. */
export const GUEST_HARD_LIMIT = 10;

/** Owner display names */
export const OWNER_NAMES = ["Vamshi", "Doug", "Erik", "Logan"] as const;

/** Owners counted toward soft capacity when RSVPs are unknown. */
export const OWNER_COUNT = OWNER_NAMES.length;

/**
 * Soft headcount: approved guests plus owners still expected aboard.
 * Pass `ownersExpected` when RSVPs are known (typically all owners minus
 * those marked not going); otherwise defaults to all co-owners.
 */
export function softOccupancy(
  approvedGuests: number,
  ownersExpected: number = OWNER_COUNT,
): number {
  return approvedGuests + Math.max(0, ownersExpected);
}
