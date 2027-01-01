/** Providers book a renewal around the expiry, so Perk reads this long after it. Each later pause is as long as the time since then. */
export const OVERDUE_PAUSE = 5_000;

/** How long after a `recheckAt` Perk keeps asking for a newer answer. */
export const OVERDUE_LIMIT = 60 * 60 * 1_000;
