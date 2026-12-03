# Implementation Plan: Arquivar investimento (soft delete via `DELETE /api/ventures`)

- **Plan ID**: archive-venture-flow
- **Status**: Done
- **Date**: 2026-11-18

## 1. Requirements & Objectives

- **Goal**: permitir arquivar um investimento pela opção “Arquivar” do menu da linha, com confirmação em modal, soft delete no backend e o investimento arquivado permanecendo visível na lista (transparência de 33%, sempre por último) porém desativado para registros e alterações.
- **Scope**:
  - Novo componente `archiveVentureModal`: mensagem “Deseja arquivar o investimento **&lt;nome&gt;**?” (nome em bold), `Cancelar` outline em `--app-tertiary` e `Arquivar` preenchido em `--app-danger`.
  - `DELETE /api/ventures` com JSON `{ ventureId }` → `VenturesService.softDelete` → `200 { venture }`; validações e erros no padrão do projeto (`ApiError.handle()`), com log detalhado no terminal.
  - Investimento arquivado continua no `tracking` e na tabela, com 33% de opacidade, ordenado após os ativos (mesmo com `sort`/`dir`/filtros) e com as ações do menu desabilitadas (o expandir registros continua funcionando).
  - Bloqueio de escrita em investimento arquivado: `POST /api/snapshots` (já bloqueado pelo `get` ativo) e `PATCH`/`DELETE` de snapshots passam a retornar `404` (“Venture não encontrada”), exibido no toast do client.
  - Client de arquivamento: sucesso → toast “Investimento arquivado com sucesso.”, fecha modal e recarrega; erro → toast genérico “Ocorreu um erro no servidor.”, fecha modal e recarrega.
- **Out of Scope**:
  - Desarquivar/`restore` pela UI, arquivamento em lote, exclusão definitiva.
  - Alterar o JSON de exportação (arquivados continuam fora).
  - Recálculo ou limpeza dos snapshots do investimento arquivado.
  - Paginação, i18n, autenticação/guards.
  - Alterações de `package.json`, `bun.lock`, `.env`, `.nvmrc` e `opencode.json`.

## 2. Codebase Audit & Context

- **Affected Files / Modules**:
  - `contracts/ventureTracking.ts` (Modify) — `archived: boolean` no tracking.
  - `src/repositories/ventures.ts` (Modify) — `getIncludingArchived(id)` e `getAllIncludingArchived()` (sem filtro de `deletedAt`), mantendo `get/getAll` ativos.
  - `src/api/services/ventures/ventures.types.ts` (Modify) — `IVenturesReader.getIncludingArchived`; `IVenturesRepository` herda; serviço expõe `getAllIncludingArchived`.
  - `src/api/services/ventures/ventures.service.ts` (Modify) — `getAllIncludingArchived()`; `softDelete` já existe.
  - `src/api/services/portfolio/portfolio.types.ts` + `portfolio.service.ts` (Modify) — `IPortfolioVenturesReader.getAllIncludingArchived()` e `listTracking` usando a leitura archive-aware.
  - `src/api/services/snapshots/snapshots.service.ts` (Modify) — `tracking` usa `getIncludingArchived` e devolve `archived`; `update`/`softDelete` validam `venturesReader.get(existing.ventureId)` antes de escrever.
  - `src/api/controllers/ventures/ventures.controller.ts` (Modify) — método `remove` com `log.error` e `ApiError.handle()`.
  - `src/api/controllers/ventures/ventures.controller.types.ts` (Modify) — `IVentureWriter.softDelete?`, `IVenturesController.remove`, payload de exclusão.
  - `src/api/controllers/ventures/ventures.utils.ts` (Modify) — `parseVentureDeletePayload`.
  - `index.ts` (Modify) — `DELETE` em `/api/ventures`.
  - `src/views/components/tesouroDiretoToolbar/state.ts` (Modify) — partição estável de arquivados ao final em `sortTrackings`.
  - `src/views/types.ts` (Modify) — `ITesouroDiretoTableRow.archived`.
  - `src/views/components/tesouroDiretoTable/index.ts` (Modify) — mapear `archived`.
  - `src/views/components/tesouroDiretoTable/view.eta` (Modify) — classe de linha arquivada, `disabled` nos itens do menu e `data-archive-venture` no item “Arquivar”.
  - `src/views/components/tesouroDiretoTable/styles.css` (Modify) — `opacity: 0.33` na linha e estilo de item desabilitado.
  - `src/views/components/archiveVentureModal/{index.ts,view.eta,styles.css,modal.js}` (Create) — modal de confirmação.
  - `src/views/components/index.ts`, `src/views/tesouroDireto/view.eta`, `src/views/views.controller.ts`, `src/utils/staticAssets.ts` (Modify) — wiring do novo modal.
  - `src/api/controllers/ventures/ventures.controller.test.ts` (Modify) — casos de `DELETE`.
  - `src/api/services/snapshots/snapshots.test.ts` (Modify) — fake com `getIncludingArchived`, `archived` no tracking e bloqueio de escrita.
  - `src/api/services/portfolio/portfolio.test.ts` e `src/api/services/export/export.test.ts` (Modify) — fixtures/portas com `archived`.
  - `src/views/components/tesouroDiretoToolbar/state.test.ts` (Modify) — arquivados ao final.
  - `src/views/components/tesouroDiretoTable/index.test.ts` (Create) — mapper marcando `archived`.
  - `.agents/PROJECT.md`, `.agents/memory/{SERVICES_MEMORY.md,REPOSITORIES_MEMORY.md,VIEWS_MEMORY.md}` (Modify) — documentação/memória.
- **Dependencies Required**: nenhuma nova.
- **Contexto relevante**:
  - `Repository`/`venturesRepository` já têm `softDelete` e `restore`; `get/getAll/patch/softDelete` filtram `deletedAt IS NULL`.
  - `SnapshotsService.save` usa `venturesReader.get` (ativo) → novo registro em arquivado já retorna `404`.
  - `SnapshotsService.tracking` hoje usa `get` (ativo) → precisa da leitura archive-aware para o arquivado continuar na tabela.
  - `applyToolbarState` = `filterTrackings` + `sortTrackings`; a partição de arquivados deve ocorrer no `sortTrackings` para valer com qualquer filtro.
  - O menu da linha é CSS-only (`<details>`) e o item “Arquivar” está inerte; ações desabilitadas via atributo `disabled` nos `<button>`.
  - `log.error` já existe e é reutilizável.

## 3. Architectural Options & Decision

### Option A: leituras archive-aware + `archived` no tracking

- **Pros**: mantém `get/getAll` ativos para escrita/export; arquivado continua renderizável com snapshots; regra de estado explícita no tracking.
- **Cons**: novos métodos em repositório/portas e campo obrigatório no contrato de tracking (atualiza fixtures de teste).

### Option B: mudar `get/getAll` para incluir arquivados

- **Pros**: menos métodos novos.
- **Cons**: muda a semântica usada por export e pela edição de venture; exige criar variantes “ativas” e repetir bloqueios.

### Option C: juntar arquivados apenas na view

- **Pros**: não altera o contrato.
- **Cons**: `snapshotsService.tracking` continuaria 404 para arquivados; exigiria consulta duplicada e lógica de merge na view.

> **Decision**: Option A. Escrita continua lendo apenas ativos (`get`), leitura de exibição usa `getIncludingArchived`/`getAllIncludingArchived`, e o estado viaja no `IVentureTracking.archived`. O modal é um componente novo (`archiveVentureModal`), conforme decisão do desenvolvedor.

### Contratos internos (rascunho)

- `IVenturesReader`: `get(id)`, `getAll()`, `getIncludingArchived(id)`.
- `VenturesService.getAllIncludingArchived(): Venture[]`.
- `IVentureTracking`: `archived: boolean`.
- `ITesouroDiretoTableRow`: `archived: boolean`.
- `IVentureWriter`: `create(data)`, `softDelete?(id): Venture` (opcional para preservar os stubs existentes; o controller valida a presença).
- `IVenturesController`: `create(req)`, `remove(req)`.
- Payload `DELETE /api/ventures`: `{ ventureId }` (JSON).

## 4. Step-by-Step Execution Plan

- [x] **Step 1 — Testes (DEFAULT_EXECUTE Fase 2, antes do código de produção)**:
  - `ventures.controller.test.ts`: `DELETE` 200 `{ venture }`; 400 para `ventureId` ausente/vazio; 404 propagado; log em falha.
  - `snapshots.test.ts`: fake com `getIncludingArchived`; `tracking` retorna `archived`; `update`/`softDelete` de snapshot em venture arquivada → `404` sem escrita.
  - `portfolio.test.ts` / `export.test.ts`: fixtures e portas com `archived`.
  - `state.test.ts`: arquivados ao final em `expires`/`amount` e nas duas direções.
  - `tesouroDiretoTable/index.test.ts`: `toTesouroDiretoTableRow` propaga `archived`.
- [x] **Step 2 — Backend**:
  - `venturesRepository`: `getIncludingArchived`/`getAllIncludingArchived` sem filtro de `deletedAt`.
  - `IVenturesReader` + `VenturesService.getAllIncludingArchived`.
  - `PortfolioService.listTracking` com a leitura archive-aware; `SnapshotsService.tracking` com `getIncludingArchived` e `archived`; `update`/`softDelete` com checagem de venture ativa (`404`).
  - `VenturesController.remove` + `IVentureWriter.softDelete?` + `parseVentureDeletePayload`.
  - `index.ts`: `DELETE` em `/api/ventures`.
  - `log.error` nas falhas de `DELETE`.
- [x] **Step 3 — UI/SSR**:
  - `sortTrackings`: arquivados sempre ao final (partição estável antes do comparador atual).
  - `ITesouroDiretoTableRow.archived` + mapper; `view.eta` com `venture-table__row--archived`, itens do menu `disabled` e `data-archive-venture`/`data-venture-*`; `styles.css` com `opacity: 0.33`.
  - `archiveVentureModal` (view com nome em `<strong>` preenchido por `textContent`, `Cancelar` outline `--app-tertiary`, `Arquivar` preenchido `--app-danger`; `modal.js` com `DELETE`, busy state, toast e reload).
  - Wiring: barrel, include na página do Tesouro, `extraStyles`, `viewStyles` e rota do script.
- [x] **Step 4 — Validação**:
  - Testes do escopo, suíte completa e `tsc`.
  - Smoke em `PORT=3999` com cópia do DB: arquivar, conferir ordem/opacidade, bloqueio de novo registro e de edição/exclusão, `DELETE` repetido → 404 e linhas de log.
- [x] **Step 5 — Documentação e registro**:
  - Atualizar `.agents/PROJECT.md` (rota `DELETE /api/ventures`).
  - Atualizar memórias de repositórios, serviços e views (estado arquivado, leituras archive-aware, modal, ordenação).
  - Criar `.agents/plans/<plan-id>-execution.md`.

## 5. Verification & Testing Strategy

- **Commands to run**:
  - `bun test src/api/controllers/ventures/ventures.controller.test.ts src/api/services/snapshots/snapshots.test.ts src/api/services/portfolio/portfolio.test.ts src/api/services/export/export.test.ts src/views/components/tesouroDiretoToolbar/state.test.ts src/views/components/tesouroDiretoTable/index.test.ts`
  - `bun test`
  - `bunx tsc --noEmit`
- **Edge cases to verify**:
  - `DELETE` sem `ventureId`/vazio → `400` (`details.field = ventureId`).
  - `DELETE` de venture inexistente ou já arquivada → `404`, sem escrita e com log.
  - `DELETE` bem-sucedido grava `deletedAt` e responde `200 { venture }`.
  - Arquivado aparece na lista, com `opacity: 0.33`, após todos os ativos e sem quebrar `sort`/`dir`/filtros.
  - Menu da linha arquivada com Registrar/Arquivar/Editar `disabled`; expandir registros continua funcional.
  - `POST /api/snapshots` em venture arquivada → `404`.
  - `PATCH`/`DELETE /api/snapshots` de snapshot de venture arquivada → `404` (“Venture não encontrada”) sem escrita, com toast no client.
  - Exportação continua excluindo arquivados.
  - Falha de rede/erro do servidor no arquivamento → toast genérico, modal fecha e página recarrega.

## 6. Developer Feedback & Revisions

- [x] Plan approved by developer
- _Feedback log / Iteration notes_:
  - **Fase 2 (respostas literais)**:
    > 1. Sim
    > 2. Sim
    > 3. Sim, mas o client deve avisar que o investimento em questão não existe via toast
    > 4. Sim
    > 5. Sim
    > 6. Recomendado
    > 7. novo componente
    > 8. Fora do escopo
    > 9. Sim
  - Interpretação aplicada: `/api/ventures` com `{ ventureId }`; leituras archive-aware; bloqueio de escrita em arquivado com toast exibindo “Venture não encontrada”; menu desabilitado; ordenação com arquivados ao final; toast genérico para falha do arquivamento; modal novo; export inalterado; `200 { venture }` e `404` na repetição.

## 7. TODO List (Execution Checklist)

> Mandatory (Phase 5). Each item must be atomic, verifiable and traceable to its source step in Section 4. This list is the single source of truth for execution progress: update it in the same iteration as any plan change.

### Step 1: Testes (antes da implementação)

- [x] `TODO-01` Em `ventures.controller.test.ts`, escrever `DELETE` 200 `{ venture }` e delegação de `ventureId`.
- [x] `TODO-02` Em `ventures.controller.test.ts`, escrever 400 para `ventureId` ausente/vazio, 404 propagado e asserção de log (`spyOn(console, "error")`).
- [x] `TODO-03` Em `snapshots.test.ts`, atualizar o fake de `IVenturesReader` com `getIncludingArchived`.
- [x] `TODO-04` Em `snapshots.test.ts`, escrever `tracking` retornando `archived: true` para venture arquivada.
- [x] `TODO-05` Em `snapshots.test.ts`, escrever `update`/`softDelete` de snapshot em venture arquivada → 404 sem chamar `patch`/`softDelete`.
- [x] `TODO-06` Em `portfolio.test.ts` e `export.test.ts`, atualizar fixtures de `IVentureTracking` com `archived` e o fake de ventures com `getAllIncludingArchived`.
- [x] `TODO-07` Em `state.test.ts`, escrever casos de arquivados ao final em `expires`/`amount` e `asc`/`desc`.
- [x] `TODO-08` Criar `src/views/components/tesouroDiretoTable/index.test.ts` cobrindo `archived` no mapper.
- [x] `TODO-09` Rodar os testes do escopo e registrar as falhas esperadas.

### Step 2: Backend

- [x] `TODO-10` Em `src/repositories/ventures.ts`, adicionar `getIncludingArchived(id)` e `getAllIncludingArchived()` sem filtro de `deletedAt`.
- [x] `TODO-11` Em `ventures.types.ts`, adicionar `getIncludingArchived` a `IVenturesReader`.
- [x] `TODO-12` Em `ventures.service.ts`, adicionar `getAllIncludingArchived()`.
- [x] `TODO-13` Em `portfolio.types.ts`, adicionar `getAllIncludingArchived` a `IPortfolioVenturesReader`.
- [x] `TODO-14` Em `portfolio.service.ts`, usar `getAllIncludingArchived` em `listTracking`.
- [x] `TODO-15` Em `snapshots.service.ts`, `tracking` usar `getIncludingArchived` e devolver `archived` (`deletedAt !== null`).
- [x] `TODO-16` Em `snapshots.service.ts`, `update`/`softDelete` validarem a venture ativa via `venturesReader.get` antes da escrita.
- [x] `TODO-17` Em `ventures.controller.types.ts`, adicionar `softDelete?` a `IVentureWriter`, `IVenturesController.remove` e o payload de exclusão.
- [x] `TODO-18` Em `ventures.utils.ts`, criar `parseVentureDeletePayload` (ventureId obrigatório).
- [x] `TODO-19` Em `ventures.controller.ts`, implementar `remove` com `200 { venture }`, `log.error` e `ApiError.handle()`.
- [x] `TODO-20` Em `index.ts`, adicionar `DELETE` na rota `/api/ventures`.
- [x] `TODO-21` Em `contracts/ventureTracking.ts`, adicionar `archived: boolean`.
- [x] `TODO-22` Rodar os testes de backend e registrar o resultado.

### Step 3: UI/SSR

- [x] `TODO-23` Em `state.ts`, fazer `sortTrackings` colocar arquivados ao final preservando a ordem interna.
- [x] `TODO-24` Em `src/views/types.ts`, adicionar `archived` a `ITesouroDiretoTableRow`.
- [x] `TODO-25` Em `tesouroDiretoTable/index.ts`, mapear `archived`.
- [x] `TODO-26` Em `tesouroDiretoTable/view.eta`, adicionar `venture-table__row--archived`, `disabled` nos itens do menu quando arquivado e `data-archive-venture`/`data-venture-id`/`data-venture-name` no item “Arquivar”.
- [x] `TODO-27` Em `tesouroDiretoTable/styles.css`, aplicar `opacity: 0.33` na linha arquivada e estilo de item desabilitado.
- [x] `TODO-28` Criar `archiveVentureModal/index.ts` no padrão `IViewConfig`.
- [x] `TODO-29` Criar `archiveVentureModal/view.eta` com mensagem, `<strong id="archiveVentureName">`, `Cancelar` outline e `Arquivar` preenchido.
- [x] `TODO-30` Criar `archiveVentureModal/styles.css` com `--app-tertiary` no `Cancelar` e `--app-danger` no `Arquivar`.
- [x] `TODO-31` Criar `archiveVentureModal/modal.js` com `DELETE`, busy state, toast de sucesso/erro genérico, fechar e recarregar.
- [x] `TODO-32` Em `src/views/components/index.ts`, exportar `archiveVentureModal`.
- [x] `TODO-33` Em `src/views/tesouroDireto/view.eta`, incluir o `archiveVentureModal`.
- [x] `TODO-34` Em `src/views/views.controller.ts`, adicionar `archiveVentureModal.style` ao `extraStyles`.
- [x] `TODO-35` Em `src/utils/staticAssets.ts`, adicionar `archiveVentureModal` ao `viewStyles` e a rota do `modal.js`.

### Step 4: Validação

- [x] `TODO-36` Rodar `bun test` e registrar as contagens.
- [x] `TODO-37` Rodar `bunx tsc --noEmit` e registrar o resultado.
- [x] `TODO-38` Smoke em `PORT=3999` com cópia do DB: arquivar, ordem/opacidade, bloqueios de registro/edição/exclusão, `DELETE` repetido e logs.

### Step 5: Documentação e registro

- [x] `TODO-39` Atualizar `.agents/PROJECT.md` com `DELETE /api/ventures`.
- [x] `TODO-40` Atualizar `REPOSITORIES_MEMORY`, `SERVICES_MEMORY` e `VIEWS_MEMORY` (estado arquivado, leituras archive-aware, modal, ordenação).
- [x] `TODO-41` Criar o registro `.agents/plans/<plan-id>-execution.md` conforme DEFAULT_EXECUTE Fase 5.
