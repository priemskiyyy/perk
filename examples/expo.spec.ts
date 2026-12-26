import { expect, test } from "@playwright/test";

test("the Expo app reads unknown during a switch, then the new account's answer", async ({
  page,
}) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://127.0.0.1:4394/");

  const pro = page.getByTestId("access-pro");

  await expect(pro).toHaveText("Granted");
  await page.getByRole("button", { name: "Grace Hopper" }).click();
  await expect(pro).toHaveText("Unknown");
  await expect(pro).toHaveText("Denied");

  await page.getByRole("button", { name: "Buy Lumen Pro" }).click();
  await expect(pro).toHaveText("Granted");
  expect(errors).toEqual([]);
});
