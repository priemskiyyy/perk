import type { AccessCalls } from "src/types/AccessCalls";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owners } from "src/types/Owners";

export const readSnapshot = async ({
  perk,
  jobs,
  owners,
  mode,
}: {
  perk: Pick<LooseServer, "for">;
  jobs: Pick<AccessCalls, "look">;
  owners: Owners;
  mode: string | null | undefined;
}) => {
  if (mode !== "refresh") {
    return perk.for(...owners).snapshot({ mode: "normal" });
  }

  const snapshot = await perk.for(...owners).snapshot({ mode });

  await Promise.all(owners.map((owner) => jobs.look(owner)));

  return snapshot;
};
