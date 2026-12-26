import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { HttpSnapshot } from "src/types/HttpSnapshot";

export type Remembered<TEntitlement extends HttpEntitlement> = {
  at: number;
  keys: readonly string[];
  snapshot: HttpSnapshot<TEntitlement>;
};
