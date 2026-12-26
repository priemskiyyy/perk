import { createWebhook } from "@priemskiyyy/dock/testing";
import { randomUUID } from "node:crypto";

import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";

const SAVED =
  "It is saved all the same, and your server finds it when it looks the next time.";

export const sendWebhook = async (
  { sender, tell }: ServerEntitlementAdapter,
  {
    url,
    owner,
    fetch,
  }: { url: string; owner: string; fetch: typeof globalThis.fetch },
): Promise<void> => {
  const request = await createWebhook(sender, {
    ...tell(owner),
    url,
    id: randomUUID(),
    at: new Date(),
  });

  const response = await fetch(request, { redirect: "manual" }).catch(
    (error: unknown) => {
      throw new Error(
        `Nobody answers at ${url}. Does your server run? ${SAVED}`,
        {
          cause: error,
        },
      );
    },
  );

  if (!response.ok) {
    throw new Error(
      `Your server answered the webhook at ${url} with ${response.status}. ${SAVED}`,
    );
  }
};
