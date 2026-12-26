import { render } from "solid-js/web";

import { startLumen } from "examples/shared/lumen/utils/startLumen";
import { Application } from "src/Application";
import "src/style.css";

const root = document.getElementById("root");

if (root === null) {
  throw new Error("The page has no #root element.");
}

const { backend, runtime } = startLumen({ latency: 400 });

render(() => <Application backend={backend} runtime={runtime} />, root);
