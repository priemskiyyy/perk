import { createSignal, For, Show } from "solid-js";
import type { Component } from "solid-js";

import { EXPORT_FORMATS } from "examples/shared/lumen/constants/exportFormats";
import type { ExportFormat } from "examples/shared/lumen/types/ExportFormat";
import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
import { ICONS } from "examples/shared/ui/constants/icons";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { AccessIcon } from "src/components/Badge/AccessIcon";
import { BaseIcon } from "src/components/BaseIcon/BaseIcon";
import { useAccess } from "src/primitives/useAccess";

export const ExportActions: Component = () => {
  const access = useAccess();
  const [exported, setExported] = createSignal<ExportFormat | null>(null);

  const describeExport = () => {
    const format = exported();

    return format === null
      ? ""
      : `Exported sunrise.jpg at ${format.resolution}.`;
  };

  return (
    <div class="flex flex-col gap-2">
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 class="text-sm font-semibold">Export</h3>
        <p class="text-xs text-stone-500">HD needs HD exports.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <For each={EXPORT_FORMATS}>
          {(format) => {
            const featureAccess = () =>
              getFeatureAccess(access(), format.requires);

            return (
              <button
                type="button"
                disabled={featureAccess() !== "granted"}
                onClick={() => setExported(format)}
                class={buttonStyles({ size: "small" })}
              >
                <Show
                  when={featureAccess() === "granted"}
                  fallback={<AccessIcon access={featureAccess()} />}
                >
                  <BaseIcon src={ICONS.downloadSimple} size="small" />
                </Show>
                {format.label}
              </button>
            );
          }}
        </For>
      </div>
      <p role="status" class="min-h-5 text-xs text-stone-500">
        {describeExport()}
      </p>
    </div>
  );
};
