import { PerkProvider } from "@priemskiyyy/perk-react";
import { registerRootComponent } from "expo";
import { AppState } from "react-native";

import { startLumen } from "examples/shared/lumen/utils/startLumen";
import { Application } from "src/Application";

const { backend, runtime } = startLumen({ latency: 400 });

AppState.addEventListener("change", (state) => {
  if (state !== "active") {
    return;
  }

  runtime.refresh();
});

const Root = () => (
  <PerkProvider perk={runtime.perk}>
    <Application backend={backend} runtime={runtime} />
  </PerkProvider>
);

registerRootComponent(Root);
