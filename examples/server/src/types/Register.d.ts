import type { perk } from "src/page/perk";

declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}
