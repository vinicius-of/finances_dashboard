import type { IViewConfig } from "@/src/views/types";

export * from "./state";

export const acoesToolbar = {
  template: "acoes/components/acoesToolbar/view",
  style: "/views/acoes/components/acoesToolbar/styles.css",
  stylePath: "src/views/acoes/components/acoesToolbar/styles.css",
} as const satisfies IViewConfig;
