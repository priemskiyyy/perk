import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const EXAMPLES = [
  { name: "Vue", url: "http://127.0.0.1:4391/" },
  { name: "Solid", url: "http://127.0.0.1:4392/" },
  { name: "Svelte", url: "http://127.0.0.1:4393/" },
];

const open = async (page: Page, url: string) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url);
  await expect(
    page.getByRole("banner").getByText("Ready", { exact: true }),
  ).toBeVisible();

  return errors;
};

const access = (page: Page, label: string) =>
  page
    .getByRole("list", { name: "Entitlements" })
    .getByRole("listitem", { name: label });

for (const { name, url } of EXAMPLES) {
  test(`${name} reads unknown during a switch, then the new account's answer`, async ({
    page,
  }) => {
    const errors = await open(page, url);

    await expect(access(page, "Lumen Pro")).toContainText("Granted");
    await page.getByRole("button", { name: "Grace Hopper" }).click();
    await expect(access(page, "Lumen Pro")).toContainText("Unknown");
    await expect(access(page, "Lumen Pro")).toContainText("Denied");
    await expect(access(page, "HD exports")).toContainText("Denied");
    await expect(page.getByRole("button", { name: "Noir" })).toBeDisabled();
    expect(errors).toEqual([]);
  });

  test(`${name} unlocks Lumen Pro after a purchase`, async ({ page }) => {
    await open(page, url);
    await page.getByRole("button", { name: "Grace Hopper" }).click();
    await expect(access(page, "Lumen Pro")).toContainText("Denied");

    await page.getByRole("button", { name: "Buy Lumen Pro" }).click();

    await expect(access(page, "Lumen Pro")).toContainText("Granted");
    await page.getByRole("button", { name: "Noir" }).click();
    await expect(page.getByRole("img", { name: /Noir filter/ })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open Perk devtools" }),
    ).toBeVisible();
  });
}
