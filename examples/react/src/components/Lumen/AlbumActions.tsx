import { FolderPlusIcon } from "@phosphor-icons/react";
import { useLimit } from "@priemskiyyy/perk-react";
import type React from "react";
import { useState } from "react";

import { INITIAL_ALBUMS } from "examples/shared/lumen/constants/albums";
import { formatAlbums } from "examples/shared/lumen/formatting/formatAlbums";
import { getLimitAccess } from "examples/shared/lumen/utils/getLimitAccess";
import { buttonStyles } from "examples/shared/ui/styles/buttonStyles";
import { AccessIcon } from "src/components/Badge/AccessIcon";

export const AlbumActions: React.FunctionComponent = () => {
  const [used, setUsed] = useState(INITIAL_ALBUMS);
  const amount = useLimit("albums");
  const access = getLimitAccess(used, amount);

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold">Albums</h3>
        <p role="status" aria-label="Albums" className="text-xs text-stone-500">
          {formatAlbums(used, amount)}
        </p>
      </div>
      <button
        type="button"
        disabled={access !== "granted"}
        onClick={() => setUsed(used + 1)}
        className={buttonStyles({ size: "small" })}
      >
        {access === "granted" ? (
          <FolderPlusIcon aria-hidden="true" size={14} weight="bold" />
        ) : (
          <AccessIcon access={access} />
        )}
        New album
      </button>
    </div>
  );
};
