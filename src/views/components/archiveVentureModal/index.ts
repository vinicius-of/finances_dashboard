import type { IViewConfig } from "@/src/views/types";

export const archiveVentureModal = {
  template: "components/archiveVentureModal/view",
  style: "/views/components/archiveVentureModal/styles.css",
  stylePath: "src/views/components/archiveVentureModal/styles.css",
} as const satisfies IViewConfig;
