import type { PartOrder } from "@priemskiyyy/relay";

import { OWNER_TOPIC } from "src/utils/constants/topic";

export const createLookOrder = (source: string, owner: string): PartOrder => {
  const place = `${source}.${OWNER_TOPIC}:${owner}`;

  return {
    job: "follow",
    input: { sender: source, topic: OWNER_TOPIC, id: owner },
    key: place,
    until: "started",
    lane: place,
  };
};
