# Execução — Página de Ações

- **Data:** 2026-12-03 · **Branch:** `main` · **Registro:** `add-stocks-page-execution`
- **Plan ID:** `add-stocks-page`
- **Resultado:** concluído

## Task

Criar a página `/acoes` replicando o fluxo do Tesouro/Rendas Fixas para renda variável (`STOCK`/`FII`), com colunas adaptadas (`Quantidade`/`Preço unitário`), filtro por `Tipo` e ordenação por `Montante`/`Preço total`, reutilizando modais, toast, scripts e exportação. Critério de pronto: componentes em `src/views/acoes/components/`, página listando apenas renda variável, testes do mapper/filtro e `tsc` verdes.

## Fase 1 — Análise

- **Área afetada:** `src/views/acoes/` (página + novos componentes), `src/views/types.ts`, `src/views/views.controller.ts`, `index.ts`, `src/utils/staticAssets.ts`.
- **Testes relacionados:** nenhum específico de Ações; `portfolio.test.ts` já cobre `types`; `toTesouroDiretoTableRow`/`records` são compartilhados.
- **Lacuna de cobertura:** lógica pura nova (mapper de renda variável e `state.ts` com filtro por tipo / sort por preço total).

## Fase 2 — Testes e causas

- **Testes escritos:** `acoesTable/index.test.ts` (`toAcoesTableRow`) e `acoesToolbar/state.test.ts` (filtro por `type`, busca, `sortTrackings` por `totalPrice`, arquivados ao final, `parseToolbarState`, `buildTypeOptions`, `hasActiveFilters`).
- **Execução:** 17 pass / 0 fail em `src/views/acoes/components`.

## Fase 3 — Implementação

- **Tipos:** `IAcoesTableRow` em `src/views/types.ts`; `IPageRenderOptions` aceita `ITesouroDiretoTableRow | IAcoesTableRow` e `ITesouroDiretoToolbarView | IAcoesToolbarView`.
- **Componentes novos:** `acoesTable` (mapper `toAcoesTableRow`, colunas `Quantidade`/`Preço unitário`) e `acoesToolbar` (`state.ts` próprio com filtro por `Tipo`, sort `Montante`/`Preço total`, export `scope=acoes`), em `src/views/acoes/components/`.
- **Página/controller:** `src/views/acoes/view.eta`; `ViewsController.acoes(req?)`; rota `/acoes` com `req`; `staticAssets.ts` com os novos `viewStyles`.
- **Correção incidental:** imports apontando para `@/src/errors/acoes` (corrompidos) foram restaurados para `@/src/views/acoes`; diretório espúrio removido.
- **Testes do escopo:** 17 pass / 0 fail.
- **Regressão:** `bun test` 205 pass / 0 fail (15 arquivos) · `bunx tsc --noEmit` 0 erros.
- **Smoke (`PORT=3990`, DB em `/tmp`):** `/acoes` 200, `/acoes?type=FII` 200, `/acoes?sort=totalPrice` 200, `/tesouro-direto` 200, `/rendas-fixas` 200, `GET /api/export/json?scope=acoes` 200; página com `action="/acoes"`, `scope=acoes`, filtro “Todos os tipos”, botão “Preço total” e modal “Novo investimento Ações”; export somente `STOCK`; sem erros no log.

## Fase 4 — Relatório

- `toAcoesTableRow` → mapeia quantidade/preço unitário, `archived`, registros e `—` sem snapshot (`acoesTable/index.test.ts`).
- `filterTrackings` → filtra por busca (sem acento/caixa) e por `type`, combinados (`acoesToolbar/state.test.ts`).
- `sortTrackings` → ordena por `totalPrice` asc/desc e montante, com arquivados ao final.
- `parseToolbarState`/`buildTypeOptions`/`hasActiveFilters` → defaults, parse e opções de tipo.

## Pendências

- Botão “Importar” e “Editar” do investimento permanecem inertes (fora do escopo).
- O sort por `Preço total` usa `venture.totalPrice` (valor de compra), sem coluna dedicada na tabela (decisão do desenvolvedor).
