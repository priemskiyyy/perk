import type { AccessCalls } from "src/types/AccessCalls";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owners } from "src/types/Owners";

export type WebContext = {
  readonly perk: Pick<LooseServer, "for" | "options">;
  readonly jobs: AccessCalls;
  readonly owners: (request: Request) => Owners | null | Promise<Owners | null>;
};
