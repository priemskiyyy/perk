import { DownloadSimple } from "@phosphor-icons/react";
import type React from "react";
import { useState } from "react";

import { EXPORT_FORMATS } from "examples/shared/lumen/constants/exportFormats";
import type { ExportFormat } from "examples/shared/lumen/types/ExportFormat";
import { getFeatureAccess } from "examples/shared/lumen/utils/getFeatureAccess";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { AccessIcon } from "src/components/Badge/AccessIcon";
import { useAccess } from "src/hooks/useAccess";

export const ExportActions: React.FunctionComponent = () => {
  const access = useAccess();
  const [exported, setExported] = useState<ExportFormat | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h3 className="text-sm font-semibold">Export</h3>
        <p className="text-xs text-stone-500">HD needs HD exports.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {EXPORT_FORMATS.map((format) => {
          const featureAccess = getFeatureAccess(access, format.requires);

          return (
            <button
              key={format.label}
              type="button"
              disabled={featureAccess !== "granted"}
              onClick={() => setExported(format)}
              className={buttonStyles({ size: "small" })}
            >
              {featureAccess === "granted" ? (
                <DownloadSimple aria-hidden="true" size={14} weight="bold" />
              ) : (
                <AccessIcon access={featureAccess} />
              )}
              {format.label}
            </button>
          );
        })}
      </div>
      <p role="status" className="min-h-5 text-xs text-stone-500">
        {exported === null
          ? ""
          : `Exported sunrise.jpg at ${exported.resolution}.`}
      </p>
    </div>
  );
};
