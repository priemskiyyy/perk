import type React from "react";

import { FILTERS } from "examples/shared/lumen/constants/filters";
import type { FilterId } from "examples/shared/lumen/types/FilterId";

type PhotoPreviewProps = { filter: FilterId };

export const PhotoPreview: React.FunctionComponent<PhotoPreviewProps> = ({
  filter,
}) => (
  <figure className="flex flex-col gap-2">
    <div
      role="img"
      aria-label={`sunrise.jpg with the ${FILTERS[filter].label} filter`}
      className="relative aspect-video overflow-hidden rounded-xl ring-1 ring-stone-200 transition-[filter] duration-500 dark:ring-stone-800"
      style={{ filter: FILTERS[filter].css }}
    >
      <div className="absolute inset-0 bg-linear-to-b from-sky-400 via-rose-300 to-amber-200" />
      <div className="absolute top-[18%] left-[60%] size-16 rounded-full bg-amber-50 shadow-[0_0_60px_24px_rgb(254_243_199/0.75)] sm:size-20" />
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-teal-800 [clip-path:polygon(0_45%,18%_20%,34%_50%,52%_8%,70%_45%,86%_22%,100%_48%,100%_100%,0_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-teal-950 [clip-path:polygon(0_60%,24%_28%,46%_66%,66%_32%,100%_70%,100%_100%,0_100%)]" />
    </div>
    <figcaption className="flex items-center justify-between font-mono text-xs text-stone-500">
      <span>sunrise.jpg</span>
      <span>{FILTERS[filter].label}</span>
    </figcaption>
  </figure>
);
