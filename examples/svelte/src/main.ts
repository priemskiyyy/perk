import { mount } from "svelte";

import { startLumen } from "examples/shared/lumen/utils/startLumen";
import Application from "src/Application.svelte";
import "src/style.css";

const target = document.getElementById("root");

if (target === null) {
  throw new Error("The page has no #root element.");
}

const { backend, runtime } = startLumen({ latency: 400 });

mount(Application, { target, props: { backend, runtime } });
