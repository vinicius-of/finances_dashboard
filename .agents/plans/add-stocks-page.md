# Implementation Plan: Página de Ações

- **Plan ID**: `add-stocks-page`
- **Status**: Done
- **Date**: 2026-12-03

## 1. Requirements & Objectives

- **Goal**: criar a página `/acoes` com o mesmo fluxo do Tesouro Direto/Rendas Fixas (toolbar com busca/filtro/ordenação, tabela com registros expandíveis, exportação, novo investimento, registrar/editar/excluir registros, arquivar e listagem de registros), aplicado aos investimentos de renda variável (`STOCK`, `FII`), com colunas e filtros adaptados ao domínio.
- **Scope**:
  - Componentes de view copiados/adaptados para `src/views/acoes/components/` (`acoesTable` e `acoesToolbar`), sem modificar os componentes do Tesouro/Rendas.
  - Colunas da tabela adaptadas para renda variável: substituir `Indexador` → `Quantidade` e `Expiração` → `Preço unitário` (mantendo `Investimento`, `Tipo`, `Montante`, `Rentabilidade`, `Opções`).
  - Filtro da toolbar: substituir o seletor de `Indexador` por um seletor de `Tipo` (`STOCK`/`FII`).
  - Ordenação: substituir `Expiração` por `Preço total` (usa `venture.totalPrice`); manter `Montante`.
  - `ACOES_TYPES = [STOCK, FII]` e `PortfolioServiceInput.types` (já existente) para listar renda variável.
  - `ViewsController.acoes(req?)` e rota `/acoes` passando `req`.
  - Exportação com `scope=acoes` (backend já suporta).
  - Mesmo comportamento de arquivados (33% de opacidade, sempre por último, menu desabilitado), modais reutilizados e estado vazio.
  - Testes da lógica pura nova: mapper `toAcoesTableRow` e filtro por tipo (`acoesToolbar/state.ts`).
- **Out of Scope**:
  - Alterações nas páginas Tesouro Direto e Rendas Fixas.
  - Mudanças em `contracts/`, `database/` ou migrações (não há campo novo).
  - Mudanças no backend de serviços/repositórios (apenas reutilização de `types` do `PortfolioService`).
  - Testes de SSR/UI.
  - Alterações em `package.json`, `bun.lock`, `.env`, `.nvmrc` e `opencode.json`.

## 2. Codebase Audit & Context

- **Affected Files / Modules**:
  - `src/views/acoes/index.ts` (Modify) — exportar `ACOES_TYPES`.
  - `src/views/acoes/view.eta` (Modify) — composição completa da página.
  - `src/views/acoes/components/index.ts` (Create) — barrel dos componentes.
  - `src/views/acoes/components/acoesTable/{index.ts,view.eta,styles.css,index.test.ts}` (Create) — tabela adaptada + mapper `toAcoesTableRow`.
  - `src/views/acoes/components/acoesToolbar/{index.ts,view.eta,styles.css,state.ts,state.test.ts}` (Create) — toolbar adaptada com filtro por tipo e ordenação por preço total.
  - `src/views/types.ts` (Modify) — adicionar `IAcoesTableRow`.
  - `src/views/views.controller.ts` (Modify) — `acoes(req?)`.
  - `index.ts` (Modify) — passar `req` para `acoes`.
  - `src/utils/staticAssets.ts` (Modify) — `viewStyles` com `acoesTable`/`acoesToolbar`.
  - `.agents/PROJECT.md`, `.agents/ARCHITECTURE.md` (Modify) — página e componentes de Ações.
  - `.agents/memory/VIEWS_MEMORY.md` e `.agents/memory/INDEX.md` (Modify) — nova memória da página de Ações (próxima ID global, `MEM-2026-041`).
- **Dependencies Required**: nenhuma.
- **Reutilizado (sem cópia)**:
  - `newVentureModal` config `acoes` (`STOCK`/`FII`) já existente.
  - `registerSnapshotModal`, `deleteSnapshotModal`, `archiveVentureModal`, `toast`.
  - `toTesouroDiretoRecordRows` (`components/tesouroDiretoTable/records.ts`) para a lista de registros.
  - Scripts `menu.js`/`records.js` (mesmas rotas de asset).
  - `VENTURE_TYPE_LABELS` e `EMPTY_VALUE` (`tesouroDireto/ventures.ts`).
  - `ExportService` escopo `acoes` (já implementado).
- **Não reutilizado**: `tesouroDiretoToolbar/state.ts` — preso a `indexer` e `expires`; a página de Ações precisa de filtro por `type` e ordenação por `totalPrice`, logo terá `state.ts` próprio adaptado.
- **Contratos relevantes**: `IVariableIncomeVenture` (`category: "VARIABLE"`, `quantity`, `unitPrice`, `totalPrice`), `IVentureTracking.archived`, `IVentureSnapshot` (`currentUnitPrice`, `currentQuantityHeld`).

## 3. Architectural Options & Decision

### Option A: componentes copiados + `state.ts` próprio para Ações (escolhida)

- **Pros**: colunas/filtros/sort adaptados ao domínio de renda variável; componentes do Tesouro/Rendas intactos; lógica pura isolada e testável.
- **Cons**: `state.ts`/templates/CSS duplicados (~150 linhas específicas da página).

### Option B: reutilizar `tesouroDiretoToolbar/state.ts` (como Rendas Fixas)

- **Pros**: menos arquivos.
- **Cons**: filtro por `indexer` fica vazio e sort por `expires` não faz sentido para ações/FII — não atende aos requisitos.

### Option C: parametrizar os componentes compartilhados

- **Pros**: menos duplicação.
- **Cons**: exigiria alterar Tesouro/Rendas (fora do escopo) e aumentar o acoplamento.

> **Decision**: Option A. A tabela/toolbar novas reutilizam apenas lógica pura comum (`toTesouroDiretoRecordRows`, rótulos) e implementam seu próprio `state.ts` com filtro por `type`, sort `amount`/`totalPrice` e arquivados ao final. Modais, toast, scripts e exportação são compartilhados.

### Contratos internos (rascunho)

- `ACOES_TYPES = [VentureType.STOCK, VentureType.FII]`.
- `IAcoesToolbarState = { search: string; type?: VentureType; sort: "amount" | "totalPrice"; dir: "asc" | "desc" }`.
- `IAcoesToolbarView = { state; typeOptions: IToolbarOption[]; links: { amountHref; totalPriceHref; clearHref }; hasActiveFilters: boolean }`.
- `IAcoesTableRow = { id; name; internalCode?; typeLabel; quantityLabel; unitPriceLabel; amountLabel; profitabilityLabel; profitabilityTrend; archived; records: ITesouroDiretoRecordRow[] }`.
- `toAcoesTableRow(tracking)` usa guard de renda variável (`venture.category === "VARIABLE"`) para ler `quantity`/`unitPrice`; `totalPrice` é lido no `state.ts` apenas para ordenação.

## 4. Step-by-Step Execution Plan

- [x] **Step 1 — Testes (DEFAULT_EXECUTE Fase 2)**:
  - `acoesToolbar/state.test.ts`: `filterTrackings` por `type` (STOCK/FII) e por busca; `sortTrackings` por `totalPrice` (asc/desc) e arquivados sempre ao final; `parseToolbarState` (defaults e parse), `buildTypeOptions`, `hasActiveFilters`.
  - `acoesTable/index.test.ts`: `toAcoesTableRow` mapeia `quantidade`/`preço unitário`/`preço de compra`, `archived` e `records`; usa `—` quando não há snapshot.
- [x] **Step 2 — Tipos compartilhados**:
  - `src/views/types.ts`: adicionar `IAcoesTableRow`.
- [x] **Step 3 — Componentes de view (novos)**:
  - `acoesToolbar/state.ts`: parse/filtro por tipo/sort por totalPrice/buildTypeOptions/links/`toToolbarView`.
  - `acoesToolbar/index.ts`: config + re-export do `state`.
  - `acoesToolbar/view.eta`: `action="/acoes"`, seletor de `Tipo`, botões `Montante`/`Preço total`, export `scope=acoes`.
  - `acoesToolbar/styles.css`: cópia dos estilos da toolbar.
  - `acoesTable/index.ts`: config + `toAcoesTableRow`.
  - `acoesTable/view.eta`: colunas `Quantidade` e `Preço unitário`; registros e ações iguais (scripts compartilhados).
  - `acoesTable/styles.css`: cópia dos estilos da tabela.
  - `src/views/acoes/components/index.ts`: barrel.
  - `src/views/acoes/index.ts`: `ACOES_TYPES`.
- [x] **Step 4 — Página e controller**:
  - `src/views/acoes/view.eta`: título + toolbar + `newVentureModal` + tabela + toast + modais de registrar/excluir/arquivar + bundle Bootstrap.
  - `src/views/views.controller.ts`: `acoes(req?)` com `types: ACOES_TYPES`, toolbar/rows, `toNewVentureModalView("acoes")`, `extraStyles` e estado vazio.
  - `index.ts`: `/acoes` passando `req`.
  - `src/utils/staticAssets.ts`: incluir `acoesTable`/`acoesToolbar` em `viewStyles`.
- [x] **Step 5 — Validação**:
  - Testes do escopo (`state.test.ts`, `index.test.ts`), suíte completa e `tsc`.
  - Smoke em `PORT=3990` com cópia do DB: `/acoes` 200 apenas com STOCK/FII; filtro por tipo; ordenação Montante/Preço total; arquivados; modais; registro expandível; export `scope=acoes`; Tesouro/Rendas inalterados.
- [x] **Step 6 — Documentação e registro**:
  - Atualizar `PROJECT.md`/`ARCHITECTURE.md` e memória de views (nova ID).
  - Criar `.agents/plans/<plan-id>-execution.md`.

## 5. Verification & Testing Strategy

- **Commands to run**:
  - `bun test src/views/acoes/components`
  - `bun test`
  - `bunx tsc --noEmit`
- **Edge cases to verify**:
  - `/acoes` lista somente `STOCK`/`FII` (TREASURY e renda fixa fora).
  - Filtro por `Tipo` e busca por nome combinados.
  - Ordenação `Montante` e `Preço total` (asc/desc) com arquivados sempre ao final.
  - Arquivados: 33% de opacidade, ações desabilitadas, registro expandível.
  - Ações: registrar, editar e excluir registros; arquivar investimento.
  - Novo investimento com tipos limitados a `STOCK`/`FII`.
  - Exportar JSON/CSV/MD com `scope=acoes` e apenas renda variável.
  - Páginas Tesouro e Rendas Fixas sem alteração de comportamento.

## 6. Developer Feedback & Revisions

- [x] Plan approved by developer
- _Feedback log / Iteration notes_:
  - **Fase 2 (respostas literais)**:
    > 1. Sim
    > 2. Coloque o filtro para Tipo
    > 3. Troque expiração para preço total do investimento
    > 4. Sim
    > 5. Sim
    > 6. Sim
  - **Interpretação aplicada**: colunas adaptadas (`Quantidade`, `Preço unitário`); filtro por `Tipo` (`STOCK`/`FII`); sort `Montante` + `Preço total` (`totalPrice`); `ACOES_TYPES = [STOCK, FII]`; componentes em `src/views/acoes/components/`; export `scope=acoes`; rota com `req`; testes do mapper e do filtro por tipo; escopo funcional completo de Rendas Fixas.

## 7. TODO List (Execution Checklist)

> Mandatory (Phase 5). Each item must be atomic, verifiable and traceable to its source step in Section 4. This list is the single source of truth for execution progress: update it in the same iteration as any plan change.

### Step 1: Testes (antes da implementação)

- [x] `TODO-01` Criar `acoesToolbar/state.test.ts` cobrindo filtro por `type` e por busca.
- [x] `TODO-02` Em `acoesToolbar/state.test.ts`, cobrir `sortTrackings` por `totalPrice` (asc/desc) e arquivados ao final.
- [x] `TODO-03` Em `acoesToolbar/state.test.ts`, cobrir `parseToolbarState`, `buildTypeOptions` e `hasActiveFilters`.
- [x] `TODO-04` Criar `acoesTable/index.test.ts` cobrindo `toAcoesTableRow` (quantidade, preço unitário, archived, records, sem snapshot).
- [x] `TODO-05` Rodar `bun test src/views/acoes/components` e registrar as falhas esperadas.

### Step 2: Tipos compartilhados

- [x] `TODO-06` Em `src/views/types.ts`, adicionar `IAcoesTableRow`.

### Step 3: Componentes de view

- [x] `TODO-07` Criar `acoesToolbar/state.ts` adaptando parse, filtro por tipo, sort por totalPrice e links.
- [x] `TODO-08` Criar `acoesToolbar/index.ts` com a config e re-export do `state`.
- [x] `TODO-09` Criar `acoesToolbar/view.eta` com `action="/acoes"`, seletor de `Tipo`, botões `Montante`/`Preço total` e export `scope=acoes`.
- [x] `TODO-10` Criar `acoesToolbar/styles.css` copiando os estilos da toolbar.
- [x] `TODO-11` Criar `acoesTable/index.ts` com a config e `toAcoesTableRow`.
- [x] `TODO-12` Criar `acoesTable/view.eta` com colunas `Quantidade` e `Preço unitário` e scripts compartilhados.
- [x] `TODO-13` Criar `acoesTable/styles.css` copiando os estilos da tabela.
- [x] `TODO-14` Criar `src/views/acoes/components/index.ts` exportando tabela e toolbar.
- [x] `TODO-15` Em `src/views/acoes/index.ts`, exportar `ACOES_TYPES`.

### Step 4: Página e controller

- [x] `TODO-16` Em `src/views/acoes/view.eta`, compor toolbar, `newVentureModal`, tabela, toast, `registerSnapshotModal`, `deleteSnapshotModal`, `archiveVentureModal` e bundle Bootstrap.
- [x] `TODO-17` Em `views.controller.ts`, implementar `acoes(req?)` com `types`, toolbar, rows, `ventureModal` e `extraStyles`.
- [x] `TODO-18` Em `index.ts`, passar `req` para `viewsController.acoes(req)`.
- [x] `TODO-19` Em `staticAssets.ts`, adicionar `acoesToolbar` e `acoesTable` ao `viewStyles`.

### Step 5: Validação

- [x] `TODO-20` Rodar `bun test` e registrar as contagens.
- [x] `TODO-21` Rodar `bunx tsc --noEmit` e registrar o resultado.
- [x] `TODO-22` Smoke em `PORT=3990`: página 200, tipos corretos, filtro por tipo, ordenações, arquivados, modais e export `scope=acoes`.

### Step 6: Documentação e registro

- [x] `TODO-23` Atualizar `.agents/PROJECT.md` e `.agents/ARCHITECTURE.md` (página e componentes de Ações).
- [x] `TODO-24` Criar memória de views para a página de Ações e registrar a ID no `INDEX.md`.
- [x] `TODO-25` Criar o registro `.agents/plans/<plan-id>-execution.md`.
