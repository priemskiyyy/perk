import { createApp } from "vue";

import { startLumen } from "examples/shared/lumen/utils/startLumen";
import Application from "src/Application.vue";
import "src/style.css";

const { backend, runtime } = startLumen({ latency: 400 });

createApp(Application, { backend, runtime }).mount("#root");
