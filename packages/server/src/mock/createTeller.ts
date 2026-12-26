import { createWebhook } from "@priemskiyyy/dock/testing";
import type { MemoryStore } from "@priemskiyyy/relay/testing";

import type { AccessCalls } from "src/types/AccessCalls";
import type { Accident } from "src/types/internal/Accident";
import type { TestShop } from "src/types/internal/TestShop";
import { HOUR } from "src/utils/constants/time";

const OUTAGE = 6 * HOUR;

export const createTeller = ({
  shops,
  clock,
  calls,
  accident,
  run,
}: {
  shops: ReadonlyMap<string, TestShop>;
  clock: MemoryStore;
  calls: AccessCalls;
  accident: Accident | null;
  run: () => Promise<void>;
}) => {
  const count = { webhooks: 0 };

  const outage: { current: { shop: TestShop; end: number } | null } = {
    current: null,
  };

  const tell = async (name: string, owner: string): Promise<void> => {
    const shop = shops.get(name);

    if (shop === undefined) {
      return;
    }

    count.webhooks += 1;

    const number = count.webhooks;
    const now = await clock.now();
    const kind = accident?.at === number ? accident.kind : null;

    if (kind === "the shop is down for 6 hours") {
      shop.mock.status = "down";
      outage.current = { shop, end: now + OUTAGE };
    }

    if (shop.mock.webhooks === "get lost" || kind === "the webhook gets lost") {
      return;
    }

    const isTwice =
      shop.mock.webhooks === "come twice" || kind === "the webhook comes twice";

    const { sender, tell } = shop.real;

    const request = await createWebhook(sender, {
      ...tell(owner),
      id: `${shop.name}-${number}`,
      at: new Date(now),
    });

    for (const sent of isTwice ? [request.clone(), request] : [request]) {
      const response = await calls[shop.name]?.(sent);

      if (response?.status !== 200) {
        throw new Error(
          `The webhook of ${shop.name} was answered with ${response?.status}.`,
        );
      }
    }

    await run();
  };

  const recover = (): void => {
    if (outage.current === null) {
      return;
    }

    outage.current.shop.mock.status = "up";
    outage.current = null;
  };

  return {
    tell,
    recover,
    getRecovery: () => outage.current?.end ?? null,
    countWebhooks: () => count.webhooks,
  };
};
