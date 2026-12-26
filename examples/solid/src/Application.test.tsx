import { fireEvent, waitFor, within } from "@testing-library/dom";
import { render } from "solid-js/web";
import { afterEach, expect, test } from "vitest";

import { startLumen } from "examples/shared/lumen/utils/startLumen";
import { Application } from "src/Application";

const disposals: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposals.splice(0)) {
    dispose();
  }
});

const mountApplication = () => {
  const { backend, runtime } = startLumen({ latency: 0 });
  const root = document.createElement("div");

  document.body.append(root);

  const dispose = render(
    () => <Application backend={backend} runtime={runtime} />,
    root,
  );

  disposals.push(() => {
    dispose();
    root.remove();
    runtime.dispose();
  });

  return within(root);
};

const readAccess = (view: ReturnType<typeof within>, label: string) =>
  within(view.getByRole("list", { name: "Entitlements" })).getByRole(
    "listitem",
    { name: label },
  ).textContent;

test("Lumen on Solid opens as Ada, with Lumen Pro granted", async () => {
  const view = mountApplication();

  await waitFor(() => {
    expect(readAccess(view, "Lumen Pro")).toContain("Granted");
  });
  expect(view.getByRole("button", { name: "Noir" })).toHaveProperty(
    "disabled",
    false,
  );
});

test("a switch reads unknown, then Grace's denial, and buying Lumen Pro unlocks it", async () => {
  const view = mountApplication();

  await waitFor(() => {
    expect(readAccess(view, "Lumen Pro")).toContain("Granted");
  });
  fireEvent.click(view.getByRole("button", { name: "Grace Hopper" }));
  expect(readAccess(view, "Lumen Pro")).toContain("Unknown");
  await waitFor(() => {
    expect(readAccess(view, "Lumen Pro")).toContain("Denied");
  });

  fireEvent.click(view.getByRole("button", { name: "Buy Lumen Pro" }));

  await waitFor(() => {
    expect(readAccess(view, "Lumen Pro")).toContain("Granted");
  });
  expect(readAccess(view, "Lumen Pro")).toContain("Purchase");
});
