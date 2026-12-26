import type { MockServerAdapter } from "src/types/MockServerAdapter";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";

export type TestShop = {
  readonly name: string;
  readonly mock: MockServerAdapter;
  readonly real: ServerEntitlementAdapter;
};
