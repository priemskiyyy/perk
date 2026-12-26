import { web } from "@priemskiyyy/perk-server/web";

import type { LumenPerk } from "src/types/LumenPerk";
import type { LumenRelay } from "src/types/LumenRelay";

export const createWebApi = <TTransaction>({
  perk,
  relay,
  getUser,
}: {
  perk: LumenPerk<TTransaction>;
  relay: LumenRelay<TTransaction>;
  getUser: (request: Request) => Promise<string | null>;
}) => {
  const { handle, need } = web({
    perk,
    jobs: relay.jobs.perk,
    owners: async (request) => {
      const user = await getUser(request);

      return user === null ? null : [{ type: "user", id: user }];
    },
  });

  const exportPhoto = async (request: Request) => {
    const no = await need(request, "hdExport");

    if (no !== null) {
      return no;
    }

    return Response.json({ width: 6_000 });
  };

  return { handle, exportPhoto };
};
