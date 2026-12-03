# Implementation Plan: Página de Rendas Fixas

- **Plan ID**: `add-fixed-income-page`
- **Status**: Done
- **Date**: 2026-11-19

## 1. Requirements & Objectives

- **Goal**: criar a página `/rendas-fixas` com o mesmo fluxo do Tesouro Direto (tabela, filtros, busca, ordenação, exportação, novo investimento, registrar/editar/excluir/arquivar registros e listagem de registros), aplicado aos investimentos de renda fixa não-Tesouro (CDB, LCI, LCA, CRA).
- **Scope**:
  - Componentes de view copiados para `src/views/rendasFixas/components/` (`rendasFixasTable` e `rendasFixasToolbar`), sem modificar os originais do Tesouro.
  - Página `src/views/rendasFixas/view.eta` composta com toolbar, tabela, `newVentureModal` (config `rendas-fixas` já existente), modais de registrar/excluir/arquivar e toast.
  - `ViewsController.rendasFixas(req?)` e rota passando `req` (filtros/ordenação).
  - `PortfolioServiceInput` com `types?: VentureType[]` para listar CDB/LCI/LCA/CRA numa só chamada.
  - Exportação na toolbar com `scope=rendas-fixas` (backend já suporta).
  - Mesmo comportamento de arquivados (33%, sempre por último, menu desabilitado), registro/edição/exclusão e estado vazio.
- **Out of Scope**:
  - Página de Ações e alterações nela.
  - Mudanças no layout/design (mesmo visual do Tesouro).
  - Novos campos de domínio, nova tabela ou migração.
  - Testes de SSR/UI (mantém o padrão do projeto).
  - Alterações em `package.json`, `bun.lock`, `.env`, `.nvmrc` e `opencode.json`.

## 2. Codebase Audit & Context

- **Affected Files / Modules**:
  - `src/api/services/portfolio/portfolio.types.ts` (Modify) — `PortfolioServiceInput.types?: VentureType[]`.
  - `src/api/services/portfolio/portfolio.service.ts` (Modify) — filtro por `type` e/ou `types`.
  - `src/api/services/portfolio/portfolio.test.ts` (Modify) — casos de `types`.
  - `src/views/rendasFixas/index.ts` (Modify) — exportar `RENDAS_FIXAS_TYPES` (CDB, LCI, LCA, CRA).
  - `src/views/rendasFixas/view.eta` (Modify) — composição completa da página.
  - `src/views/rendasFixas/components/index.ts` (Create) — barrel dos componentes.
  - `src/views/rendasFixas/components/rendasFixasTable/{index.ts,view.eta,styles.css}` (Create) — cópia adaptada da tabela.
  - `src/views/rendasFixas/components/rendasFixasToolbar/{index.ts,view.eta,styles.css}` (Create) — cópia adaptada da toolbar.
  - `src/views/views.controller.ts` (Modify) — `rendasFixas(req?)`.
  - `index.ts` (Modify) — passar `req` para `rendasFixas`.
  - `src/utils/staticAssets.ts` (Modify) — `viewStyles` com os novos componente.
  - `.agents/PROJECT.md`, `.agents/ARCHITECTURE.md` (Modify) — página e componentes.
  - `.agents/memory/VIEWS_MEMORY.md` e `.agents/memory/SERVICES_MEMORY.md` (Modify) — página, componentes e filtro `types`.
- **Dependencies Required**: nenhuma.
- **Compartilhado (sem copiar/modificar)**: `src/views/components/tesouroDiretoToolbar/state.ts`, `src/views/components/tesouroDiretoTable/records.ts`, `src/views/tesouroDireto/ventures.ts` (rótulos/guards), tipos `ITesouroDiretoTableRow`/`ITesouroDiretoRecordRow`, scripts `menu.js`/`records.js` (mesmas rotas de asset).
- **Reutilizado (sem cópia)**: `newVentureModal`, `registerSnapshotModal`, `deleteSnapshotModal`, `archiveVentureModal`, `toast`.
- **Já pronto**: `ExportService` escopo `rendas-fixas`; `newVentureModal` config `rendas-fixas` (CDB/LCI/LCA/CRA); `VenturesService`/`SnapshotsService` genéricos.

## 3. Architectural Options & Decision

### Option A: view copiada + lógica pura compartilhada (escolhida)

- **Pros**: separação dos templates/CSS por página; sem duplicar `state`/`records`/rótulos; originais intactos.
- **Cons**: `view.eta`/`styles.css` duplicados (específicos da página).

### Option B: copiar também `state.ts`/`records.ts`

- **Pros**: isolamento total.
- **Cons**: ~250 linhas duplicadas e correções em dobro.

### Option C: parametrizar os componentes do Tesouro

- **Pros**: menos arquivos.
- **Cons**: exigiria modificar os originais, contrariando o pedido.

> **Decision**: Option A. A tabela/toolbar novas apenas re-exportam `toTesouroDiretoTableRow` (como `toRendasFixasTableRow`) e as funções de estado; templates/CSS/config são cópias adaptadas (rotas, `action`, `scope=rendas-fixas`). Modais e toast reutilizados.

### Contratos internos (rascunho)

- `PortfolioServiceInput: { type?: VentureType; types?: VentureType[] }` — se ambos vierem, aplica os dois filtros (interseção).
- `RENDAS_FIXAS_TYPES = [CDB, LCI, LCA, CRA]`.
- `rendasFixasTable = { template: "rendasFixas/components/rendasFixasTable/view", style, stylePath }`.
- `rendasFixasToolbar = { template: "rendasFixas/components/rendasFixasToolbar/view", style, stylePath }`.
- `toRendasFixasTableRow` = re-export de `toTesouroDiretoTableRow`.

## 4. Step-by-Step Execution Plan

- [x] **Step 1 — Testes (DEFAULT_EXECUTE Fase 2)**:
  - `portfolio.test.ts`: `types` filtra por inclusão (só os tipos pedidos); `type` continua funcionando; `type` + `types` aplica interseção; `types: []` retorna vazio.
- [x] **Step 2 — Backend (service)**:
  - `portfolio.types.ts`: adicionar `types?: VentureType[]`.
  - `portfolio.service.ts`: filtrar por `type` e `types` (inclusão).
- [x] **Step 3 — Componentes de view (novos)**:
  - `rendasFixasTable/index.ts`: config + `export { toTesouroDiretoTableRow as toRendasFixasTableRow }`.
  - `rendasFixasTable/view.eta`: cópia da tabela do Tesouro (colunas, ações, `data-*`, scripts compartilhados).
  - `rendasFixasTable/styles.css`: cópia do CSS da tabela.
  - `rendasFixasToolbar/index.ts`: config + re-export das funções de `state` e dos tipos.
  - `rendasFixasToolbar/view.eta`: cópia adaptada (`action="/rendas-fixas"`, export `scope=rendas-fixas`).
  - `rendasFixasToolbar/styles.css`: cópia do CSS da toolbar.
  - `rendasFixas/components/index.ts`: barrel.
  - `src/views/rendasFixas/index.ts`: `RENDAS_FIXAS_TYPES`.
- [x] **Step 4 — Página e controller**:
  - `src/views/rendasFixas/view.eta`: título + toolbar + modal novo investimento + tabela + toast + modais de registrar/excluir/arquivar + bundle Bootstrap.
  - `src/views/views.controller.ts`: `rendasFixas(req?)` com `types`, toolbar, rows, `toNewVentureModalView("rendas-fixas")` e `extraStyles`.
  - `index.ts`: `rendasFixas(req)`.
  - `src/utils/staticAssets.ts`: incluir `rendasFixasToolbar`/`rendasFixasTable` em `viewStyles`.
- [x] **Step 5 — Validação**:
  - Testes do escopo, suíte completa, `tsc`.
  - Smoke em `PORT=3990` com cópia do DB: `/rendas-fixas` 200 com apenas CDB/LCI/LCA/CRA, toolbar/export/novo investimento e modais; filtros/ordenação; export `scope=rendas-fixas`.
- [x] **Step 6 — Documentação e registro**:
  - Atualizar `PROJECT.md`/`ARCHITECTURE.md` e memórias de views/services.
  - Criar `.agents/plans/<plan-id>-execution.md`.

## 5. Verification & Testing Strategy

- **Commands to run**:
  - `bun test src/api/services/portfolio/portfolio.test.ts`
  - `bun test`
  - `bunx tsc --noEmit`
- **Edge cases to verify**:
  - `/rendas-fixas` lista somente `CDB`, `LCI`, `LCA` e `CRA` (TREASURY e variáveis fora).
  - Filtros por busca/indexador, ordenação (`expires`/`amount`, `asc`/`desc`) e estado vazio com as mesmas mensagens.
  - Arquivados: 33% de opacidade, ao final, ações desabilitadas, registro expandível.
  - Ações: registrar, editar e excluir registros; arquivar investimento (modal reutilizado).
  - Novo investimento com tipos limitados a CDB/LCI/LCA/CRA.
  - Exportar JSON/CSV/MD com `scope=rendas-fixas` e apenas os investimentos do escopo.
  - `type` e `types` no `PortfolioService` (interseção e lista vazia).
  - Sem alteração de comportamento nas páginas Tesouro/Ações.

## 6. Developer Feedback & Revisions

- [x] Plan approved by developer
- _Feedback log / Iteration notes_:
  - **Fase 2 (respostas literais)**:
    > 1. Sim
    > 2. views/rendasFixas/components
    > 3. Compartilhe
    > 4. Reutilizar se possível
    > 5. Sim
    > 6. Sim, mesmo layout e comportamento
    > 7. Sim
    > 8. Sim
  - **Interpretação aplicada**: filtro `types` no `PortfolioService`; componentes em `src/views/rendasFixas/components/`; lógica pura compartilhada; modais/toast reutilizados; export `scope=rendas-fixas`; mesmo layout/comportamento; testes só do filtro; rota passa `req`.

## 7. TODO List (Execution Checklist)

> Mandatory (Phase 5). Each item must be atomic, verifiable and traceable to its source step in Section 4. This list is the single source of truth for execution progress: update it in the same iteration as any plan change.

### Step 1: Testes (antes da implementação)

- [x] `TODO-01` Em `portfolio.test.ts`, escrever `types` filtrando por inclusão.
- [x] `TODO-02` Em `portfolio.test.ts`, escrever `type` + `types` aplicando interseção.
- [x] `TODO-03` Em `portfolio.test.ts`, escrever `types: []` retornando vazio.
- [x] `TODO-04` Rodar os testes do escopo e registrar as falhas esperadas.

### Step 2: Backend

- [x] `TODO-05` Em `portfolio.types.ts`, adicionar `types?: VentureType[]` a `PortfolioServiceInput`.
- [x] `TODO-06` Em `portfolio.service.ts`, aplicar os filtros de `type` e `types`.
- [x] `TODO-07` Rodar os testes do portfolio e registrar o resultado.

### Step 3: Componentes de view

- [x] `TODO-08` Em `src/views/rendasFixas/index.ts`, exportar `RENDAS_FIXAS_TYPES`.
- [x] `TODO-09` Criar `rendasFixasTable/index.ts` com `rendasFixasTable` e `toRendasFixasTableRow` (re-export).
- [x] `TODO-10` Criar `rendasFixasTable/view.eta` copiando a tabela do Tesouro e ajustando os caminhos de include/scripts compartilhados.
- [x] `TODO-11` Criar `rendasFixasTable/styles.css` copiando o CSS da tabela.
- [x] `TODO-12` Criar `rendasFixasToolbar/index.ts` com `rendasFixasToolbar` e re-export das funções/tipos de `state`.
- [x] `TODO-13` Criar `rendasFixasToolbar/view.eta` com `action="/rendas-fixas"` e export `scope=rendas-fixas`.
- [x] `TODO-14` Criar `rendasFixasToolbar/styles.css` copiando o CSS da toolbar.
- [x] `TODO-15` Criar `src/views/rendasFixas/components/index.ts` exportando tabela e toolbar.

### Step 4: Página e controller

- [x] `TODO-16` Em `src/views/rendasFixas/view.eta`, compor toolbar, `newVentureModal`, tabela, toast, `registerSnapshotModal`, `deleteSnapshotModal`, `archiveVentureModal` e bundle Bootstrap.
- [x] `TODO-17` Em `views.controller.ts`, implementar `rendasFixas(req?)` com `types`, toolbar, rows e `extraStyles`.
- [x] `TODO-18` Em `index.ts`, passar `req` para `viewsController.rendasFixas(req)`.
- [x] `TODO-19` Em `staticAssets.ts`, adicionar `rendasFixasToolbar` e `rendasFixasTable` ao `viewStyles`.

### Step 5: Validação

- [x] `TODO-20` Rodar `bun test` e registrar as contagens.
- [x] `TODO-21` Rodar `bunx tsc --noEmit` e registrar o resultado.
- [x] `TODO-22` Smoke em `PORT=3990`: página 200, tipos corretos, filtros/ordenação, arquivados, modais e export `scope=rendas-fixas`.

### Step 6: Documentação e registro

- [x] `TODO-23` Atualizar `.agents/PROJECT.md` e `.agents/ARCHITECTURE.md` (página e componentes).
- [x] `TODO-24` Atualizar memórias de views/services (componentes novos e filtro `types`).
- [x] `TODO-25` Criar o registro `.agents/plans/<plan-id>-execution.md`.
