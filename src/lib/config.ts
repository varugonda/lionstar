/** Single place to rename the boat later */
export const BOAT_NAME = "Lionstar";

/**
 * Soft capacity for race night — occupied seats (approved guests + owners
 * marked going). Pending guest requests do not occupy a seat.
 */
export const GUEST_SOFT_LIMIT = 8;
/** Hard cap on occupied seats (approved guests + owners marked going). */
export const GUEST_HARD_LIMIT = 10;

/** Owner display names */
export const OWNER_NAMES = ["Vamshi", "Doug", "Erik", "Logan"] as const;

export const OWNER_COUNT = OWNER_NAMES.length;

/**
 * Occupied seats: approved guests plus owners who RSVP'd going.
 * Pending guest requests and undecided / not-going owners do not count.
 */
export function occupiedCapacity(
  approvedGuests: number,
  ownersGoing: number,
): number {
  return Math.max(0, approvedGuests) + Math.max(0, ownersGoing);
}
