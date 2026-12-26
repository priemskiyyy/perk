import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, onTestFinished, test } from "vitest";

const readText = (file: string) =>
  readFile(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8");

test("the command is there before anything is built, because pnpm links it when it installs", async () => {
  const { bin, files }: { bin: { perk: string }; files: string[] } = JSON.parse(
    await readText("package.json"),
  );

  expect(bin.perk).toBe("./bin/perk.js");
  expect(files).toContain("bin");
  expect(await readText(bin.perk)).toMatch(/^#!\/usr\/bin\/env node\n/);
});

test("before the build it says what to do", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "perk-bin-"));

  onTestFinished(() => rm(folder, { recursive: true }));

  const file = path.join(folder, "bin", "perk.mjs");

  await mkdir(path.dirname(file));
  await copyFile(
    fileURLToPath(new URL("../bin/perk.js", import.meta.url)),
    file,
  );

  await expect(
    promisify(execFile)(process.execPath, [file]),
  ).rejects.toMatchObject({
    code: 1,
    stderr:
      "The perk command is not built yet. Run `pnpm build` in its repository.\n",
  });
});
