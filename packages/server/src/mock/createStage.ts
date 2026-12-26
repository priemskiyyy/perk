import { Relay } from "@priemskiyyy/relay";
import type { Duration } from "@priemskiyyy/relay";
import { memory as createClock } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";

import { createTeller } from "src/mock/createTeller";
import { createTestCustomer } from "src/mock/createTestCustomer";
import { createTestShops } from "src/mock/createTestShops";
import { getNextRenewal } from "src/mock/getNextRenewal";
import { replacePurchase } from "src/mock/replacePurchase";
import type { Change } from "src/types/Change";
import type { Accident } from "src/types/internal/Accident";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { LooseStage } from "src/types/internal/LooseStage";
import type { TestPerkOptions } from "src/types/TestPerkOptions";
import { toMilliseconds } from "src/utils/common/toMilliseconds";
import { memory } from "src/utils/memory";

export const createStage = (
  real: LooseServer,
  {
    options: { changed },
    accident,
  }: { options: TestPerkOptions; accident: Accident | null },
): LooseStage => {
  const clock = createClock();
  const { adapters, owners = ["user"] } = real.options;
  const shops = createTestShops(adapters);
  const changes: Change[] = [];
  const troubles: { adapter: string; error: unknown }[] = [];

  const perk = real.with({
    store: memory<MemoryTransaction>(),
    now: clock.now,
    adapters: Object.fromEntries(
      [...shops].map(([name, { mock }]) => [
        name,
        {
          ...mock.adapter,
          manage: async (owner: string) => `https://${name}.test/${owner}`,
        },
      ]),
    ),
    onTrouble: (trouble) => {
      troubles.push(trouble);
    },
  });

  const relay = new Relay({ store: clock, jobs: { perk: perk.jobs } });

  const worker = relay.worker(
    {
      perk: {
        changed: async (change, tools) => {
          changes.push(change);

          await changed?.(change, tools);
        },
      },
    },
    { onError: () => {} },
  );

  const run = async () => {
    await worker.drain();
  };

  const { tell, recover, getRecovery, countWebhooks } = createTeller({
    shops,
    clock,
    calls: relay.jobs.perk,
    accident,
    run,
  });

  const moveTo = async (time: number) => {
    const wait = Math.max(0, time - (await clock.now()));

    await clock.advanceTo(`${wait}ms`, () => worker.drain());
  };

  const advance = async (time: Duration) => {
    const end = (await clock.now()) + toMilliseconds(time);

    for (;;) {
      const next = getNextRenewal(shops);
      const recovery = getRecovery();

      if (
        recovery !== null &&
        recovery <= Math.min(end, next?.at ?? Number.POSITIVE_INFINITY)
      ) {
        await moveTo(recovery);
        recover();

        continue;
      }

      if (next === null || next.at > end) {
        break;
      }

      const { shop, owner, purchase, change } = next;

      await moveTo(next.at);

      const { customers } = shop.mock;
      const purchases = customers.get(owner) ?? [];

      customers.set(owner, replacePurchase(purchases, { purchase, change }));
      await tell(shop.name, owner);
    }

    await moveTo(end);
  };

  return {
    perk,
    jobs: relay.jobs.perk,
    adapters: Object.fromEntries(
      [...shops].map(([name, { mock }]) => [name, mock]),
    ),
    changes,
    troubles,
    customer: (who, ...others) => {
      const owner =
        typeof who === "string" ? { type: owners[0], id: who } : who;

      return createTestCustomer(
        {
          now: clock.now,
          shops: new Map(
            [...shops].map(([name, { mock }]) => [name, mock.customers]),
          ),
          tell,
        },
        { owner, owners, handle: perk.for(owner, ...others) },
      );
    },
    getStory: () => changes.map(({ plan, kind }) => `${plan} ${kind}`),
    countWebhooks,
    advance,
    run,
    now: async () => new Date(await clock.now()),
  };
};
