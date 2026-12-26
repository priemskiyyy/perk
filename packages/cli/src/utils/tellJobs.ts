import type { Owner } from "@priemskiyyy/perk-server";

import type { App } from "src/types/App";

export const tellJobs = async (
  { jobs }: Pick<App, "jobs">,
  owner: Owner,
): Promise<string> => {
  if (jobs === null) {
    return "`changed` hears of it when your worker looks the next time, within a day. Export `jobs` from perk.config, and it hears at once.";
  }

  await jobs.look(owner);

  return "Your worker has the order to look, too. While it runs, `changed` hears at once what is new.";
};
