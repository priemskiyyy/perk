import type { LumenPerk } from "examples/shared/lumen/types/LumenPerk";

declare module "@priemskiyyy/perk-svelte" {
  interface Register {
    perk: LumenPerk;
  }
}
