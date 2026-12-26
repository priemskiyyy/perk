import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const LUMEN = "http://127.0.0.1:4395";
const PLAYGROUND = { PORT: "4395", PLAYGROUND_FILE: ".perk/test.json" };

const runPerk = async (line: string) => {
  const { stdout } = await promisify(execFile)(
    "pnpm",
    ["exec", "perk", ...line.split(" ")],
    {
      cwd: fileURLToPath(new URL("./server", import.meta.url)),
      env: { ...process.env, ...PLAYGROUND },
    },
  );

  return stdout;
};

const openLumen = async (page: Page) => {
  await page.goto(LUMEN);

  return {
    features: page.getByRole("list", { name: "Features" }),
    changes: page.getByRole("list", { name: "Changes" }),
    albums: page.getByRole("status", { name: "Count of albums" }),
    create: page.getByRole("button", { name: "Create an album" }),
  };
};

test("a purchase somewhere else opens the page that is already open", async ({
  page,
}) => {
  const { features, changes, albums, create } = await openLumen(page);

  await expect(features.getByText("Not included")).toHaveCount(2);
  await expect(features).toContainText("Albums3");

  for (let count = 1; count <= 3; count += 1) {
    await create.click();
    await expect(albums).toHaveText(`${count}`);
  }

  await create.click();

  await expect(page.getByRole("alert")).toHaveText(
    "You have 3 of 3. Try pro or studio.",
  );

  expect(await runPerk("play ada buy pro --at web")).toContain("pro is open");
  await expect(features).toContainText("Film and NoirIncluded");
  await expect(features).toContainText("Albums50");

  await create.click();
  await expect(albums).toHaveText("4");

  await runPerk("play ada payment.fail");
  await expect(changes).toHaveText("pro openedpro trouble");
  await expect(features).toContainText("Film and NoirIncluded");

  await runPerk("play ada payment.giveUp");
  await expect(changes).toHaveText("pro openedpro troublepro closed");
  await expect(features.getByText("Not included")).toHaveCount(2);

  expect(JSON.parse(await runPerk("why ada --json"))).toMatchObject({
    was: [{ plan: "pro", because: "payment" }],
  });
});

test("the team pays, and everybody in it is in", async ({ page, browser }) => {
  const { features } = await openLumen(page);
  const otherPage = await browser.newPage();
  const grace = await openLumen(otherPage);

  await otherPage.getByRole("button", { name: "Grace Hopper" }).click();

  await expect(features.getByText("Not included")).toHaveCount(2);
  await expect(grace.features.getByText("Not included")).toHaveCount(2);

  await runPerk("play team:darkroom buy studio --at web");

  await expect(features).toContainText("HD exportsIncluded");
  await expect(features).toContainText("Albumsunlimited");
  await expect(grace.features).toContainText("HD exportsIncluded");
  expect(await runPerk("why grace team:darkroom")).toContain("yes, by studio");
});

test("whoever paid is still in after a new start without the server", async ({
  page,
}) => {
  const { features } = await openLumen(page);

  await runPerk("play ada buy studio --at web");
  await expect(features).toContainText("HD exportsIncluded");

  await page.route(/\/(?:api|perk)\//, (route) => route.abort());
  await page.reload();

  await expect(features).toContainText("HD exportsIncluded");
  await expect(features).toContainText("Albumsunlimited");
});

test("whoever signs in again after their session ended may work on without a new start", async ({
  page,
  context,
}) => {
  const { features, changes, albums, create } = await openLumen(page);

  await runPerk("play ada buy studio --at web");
  await expect(features).toContainText("HD exportsIncluded");

  const before = await albums.textContent();

  await context.clearCookies();
  await runPerk("play ada payment.fail --of studio");
  await expect(changes).toContainText("studio trouble");

  const signedIn = page.waitForResponse("**/api/session/ada");

  await page.getByRole("button", { name: "Ada Lovelace" }).click();
  await signedIn;
  await create.click();

  await expect(albums).toHaveText(`${parseInt(before ?? "", 10) + 1}`);
});

test("a sign-in that the server refused is tried again", async ({ page }) => {
  const { features } = await openLumen(page);
  const grace = page.getByRole("button", { name: "Grace Hopper" });

  await runPerk("play grace buy studio --at web");
  await page.route("**/api/session/grace", (route) =>
    route.fulfill({ status: 502, body: "Bad gateway" }),
  );
  await grace.click();
  await expect(features).toContainText("HD exportsAsking");

  await page.unroute("**/api/session/grace");
  await grace.click();

  await expect(features).toContainText("HD exportsIncluded");
});
