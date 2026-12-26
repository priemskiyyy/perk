import { createEntitlementBackend } from "examples/shared/lumen/backend/createEntitlementBackend";
import { INITIAL_ACCOUNT } from "examples/shared/lumen/constants/accounts";
import { createLumenRuntime } from "examples/shared/lumen/runtime/createLumenRuntime";
import type { TextStorage } from "examples/shared/lumen/types/TextStorage";
import { readKeptSession } from "examples/shared/lumen/utils/readKeptSession";

type StartLumenOptions = {
  latency: number;
  kept?: { session: TextStorage; memory: TextStorage };
};

export const startLumen = ({ latency, kept }: StartLumenOptions) => {
  const session = kept === undefined ? null : readKeptSession(kept.session);
  const account = session === null ? INITIAL_ACCOUNT : session.account;

  const backend = createEntitlementBackend({
    latency,
    ...(kept === undefined ? {} : { storage: kept.session }),
  });

  const runtime = createLumenRuntime({
    backend,
    ...(kept === undefined ? {} : { memory: kept.memory }),
  });

  runtime.start(account);

  return { account, backend, runtime };
};
