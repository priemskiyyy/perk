import type React from "react";

import { FILTER_IDS, FILTERS } from "examples/shared/lumen/constants/filters";
import type { FilterId } from "examples/shared/lumen/types/FilterId";
import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
import { PILL_CLASS_NAME } from "examples/shared/ui/styles/pillStyles";
import { segmentStyles } from "examples/shared/ui/styles/segmentStyles";
import { AccessIcon } from "src/components/Badge/AccessIcon";
import { useAccess } from "src/hooks/useAccess";

type FilterPickerProps = {
  filter: FilterId;
  onFilterSelect: (filter: FilterId) => void;
};

export const FilterPicker: React.FunctionComponent<FilterPickerProps> = ({
  filter,
  onFilterSelect,
}) => {
  const access = useAccess();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="text-sm font-semibold">Filters</h3>
        <p className="text-xs text-stone-500">Film and Noir need Lumen Pro.</p>
      </div>
      <div role="group" aria-label="Filters" className={PILL_CLASS_NAME}>
        {FILTER_IDS.map((id) => {
          const featureAccess = getFeatureAccess(access, FILTERS[id].requires);

          return (
            <button
              key={id}
              type="button"
              aria-pressed={id === filter}
              disabled={featureAccess !== "granted"}
              onClick={() => onFilterSelect(id)}
              className={segmentStyles({ selected: id === filter })}
            >
              {featureAccess === "granted" ? null : (
                <AccessIcon access={featureAccess} />
              )}
              {FILTERS[id].label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
