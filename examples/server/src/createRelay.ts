import { Relay } from "@priemskiyyy/relay";
import type { RelayStore } from "@priemskiyyy/relay";

import type { LumenPerk } from "src/types/LumenPerk";

export const createRelay = <TTransaction>({
  perk,
  store,
}: {
  perk: LumenPerk<TTransaction>;
  store: RelayStore<TTransaction>;
}) => new Relay({ store, jobs: { perk: perk.jobs } });
