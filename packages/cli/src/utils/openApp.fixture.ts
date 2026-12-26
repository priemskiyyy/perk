import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { entitlement, limit } from "@priemskiyyy/perk";
import { memory, PerkServer } from "@priemskiyyy/perk-server";
import type { Owner } from "@priemskiyyy/perk-server";
import { createMockAdapter } from "@priemskiyyy/perk-server/mock";
import { createPlayground } from "@priemskiyyy/perk-server/play";
import { onTestFinished } from "vitest";

import { runCli } from "src/utils/runCli";

const createFile = () => {
  const folder = mkdtempSync(path.join(tmpdir(), "perk-cli-"));

  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });

  return path.join(folder, "shops.json");
};

export const createPerk = () =>
  new PerkServer({
    schema: {
      allQuotes: entitlement(),
      export: entitlement(),
      widgets: limit(),
    },
    plans: {
      free: { allQuotes: false, export: false, widgets: 1 },
      premium: { allQuotes: true, widgets: 5 },
      studio: { includes: ["premium"], export: true, widgets: "unlimited" },
    },
    store: memory(),
    owners: ["user", "team"],
    adapters: {
      phone: createMockAdapter({ plans: { premium: "pro", studio: null } })
        .adapter,
      web: createMockAdapter({ plans: { premium: "month", studio: "studio" } })
        .adapter,
    },
  });

export const openApp = () => {
  const webhooks: string[] = [];
  const looks: Owner[] = [];
  const configs: (string | null)[] = [];

  const playground = createPlayground(createPerk(), {
    file: createFile(),
    fetch: async (input) => {
      webhooks.push(new URL(new Request(input).url).pathname);

      return new Response();
    },
  });

  const { perk } = playground;

  const jobs = {
    look: async (owner: Owner) => {
      looks.push(owner);

      return [];
    },
  };

  const run = async (line: string, config: object = {}) => {
    const said: string[] = [];
    const complained: string[] = [];

    const code = await runCli(line === "" ? [] : line.split(" "), {
      say: (text) => said.push(text),
      complain: (text) => complained.push(text),
      load: async (name) => {
        configs.push(name);

        return { perk, jobs, playground, ...config };
      },
    });

    return { code, said: said.join("\n"), complained: complained.join("\n") };
  };

  return { perk, run, webhooks, looks, configs };
};
