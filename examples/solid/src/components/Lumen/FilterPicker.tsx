import { For, Show } from "solid-js";
import type { Component } from "solid-js";

import { FILTER_IDS, FILTERS } from "examples/shared/lumen/constants/filters";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
import { PILL_CLASS_NAME } from "examples/shared/ui/styles/pillStyles";
import { segmentStyles } from "examples/shared/ui/styles/segmentStyles";
import { AccessIcon } from "src/components/Badge/AccessIcon";
import { useAccess } from "src/primitives/useAccess";

type FilterPickerProps = {
  filter: FilterId;
  onFilterSelect: (filter: FilterId) => void;
};

export const FilterPicker: Component<FilterPickerProps> = (props) => {
  const access = useAccess();

  return (
    <div class="flex flex-col gap-2">
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 class="text-sm font-semibold">Filters</h3>
        <p class="text-xs text-stone-500">Film and Noir need Lumen Pro.</p>
      </div>
      <div role="group" aria-label="Filters" class={PILL_CLASS_NAME}>
        <For each={FILTER_IDS}>
          {(id) => {
            const featureAccess = () =>
              getFeatureAccess(access(), FILTERS[id].requires);

            return (
              <button
                type="button"
                aria-pressed={id === props.filter}
                disabled={featureAccess() !== "granted"}
                onClick={() => props.onFilterSelect(id)}
                class={segmentStyles({ selected: id === props.filter })}
              >
                <Show when={featureAccess() !== "granted"}>
                  <AccessIcon access={featureAccess()} />
                </Show>
                {FILTERS[id].label}
              </button>
            );
          }}
        </For>
      </div>
    </div>
  );
};
