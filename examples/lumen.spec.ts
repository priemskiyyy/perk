import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const WIDTHS = [375, 1280];

const open = async (page: Page, width: number) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width, height: 900 });
  await page.goto("/");
  await expect(
    page.getByRole("banner").getByText("Ready", { exact: true }),
  ).toBeVisible();

  return errors;
};

const access = (page: Page, label: string) =>
  page
    .getByRole("list", { name: "Entitlements" })
    .getByRole("listitem", { name: label });

const hasHorizontalScroll = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );

for (const width of WIDTHS) {
  test(`switches accounts without errors or horizontal scroll at ${width}px`, async ({
    page,
  }, testInfo) => {
    const errors = await open(page, width);

    await expect(access(page, "Lumen Pro")).toContainText("Granted");
    await page.getByRole("button", { name: "Grace Hopper" }).click();
    await expect(access(page, "Lumen Pro")).toContainText("Unknown");
    await expect(access(page, "Lumen Pro")).toContainText("Denied");
    await expect(page.getByRole("button", { name: "Noir" })).toBeDisabled();
    await expect(hasHorizontalScroll(page)).resolves.toBe(false);

    await page.screenshot({
      path: testInfo.outputPath(`lumen-${width}.png`),
      fullPage: true,
    });

    expect(errors).toEqual([]);
  });
}

test("buying Lumen Pro unlocks Film and Noir once your API says so", async ({
  page,
}) => {
  await open(page, 1280);
  await page.getByRole("button", { name: "Grace Hopper" }).click();
  await expect(access(page, "Lumen Pro")).toContainText("Denied");

  await page.getByRole("button", { name: "Buy Lumen Pro" }).click();

  await expect(access(page, "Lumen Pro")).toContainText("Granted");
  await expect(access(page, "Lumen Pro")).toContainText("Purchase");
  await page.getByRole("button", { name: "Noir" }).click();
  await expect(page.getByRole("img", { name: /Noir filter/ })).toBeVisible();
});

test("a reload while your API is offline opens with the last answer, until your API is back", async ({
  page,
}) => {
  await open(page, 1280);
  await expect(access(page, "Lumen Pro")).toContainText("Granted");

  const evidence = page.getByRole("region", { name: "Evidence" });
  const offline = page.getByRole("button", { name: "API offline" });

  await expect(evidence).toContainText("network");
  await offline.click();
  await page.reload();
  await expect(offline).toHaveAttribute("aria-pressed", "true");
  await expect(access(page, "Lumen Pro")).toContainText("Granted");
  await expect(page.getByRole("status", { name: "Albums" })).toHaveText(
    "2 albums, as many as you like",
  );
  await expect(evidence).toContainText("cache");

  await evidence.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByRole("banner")).toContainText("READ_FAILED");
  await expect(access(page, "Lumen Pro")).toContainText("Granted");

  await offline.click();
  await evidence.getByRole("button", { name: "Refresh" }).click();
  await expect(evidence).toContainText("network");
});

test("three fast switches reach your API once, and the others are superseded", async ({
  page,
}) => {
  await open(page, 1280);
  await expect(access(page, "Lumen Pro")).toContainText("Granted");
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Switch three times fast" }).click();

  const switches = page.getByRole("list", { name: "Switches" });

  await expect(switches.getByText("Completed")).toHaveCount(1);
  await expect(switches.getByText("Superseded")).toHaveCount(2);
  await expect(
    page.getByRole("list", { name: "Requests" }).getByText("POST"),
  ).toHaveCount(2);
  await expect(
    page.getByRole("list", { name: "Requests" }).getByText("Aborted"),
  ).toHaveCount(1);
});

test("a failed refresh keeps access, and a session switched behind Perk's back turns it unknown", async ({
  page,
}) => {
  await open(page, 1280);
  await expect(access(page, "Lumen Pro")).toContainText("Granted");

  const lab = page.getByRole("region", { name: "Lab" });

  const refresh = page
    .getByRole("region", { name: "Evidence" })
    .getByRole("button", { name: "Refresh" });

  await lab.getByRole("button", { name: "API offline" }).click();
  await refresh.click();
  await expect(page.getByRole("banner")).toContainText("READ_FAILED");
  await expect(access(page, "Lumen Pro")).toContainText("Granted");

  await lab.getByRole("button", { name: "API offline" }).click();
  await lab.getByRole("button", { name: "Switch behind Perk's back" }).click();
  await expect(page.getByRole("region", { name: "Subject" })).toContainText(
    "Out of step",
  );
  await refresh.click();
  await expect(page.getByRole("banner")).toContainText("IDENTITY_MISMATCH");
  await expect(access(page, "Lumen Pro")).toContainText("Unknown");
});

test("the devtools show the http adapter and name no user", async ({
  page,
}) => {
  await open(page, 1280);
  await page.getByRole("button", { name: "Open Perk devtools" }).click();

  const devtools = page.getByRole("region", { name: "Perk devtools" });

  await expect(devtools).toContainText("http");
  await expect(devtools).toContainText("identified");
  await expect(devtools).not.toContainText("Ada Lovelace");
});
