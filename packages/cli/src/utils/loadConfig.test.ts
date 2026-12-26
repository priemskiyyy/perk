import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, onTestFinished, test } from "vitest";

import { loadConfig } from "src/utils/loadConfig";

const createFolder = (files: Record<string, string>) => {
  const folder = mkdtempSync(path.join(tmpdir(), "perk-config-"));

  onTestFinished(() => {
    rmSync(folder, { recursive: true });
  });

  for (const [name, text] of Object.entries(files)) {
    writeFileSync(path.join(folder, name), text);
  }

  return folder;
};

describe("loadConfig", () => {
  test("takes perk.config of the folder, or the file that you name", async () => {
    const folder = createFolder({
      "perk.config.mjs": 'export const perk = "playground";',
      "real.mjs": 'export const perk = "real";',
    });

    expect(await loadConfig(folder, null)).toMatchObject({
      perk: "playground",
    });
    expect(await loadConfig(folder, "real.mjs")).toMatchObject({
      perk: "real",
    });
    expect(
      await loadConfig(tmpdir(), path.join(folder, "real.mjs")),
    ).toMatchObject({ perk: "real" });
  });

  test("a file that is not there is named", async () => {
    const folder = createFolder({
      "perk.config.mjs": 'export const perk = "playground";',
    });

    await expect(loadConfig(folder, "other.ts")).rejects.toThrow(
      `There is no other.ts in ${folder}.`,
    );
    await expect(loadConfig(createFolder({}), null)).rejects.toThrow(
      "There is no perk.config.ts",
    );
  });
});
