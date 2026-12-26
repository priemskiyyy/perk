import type { App } from "src/types/App";
import { CommandError } from "src/utils/CommandError";
import { hasFunction } from "src/utils/hasFunction";

const isPerk = (value: unknown): value is App["perk"] =>
  hasFunction(value, "for") && hasFunction(value, "with") && "options" in value;

const isJobs = (value: unknown): value is NonNullable<App["jobs"]> =>
  hasFunction(value, "look");

const isPlayground = (
  value: unknown,
): value is NonNullable<App["playground"]> =>
  hasFunction(value, "customer") && "perk" in value && isPerk(value.perk);

export const readApp = (config: object): App => {
  const perk: unknown = Reflect.get(config, "perk");
  const jobs: unknown = Reflect.get(config, "jobs") ?? null;
  const playground: unknown = Reflect.get(config, "playground") ?? null;

  if (!isPerk(perk)) {
    throw new CommandError(
      "perk.config exports no `perk`. It is the PerkServer that your app uses.",
    );
  }

  if (jobs !== null && !isJobs(jobs)) {
    throw new CommandError(
      "`jobs` in perk.config are not the calls of Relay. Write: export const { perk: jobs } = relay.jobs;",
    );
  }

  if (playground !== null && !isPlayground(playground)) {
    throw new CommandError(
      "`playground` in perk.config does not come from createPlayground().",
    );
  }

  return { perk, jobs, playground };
};
