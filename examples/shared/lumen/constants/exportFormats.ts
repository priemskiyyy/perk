import type { ExportFormat } from "examples/shared/lumen/types/ExportFormat";

export const EXPORT_FORMATS: ExportFormat[] = [
  { label: "Export JPEG", resolution: "1080 px", requires: null },
  { label: "Export HD", resolution: "6000 px", requires: "exports" },
];
