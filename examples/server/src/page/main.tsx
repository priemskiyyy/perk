import { PerkProvider } from "@priemskiyyy/perk-react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Application } from "src/page/components/Application";
import { perk } from "src/page/perk";
import "src/page/styles.css";

const root = document.getElementById("root");

if (root === null) {
  throw new Error("The page has no #root element.");
}

perk.start({ identity: "ada" }).catch(reportError);

createRoot(root).render(
  <StrictMode>
    <PerkProvider perk={perk}>
      <Application />
    </PerkProvider>
  </StrictMode>,
);
