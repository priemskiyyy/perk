import type { AdapterIdentity } from "@priemskiyyy/perk";

export const ANONYMOUS_IDENTITY = Object.freeze({
  id: null,
  key: "stigg:no-customer",
}) satisfies AdapterIdentity;
