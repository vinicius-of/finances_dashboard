import type { IViewConfig } from "@/src/views/types";
import { toTesouroDiretoTableRow } from "@/src/views/components/tesouroDiretoTable";

export const rendasFixasTable = {
  template: "rendasFixas/components/rendasFixasTable/view",
  style: "/views/rendasFixas/components/rendasFixasTable/styles.css",
  stylePath: "src/views/rendasFixas/components/rendasFixasTable/styles.css",
} as const satisfies IViewConfig;

export const toRendasFixasTableRow = toTesouroDiretoTableRow;
