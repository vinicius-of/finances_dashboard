# Implementation Plan: Exportação de investimentos (JSON, CSV e MD)

- **Plan ID**: add-investment-export
- **Status**: Done
- **Date**: 2026-11-19

## 1. Requirements & Objectives

- **Goal**: permitir exportar, pela página do Tesouro Direto, todos os investimentos daquele escopo (com seus registros) em JSON, CSV ou MD, por download gerado no backend.
- **Scope**:
  - Dropdown “Exportar” na toolbar do Tesouro com as opções **JSON**, **CSV** e **MD** (âncoras GET; sem JS de aplicação).
  - Endpoints `GET /api/export/json`, `GET /api/export/csv` e `GET /api/export/md`, todos exigindo `?scope=tesouro-direto|rendas-fixas|acoes` e respondendo com `Content-Disposition: attachment; filename="<YYYY-MM-DD>_<scope>.<ext>"`.
  - Exportação sempre limitada ao escopo informado (nunca a carteira inteira), incluindo investimentos arquivados (com flag `archived`).
  - JSON hierárquico: `{ exportedAt, scope, investments: [ { ...atributos do investimento, archived, records: [ ... ] } ] }`, sem `createdAt`/`updatedAt` (nem do investimento nem dos registros) e com valores monetários em **reais e centavos**.
  - CSV: `;` + BOM UTF-8, cabeçalhos `snake_case`, seções `investment` e `record` com `investment_index`/`record_index`, valores em reais (decimal com ponto) **e** centavos (inteiro).
  - MD: relatório com `# Exportação — <scope> (<data>)`, seção por investimento (tabela de atributos, incluindo arquivado) e `### Registros` (tabela).
  - Erros: `400` para `scope` inválido/ausente, `404` para escopo sem investimentos, `500` inesperado logado com `log.error`.
- **Out of Scope**:
  - Exportar Rendas Fixas e Ações pela UI (botão só no Tesouro; escopos mapeados no backend para uso futuro).
  - Importação (botão “Importar” continua inerte).
  - Filtros da toolbar na exportação (exporta todo o escopo, ignorando busca/indexador/ordenação).
  - Compactação (`.zip`), múltiplos arquivos, agendamento ou envio por e-mail.
  - Alterações de `package.json`, `bun.lock`, `.env`, `.nvmrc` e `opencode.json`.

## 2. Codebase Audit & Context

- **Affected Files / Modules**:
  - `src/api/services/export/export.types.ts` (Modify) — escopos, formatos, descritor de arquivo, portas.
  - `src/api/services/export/export.scopes.ts` (Create) — `scope` → filtro de `Venture` e rótulos/extensões.
  - `src/api/services/export/export.mappers.ts` (Modify) — mapeamento de venture/registro com reais + centavos e sem `createdAt`/`updatedAt`.
  - `src/api/services/export/export.formatters.ts` (Create) — `toExportJson`, `toExportCsv`, `toExportMarkdown`.
  - `src/api/services/export/export.service.ts` (Rewrite) — `execute({ scope, format })` → `{ filename, contentType, content }`.
  - `src/api/services/export/export.utils.ts` (Keep/Modify) — se necessário, helpers de CSV/escape.
  - `src/api/controllers/export/{export.controller.ts,export.controller.types.ts,export.utils.ts,export.errors.ts,index.ts}` (Create) — controller HTTP dos 3 endpoints.
  - `index.ts` (Modify) — instanciar `ExportService`/`ExportController` e registrar as 3 rotas.
  - `src/views/components/tesouroDiretoToolbar/view.eta` (Modify) — botão “Exportar” vira dropdown Bootstrap com 3 âncoras.
  - `src/views/components/tesouroDiretoToolbar/styles.css` (Modify) — ajuste visual do dropdown na toolbar.
  - `src/api/services/export/export.test.ts` (Rewrite) — casos de formato/escopo/arquivo.
  - `src/api/controllers/export/export.controller.test.ts` (Create) — 200/400/404/log.
  - `.agents/PROJECT.md`, `.agents/memory/{SERVICES_MEMORY.md,VIEWS_MEMORY.md,CONTRACTS_MEMORY.md}` (Modify) — rotas, formatos e memória.
- **Dependencies Required**: nenhuma nova (Bun, Eta, Bootstrap já presentes).
- **Contexto relevante**:
  - `ExportService` atual não está roteado nem instanciado; devolve `Response` JSON com `ventures`/`snapshots`/`tracking`/`summary` (2 testes) e **será substituído**.
  - `venturesService.getAllIncludingArchived()` já existe (arquivados visíveis); `snapshotsService.tracking(id)` resolve ativos e arquivados com snapshots ordenados.
  - `centsToReais` e `toDateOnly` ficam em `src/api/services/mappers.ts`.
  - `LogSource` para download é `"file"`; `log.error` já existe.
  - Só a página do Tesouro renderiza a toolbar; o bundle Bootstrap já é carregado nela (dropdown funciona).
  - Escopos: `tesouro-direto` → `type === TREASURY`; `rendas-fixas` → `category === FIXED && type !== TREASURY`; `acoes` → `category === VARIABLE`.

## 3. Architectural Options & Decision

### Option A: service devolve descritor de arquivo + formatters puros

- **Pros**: conteúdo/headers testáveis sem `Response`; separação entre carregamento, escopo e serialização; controller fino.
- **Cons**: cria mais um módulo (`export.formatters.ts`) e um tipo de retorno.

### Option B: service devolve `Response` (padrão atual)

- **Pros**: menos camadas; segue o `ExportService` atual.
- **Cons**: testes precisam ler/parsear `Response`; HTTP dentro do serviço.

### Option C: formatar no controller

- **Pros**: service só entrega dados.
- **Cons**: lógica de apresentação no controller; duplicação entre os 3 formatos.

> **Decision**: Option A. `ExportService.execute({ action: "download", scope, format })` devolve `IExportFile { filename, contentType, content }`; o `ExportController` converte em `Response` com `Content-Disposition`. Formatters puros (`toExportJson`, `toExportCsv`, `toExportMarkdown`) recebem os investimentos já filtrados.

### Contratos internos (rascunho)

- `ExportScope = "tesouro-direto" | "rendas-fixas" | "acoes"`.
- `ExportFormat = "json" | "csv" | "md"`.
- `IExportFile { filename: string; contentType: string; content: string }`.
- `ExportServiceInput = { action: "download"; scope: ExportScope; format: ExportFormat }`.
- JSON: `IExportJsonDocument { exportedAt: string; scope: ExportScope; investments: IExportInvestment[] }`; `IExportInvestment = { ...atributos do investimento, archived, records: IExportRecord[] }` (sem `createdAt`/`updatedAt`; monetários em `*` reais e `*Cents` inteiro).
- CSV: dois cabeçalhos no mesmo arquivo (`section=investment` e `section=record`), `investment_index` ligando registro → investimento.
- Rotas: `GET /api/export/json|csv|md`, query `scope` obrigatória.

## 4. Step-by-Step Execution Plan

- [x] **Step 1 — Testes (DEFAULT_EXECUTE Fase 2)**:
  - `export.test.ts`: JSON hierárquico sem `createdAt`/`updatedAt`, monetários em reais + `*Cents`, `archived`; CSV com BOM/`;`/cabeçalhos/índices/quoting; MD com títulos e tabelas; nome do arquivo e `contentType` por formato; filtro por escopo; `400` escopo inválido e `404` sem dados.
  - `export.controller.test.ts`: 200 com `Content-Disposition`/`Content-Type`, 400, 404 e log (`spyOn(console, "error")`).
- [x] **Step 2 — Domínio/serialização**:
  - `export.types.ts` + `export.scopes.ts` (mapa escopo → filtro/rótulo).
  - `export.mappers.ts`: venture e registro com reais + `*Cents`, sem timestamps; `archived` do tracking.
  - `export.formatters.ts`: JSON, CSV (RFC 4180, `;`, BOM) e Markdown.
  - `export.service.ts`: carregar `getAllIncludingArchived`, filtrar escopo, montar `records` via `tracking`, validar escopo/vazio e devolver `IExportFile`.
- [x] **Step 3 — HTTP**:
  - `ExportController` com `json/csv/md` (ou `download(req, format)`), parse de `scope`, `200` com headers e `log.error` em falhas.
  - `index.ts`: instanciar e registrar as 3 rotas com `withRequestLog("file", ...)`.
- [x] **Step 4 — UI**:
  - `tesouroDiretoToolbar/view.eta`: botão “Exportar” com `data-bs-toggle="dropdown"` e itens JSON/CSV/MD apontando para `/api/export/<formato>?scope=tesouro-direto`.
  - `styles.css`: ajustar alinhamento/posição do dropdown na toolbar.
- [x] **Step 5 — Validação**:
  - Testes do escopo, suíte completa, `tsc`.
  - Smoke em `PORT=3994` com cópia do DB: baixar os 3 formatos, checar `Content-Disposition`, conteúdo e erros 400/404.
- [x] **Step 6 — Documentação e registro**:
  - `.agents/PROJECT.md` (rotas de export).
  - Memórias de serviços/views/contratos (formatos, escopos, download).
  - Criar `.agents/plans/<plan-id>-execution.md`.

## 5. Verification & Testing Strategy

- **Commands to run**:
  - `bun test src/api/services/export/export.test.ts src/api/controllers/export/export.controller.test.ts`
  - `bun test`
  - `bunx tsc --noEmit`
- **Edge cases to verify**:
  - `scope` ausente/inválido → `400` (`details.field = scope`).
  - Escopo sem investimentos → `404` (mesmo com filtros de UI ativos).
  - Arquivados incluídos com `archived: true` (JSON/CSV/MD).
  - JSON: registros aninhados por investimento, sem `createdAt`/`updatedAt`, datas `YYYY-MM-DD`, monetários em reais e `*Cents`, opcionais `null`.
  - CSV: BOM + `;`, dois cabeçalhos (`investment`/`record`), `investment_index`/`record_index`, campos com `;`/aspas/quebras de linha corretamente escapados, células vazias para campos ausentes.
  - MD: título com escopo e data, seção por investimento, tabela de registros, indicador de arquivado, monetários em BRL + centavos.
  - Nome do arquivo `YYYY-MM-DD_<scope>.<ext>` e `Content-Type` correto (`application/json`, `text/csv; charset=utf-8`, `text/markdown; charset=utf-8`).
  - Valores monetários nunca negativos? (custos podem ser negativos em `grossProfit`) — preservar sinal.
  - Erro inesperado → `500`/`ApiError` + log detalhado.

## 6. Developer Feedback & Revisions

- [x] Plan approved by developer
- _Feedback log / Iteration notes_:
  - **Fase 2 (respostas literais)**:
    > 1. Sim
    > 2. Sim
    > 3. Não, os records devem ficar dentro de seus respectivos investments no caso de JSON. Assim facilita a organização e hierarquia entre eles. Sim, sem createdAt e updatedAt.
    > 4. Exportar em reais e em centavos.
    > 5. Sim; Sim
    > 6. Sim
    > 7. Não, os investimentos arquivados devem ser exportados também com a flag indicando que estão arquivado.
    > 8. Recomendado
    > 9. Adicionar somente no Tesouro direto
    > 10. Sim
  - **Interpretação aplicada**: `?scope=` + todos do escopo; nome `YYYY-MM-DD_<scope>.<ext>`; JSON com `records` aninhados e sem `createdAt`/`updatedAt`; **reais e centavos simultaneamente** (campos `*Cents`); CSV `;`+BOM+snake_case+decimal com ponto; MD com seções; arquivados incluídos com flag; âncoras GET; botão só no Tesouro; `ApiError` 400/404 e substituição do `ExportService` atual.

## 7. TODO List (Execution Checklist)

> Mandatory (Phase 5). Each item must be atomic, verifiable and traceable to its source step in Section 4. This list is the single source of truth for execution progress: update it in the same iteration as any plan change.

### Step 1: Testes (antes da implementação)

- [x] `TODO-01` Em `export.test.ts`, escrever JSON: `exportedAt`, `scope`, `investments` com `records` aninhados, sem `createdAt`/`updatedAt`.
- [x] `TODO-02` Em `export.test.ts`, escrever JSON com monetários em reais e `*Cents` e `archived` do tracking.
- [x] `TODO-03` Em `export.test.ts`, escrever CSV: BOM, delimitador `;`, cabeçalho de investimentos, linhas `investment,<i>` e cabeçalho/linhas `record,<i>,<j>`.
- [x] `TODO-04` Em `export.test.ts`, escrever CSV com escape de `;`, aspas e quebras de linha em `notes` e células vazias para opcionais.
- [x] `TODO-05` Em `export.test.ts`, escrever MD com título, seção por investimento, tabela de atributos e `### Registros`.
- [x] `TODO-06` Em `export.test.ts`, escrever nome do arquivo `YYYY-MM-DD_<scope>.<ext>` e `contentType` por formato.
- [x] `TODO-07` Em `export.test.ts`, escrever filtro por escopo (TREASURY/FIXED não-TREASURY/VARIABLE) e inclusão de arquivados.
- [x] `TODO-08` Em `export.test.ts`, escrever `400` para escopo inválido/ausente e `404` para escopo sem investimentos.
- [x] `TODO-09` Criar `export.controller.test.ts` cobrindo 200 com headers, 400, 404 e log de falha.
- [x] `TODO-10` Rodar os testes do escopo e registrar as falhas esperadas.

### Step 2: Domínio e serialização

- [x] `TODO-11` Em `export.types.ts`, definir `ExportScope`, `ExportFormat`, `IExportFile`, input/output e portas.
- [x] `TODO-12` Criar `export.scopes.ts` com o mapa escopo → filtro de `Venture` e metadados (rótulo/extensão).
- [x] `TODO-13` Em `export.mappers.ts`, mapear venture com reais + `*Cents`, sem `createdAt`/`updatedAt`, incluindo `archived`.
- [x] `TODO-14` Em `export.mappers.ts`, mapear registro com reais + `*Cents`, sem `createdAt`/`updatedAt`, datas `YYYY-MM-DD`.
- [x] `TODO-15` Criar `export.formatters.ts` com `toExportJson`.
- [x] `TODO-16` Em `export.formatters.ts`, criar `toExportCsv` (BOM, `;`, RFC 4180, seções e índices).
- [x] `TODO-17` Em `export.formatters.ts`, criar `toExportMarkdown` (títulos, tabelas e unidades).
- [x] `TODO-18` Reescrever `export.service.ts` para carregar `getAllIncludingArchived`, filtrar escopo, montar `records` via `tracking` e devolver `IExportFile`.
- [x] `TODO-19` Em `export.service.ts`, validar escopo (400) e escopo vazio (404) com `ApiError`.
- [x] `TODO-20` Rodar os testes de service e registrar o resultado.

### Step 3: HTTP

- [x] `TODO-21` Criar `src/api/controllers/export/export.controller.types.ts` com a porta e a interface.
- [x] `TODO-22` Criar `src/api/controllers/export/export.utils.ts` para ler `scope` da query.
- [x] `TODO-23` Criar `export.controller.ts` com `json`, `csv` e `md` montando `Response` (`Content-Disposition`, `Content-Type`) e `log.error` em falhas.
- [x] `TODO-24` Criar `src/api/controllers/export/index.ts` (barrel).
- [x] `TODO-25` Em `index.ts`, instanciar `ExportService`/`ExportController` e registrar as 3 rotas com `withRequestLog("file", ...)`.
- [x] `TODO-26` Rodar os testes de controller e registrar o resultado.

### Step 4: UI

- [x] `TODO-27` Em `tesouroDiretoToolbar/view.eta`, trocar o botão inerte “Exportar” por dropdown Bootstrap com JSON/CSV/MD e links `?scope=tesouro-direto`.
- [x] `TODO-28` Em `tesouroDiretoToolbar/styles.css`, ajustar o dropdown (alinhamento/posição) na toolbar.

### Step 5: Validação

- [x] `TODO-29` Rodar `bun test` e registrar as contagens.
- [x] `TODO-30` Rodar `bunx tsc --noEmit` e registrar o resultado.
- [x] `TODO-31` Smoke em `PORT=3994` com cópia do DB: baixar JSON/CSV/MD, conferir nome/headers/conteúdo e 400/404.

### Step 6: Documentação e registro

- [x] `TODO-32` Atualizar `.agents/PROJECT.md` com as rotas `/api/export/*`.
- [x] `TODO-33` Atualizar memórias de serviços, views e contratos (escopos, formatos, download e dropdown).
- [x] `TODO-34` Criar o registro `.agents/plans/<plan-id>-execution.md` conforme DEFAULT_EXECUTE Fase 5.
