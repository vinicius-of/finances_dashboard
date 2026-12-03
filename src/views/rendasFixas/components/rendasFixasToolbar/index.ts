import type { IViewConfig } from "@/src/views/types";

export * from "@/src/views/components/tesouroDiretoToolbar/state";

export const rendasFixasToolbar = {
  template: "rendasFixas/components/rendasFixasToolbar/view",
  style: "/views/rendasFixas/components/rendasFixasToolbar/styles.css",
  stylePath: "src/views/rendasFixas/components/rendasFixasToolbar/styles.css",
} as const satisfies IViewConfig;
