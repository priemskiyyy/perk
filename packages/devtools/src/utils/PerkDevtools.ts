import type { Perk, PerkDiagnostics } from "@priemskiyyy/perk";

import type { DevtoolsTab } from "src/types/internal/DevtoolsTab";
import type { DevtoolsView } from "src/types/internal/DevtoolsView";
import type { PerkDevtoolsOptions } from "src/types/PerkDevtoolsOptions";
import { createButton } from "src/utils/common/createButton";
import { createElement } from "src/utils/common/createElement";
import { readPreference } from "src/utils/common/readPreference";
import { writePreference } from "src/utils/common/writePreference";
import {
  OPEN_PREFERENCE_KEY,
  TAB_PREFERENCE_KEY,
} from "src/utils/constants/preferences";
import { DEVTOOLS_STYLES } from "src/utils/constants/styles";
import { createDecisionView } from "src/utils/internal/createDecisionView";
import { createNativeView } from "src/utils/internal/createNativeView";
import { createOverview } from "src/utils/internal/createOverview";
import { createPanel } from "src/utils/internal/createPanel";
import { createTimeline } from "src/utils/internal/createTimeline";
import { formatStatus } from "src/utils/internal/formatStatus";
import { getEntitlementDecisions } from "src/utils/internal/getEntitlementDecisions";
import { getLimitDecisions } from "src/utils/internal/getLimitDecisions";
import { getStatusState } from "src/utils/internal/getStatusState";
import { getTimelineEntries } from "src/utils/internal/getTimelineEntries";

const formatCount = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

/**
 * A framework-independent inspector for one Perk: its adapter, status,
 * whether the subject is anonymous, the evidence, the next recheck, every
 * entitlement's access, every limit's amount, and a timeline of changes. It
 * renders into a shadow root, so host styles never leak in or out, and it reads only
 * `perk.diagnostics`, plus `perk.snapshot` when `native` is on. Mounting,
 * opening and closing it never start, refresh or dispose the Perk; only its
 * Refresh button calls `perk.refresh()`.
 *
 * @example
 * ```ts
 * const devtools = new PerkDevtools({ perk });
 *
 * devtools.mount(document.body);
 * ```
 */
export class PerkDevtools {
  #perk: Perk;
  #now: () => number;
  #native: boolean;
  #subscriptions: (() => void)[] = [];
  #host: HTMLElement | null = null;

  constructor({ perk, now = Date.now, native = false }: PerkDevtoolsOptions) {
    this.#perk = perk;
    this.#now = now;
    this.#native = native;
  }

  /**
   * Renders the launcher and the panel into `container` and starts
   * recording the timeline, also while the panel is closed. Mounting a
   * mounted inspector does nothing.
   *
   * @example
   * ```ts
   * devtools.mount(document.body);
   * ```
   */
  mount = (container: HTMLElement) => {
    if (this.#host !== null) {
      return;
    }

    const host = createElement("div", "", []);
    const shadow = host.attachShadow({ mode: "open" });

    shadow.append(
      createElement("style", "", [DEVTOOLS_STYLES]),
      ...this.#createView(),
    );
    container.append(host);
    this.#host = host;
  };

  /**
   * Removes the inspector and every subscription it holds. The Perk keeps
   * running. Repeated calls do nothing.
   *
   * @example
   * ```ts
   * devtools.unmount();
   * ```
   */
  unmount = () => {
    for (const unsubscribe of this.#subscriptions) {
      unsubscribe();
    }

    this.#subscriptions = [];
    this.#host?.remove();
    this.#host = null;
  };

  #createView() {
    const perk = this.#perk;
    const initial = perk.diagnostics.get();
    const unknownCount = createElement("span", "pill", []);

    const launcher = createElement("button", "launcher", [
      createElement("span", "dot", []),
      createElement("span", "", ["Perk"]),
      createElement("span", "pill", [
        formatCount(initial.entitlements.length, "entitlement"),
      ]),
      ...(initial.limits.length === 0
        ? []
        : [
            createElement("span", "pill", [
              formatCount(initial.limits.length, "limit"),
            ]),
          ]),
      unknownCount,
    ]);

    const statusText = createElement("span", "", []);

    const statusPill = createElement("span", "status", [
      createElement("span", "dot", []),
      statusText,
    ]);

    const refresh = createButton("", "Refresh");
    const dock = createButton("dock", "");
    const close = createButton("close", "×");
    const statusError = createElement("p", "error status-error", []);

    const statusNote = createElement("p", "status-note", [
      "Not started. Everything is unknown until perk.start().",
    ]);

    const overview = createOverview();
    const decisionView = createDecisionView(initial);
    const timeline = createTimeline(this.#now);

    const views: DevtoolsView[] = [
      {
        tab: "ENTITLEMENTS",
        button: createButton("", "Entitlements"),
        element: decisionView.element,
        render: decisionView.render,
      },
      {
        tab: "TIMELINE",
        button: createButton("", "Timeline"),
        element: timeline.element,
        render: timeline.render,
      },
    ];

    if (this.#native) {
      const nativeView = createNativeView(perk.snapshot);

      views.push({
        tab: "NATIVE",
        button: createButton("", "Native"),
        element: nativeView.element,
        render: nativeView.render,
      });
    }

    const panel = createPanel({
      dock,
      children: [
        createElement("header", "header", [
          createElement("h2", "", ["Perk"]),
          createElement("span", "pill", [initial.adapter]),
          statusPill,
          close,
        ]),
        statusNote,
        statusError,
        overview.element,
        createElement("div", "tabs", [
          ...views.map(({ button }) => button),
          createElement("div", "actions", [refresh, dock]),
        ]),
        ...views.map(({ element }) => element),
      ],
    });

    launcher.type = "button";
    launcher.setAttribute("aria-label", "Open Perk devtools");
    unknownCount.dataset["tone"] = "warn";
    close.setAttribute("aria-label", "Close devtools");

    const renderLauncher = (diagnostics: PerkDiagnostics) => {
      const unknown = [
        ...getEntitlementDecisions(diagnostics),
        ...getLimitDecisions(diagnostics),
      ].filter(({ access }) => access === "unknown").length;

      launcher.dataset["state"] = getStatusState(diagnostics.status);
      unknownCount.textContent = `${unknown} unknown`;
      unknownCount.hidden = unknown === 0;
    };

    const renderPanel = (diagnostics: PerkDiagnostics) => {
      const { status } = diagnostics;

      statusPill.dataset["state"] = getStatusState(status);
      statusText.textContent = formatStatus(status);
      statusNote.hidden = status.state !== "idle";
      statusError.hidden = status.state !== "error";
      statusError.textContent =
        status.state === "error"
          ? `${status.error.code} · ${status.error.message}`
          : "";
      refresh.disabled = status.state === "idle" || status.state === "disposed";
      overview.render(diagnostics);

      for (const view of views) {
        if (!view.element.hidden) {
          view.render(diagnostics);
        }
      }
    };

    const flush = () => {
      const diagnostics = perk.diagnostics.get();

      renderLauncher(diagnostics);

      if (panel.hidden) {
        return;
      }

      renderPanel(diagnostics);
    };

    const setOpen = (open: boolean) => {
      panel.hidden = !open;
      launcher.hidden = open;
      writePreference(OPEN_PREFERENCE_KEY, open ? "true" : "false");
      flush();
    };

    const setTab = (tab: DevtoolsTab) => {
      for (const view of views) {
        view.element.hidden = view.tab !== tab;
        view.button.setAttribute(
          "aria-pressed",
          view.tab === tab ? "true" : "false",
        );
      }

      writePreference(TAB_PREFERENCE_KEY, tab);
      flush();
    };

    launcher.addEventListener("click", () => {
      setOpen(true);
      close.focus();
    });
    close.addEventListener("click", () => {
      setOpen(false);
      launcher.focus();
    });
    panel.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") {
        return;
      }

      setOpen(false);
      launcher.focus();
    });
    refresh.addEventListener("click", () => {
      perk.refresh().catch(() => {});
    });

    for (const view of views) {
      view.button.addEventListener("click", () => setTab(view.tab));
    }

    let previous = initial;

    this.#subscriptions.push(
      perk.diagnostics.subscribe(() => {
        const next = perk.diagnostics.get();

        timeline.record(getTimelineEntries(previous, next));
        previous = next;
        flush();
      }),
    );

    const storedTab = readPreference(TAB_PREFERENCE_KEY);

    setTab(views.find(({ tab }) => tab === storedTab)?.tab ?? "ENTITLEMENTS");
    setOpen(readPreference(OPEN_PREFERENCE_KEY) === "true");

    return [launcher, panel];
  }
}
