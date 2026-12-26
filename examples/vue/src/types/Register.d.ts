import type { LumenPerk } from "examples/shared/lumen/types/LumenPerk";

declare module "@priemskiyyy/perk-vue" {
  interface Register {
    perk: LumenPerk;
  }
}
