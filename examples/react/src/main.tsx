import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { startLumen } from "examples/shared/lumen/utils/startLumen";
import { Application } from "src/Application";
import { PAGE_STORAGE } from "src/utils/pageStorage";
import "src/styles.css";

const root = document.getElementById("root");

if (root === null) {
  throw new Error("The page has no #root element.");
}

const { account, backend, runtime } = startLumen({
  latency: 400,
  kept: PAGE_STORAGE,
});

createRoot(root).render(
  <StrictMode>
    <Application account={account} backend={backend} runtime={runtime} />
  </StrictMode>,
);
