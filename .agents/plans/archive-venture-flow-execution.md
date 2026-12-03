# Execução — Arquivar investimento (`DELETE /api/ventures`)

- **Data:** 2026-11-18 · **Branch:** `main` · **Registro:** `archive-venture-flow-execution`
- **Resultado:** concluído

## Task

Permitir arquivar um investimento pela opção “Arquivar” do menu da linha, com modal de confirmação, soft delete no backend e o investimento arquivado permanecendo visível (33% de opacidade, sempre por último), porém bloqueado para novos registros e alterações. Pronto = endpoint coberto, estado arquivado propagado ao tracking/tabela/ordenação e escrita bloqueada.

## Fase 1 — Análise

- **Área afetada:** [`src/repositories/ventures.ts`](src/repositories/ventures.ts), [`src/api/services/ventures/`](src/api/services/ventures), [`src/api/services/portfolio/`](src/api/services/portfolio), [`src/api/services/snapshots/snapshots.service.ts`](src/api/services/snapshots/snapshots.service.ts), [`src/api/controllers/ventures/`](src/api/controllers/ventures), [`contracts/ventureTracking.ts`](contracts/ventureTracking.ts), [`src/views/components/tesouroDiretoToolbar/state.ts`](src/views/components/tesouroDiretoToolbar/state.ts), [`src/views/components/tesouroDiretoTable/`](src/views/components/tesouroDiretoTable), [`src/views/components/archiveVentureModal/`](src/views/components/archiveVentureModal) (novo), [`index.ts`](index.ts).
- **Testes relacionados:** `ventures.controller.test.ts`, `snapshots.test.ts`, `portfolio.test.ts`, `export.test.ts`, `state.test.ts` — nenhum cobria arquivamento, leituras archive-aware ou ordenação de arquivados.
- **Lacuna de cobertura:** `DELETE /api/ventures`, bloqueio de escrita em arquivado, flag `archived` no tracking e partição de arquivados na ordenação.
- **Proposta:** casos de controller (200/400/404/log), service (bloqueio de update/softDelete e tracking arquivado), portfolio (leitura archive-aware), ordenação (arquivados ao final) e mapper (`archived`).

**Resposta do desenvolvedor:**

> Pode executar o plano file:///home/vinicius-edge/projects/finances_dashboard/.agents/plans/archive-venture-flow.md

## Fase 2 — Testes e causas

- **Testes escritos/alterados:** `ventures.controller.test.ts` (5 casos de DELETE), `snapshots.test.ts` (fake archive-aware + 4 casos), `portfolio.test.ts` (porta + 1 caso), `export.test.ts` (fixtures), `state.test.ts` (makers + 3 casos), `tesouroDiretoTable/index.test.ts` (novo, 1 caso).
- **Execução:** `bun test` nos 6 arquivos → **79 pass / 14 fail**.
- **Causas:**
  - [`ventures.controller.ts`](src/api/controllers/ventures/ventures.controller.ts) — sem `remove` (`is not a function`).
  - [`snapshots.service.ts`](src/api/services/snapshots/snapshots.service.ts) — `update`/`softDelete` sem checagem de venture ativa; `tracking` usa `get` e não devolve `archived`.
  - [`portfolio.service.ts`](src/api/services/portfolio/portfolio.service.ts) — usa `getAll` ativo.
  - [`state.ts`](src/views/components/tesouroDiretoToolbar/state.ts) — ordenação sem partição de arquivados.
  - [`tesouroDiretoTable/index.ts`](src/views/components/tesouroDiretoTable/index.ts) — mapper sem `archived`.

**Resposta do desenvolvedor:**

> Pode seguir

## Fase 3 — Implementação

- **Arquivos de produção alterados:**
  - [`src/repositories/ventures.ts`](src/repositories/ventures.ts) — `getIncludingArchived`/`getAllIncludingArchived` e contrato local `VenturesRepository`.
  - [`src/api/services/ventures/ventures.types.ts`](src/api/services/ventures/ventures.types.ts) e [`ventures.service.ts`](src/api/services/ventures/ventures.service.ts) — porta archive-aware e `getAllIncludingArchived`.
  - [`src/api/services/portfolio/portfolio.types.ts`](src/api/services/portfolio/portfolio.types.ts) e [`portfolio.service.ts`](src/api/services/portfolio/portfolio.service.ts) — leitura incluindo arquivados.
  - [`src/api/services/snapshots/snapshots.service.ts`](src/api/services/snapshots/snapshots.service.ts) — `tracking` archive-aware com `archived` e `requireActiveVenture` em `update`/`softDelete`.
  - [`src/api/controllers/ventures/ventures.controller.ts`](src/api/controllers/ventures/ventures.controller.ts), `ventures.controller.types.ts`, `ventures.utils.ts` — `remove`, `parseVentureDeletePayload` e `log.error`.
  - [`index.ts`](index.ts) — `DELETE` em `/api/ventures`.
  - [`contracts/ventureTracking.ts`](contracts/ventureTracking.ts) — `archived: boolean`.
  - [`src/views/components/tesouroDiretoToolbar/state.ts`](src/views/components/tesouroDiretoToolbar/state.ts) — arquivados ao final.
  - [`src/views/types.ts`](src/views/types.ts), [`tesouroDiretoTable/index.ts`](src/views/components/tesouroDiretoTable/index.ts), [`view.eta`](src/views/components/tesouroDiretoTable/view.eta), [`styles.css`](src/views/components/tesouroDiretoTable/styles.css) — estado arquivado, opacidade e menu desabilitado.
  - [`src/views/components/archiveVentureModal/`](src/views/components/archiveVentureModal) — componente novo (view, styles, script).
  - [`src/views/components/index.ts`](src/views/components/index.ts), [`src/views/tesouroDireto/view.eta`](src/views/tesouroDireto/view.eta), [`src/views/views.controller.ts`](src/views/views.controller.ts), [`src/utils/staticAssets.ts`](src/utils/staticAssets.ts) — wiring.
  - [`src/api/services/export/export.mappers.ts`](src/api/services/export/export.mappers.ts) — propaga `archived`.
- **Ajuste de compatibilidade em teste:** [`ventures.test.ts`](src/api/services/ventures/ventures.test.ts) — o fake de `IVenturesRepository` ganhou `getIncludingArchived`/`getAllIncludingArchived` (sem alterar asserções), exigido pela mudança de contrato.
- **Testes do escopo:** 126 pass / 0 fail (7 arquivos).
- **Regressão:** `bun test` 172 pass / 0 fail (12 arquivos) · `bunx tsc --noEmit` 0 erros.
- **Smoke (`PORT=3997`, cópia do DB em `/tmp`):** `GET` 200 sem arquivados; `DELETE` sem id → 400; inexistente → 404 + log; válido → 200; repetido → 404 + log; `POST`/`PATCH` de snapshot do arquivado → 404; `GET` final com 1 linha `venture-table__row--archived`, menu `disabled` e o arquivado como último `<tr>`.

**Resposta do desenvolvedor:**

> Pode seguir

## Fase 4 — Relatório

- `arquiva com ventureId e devolve 200` → `DELETE` delega o id e responde `{ venture }`.
- `retorna 400 quando ventureId está ausente ou vazio` → validação do id sem chamar o service.
- `retorna 400 quando o corpo não é JSON válido` → erro `body`/`json`.
- `propaga 404 do service e registra log de manutenção` → 404 respondido e logado com id/status.
- `registra log e repropaga erro inesperado` → erro não-`ApiError` logado e relançado.
- `retorna 404 ao atualizar snapshot de venture arquivada sem escrever` → escrita bloqueada.
- `retorna 404 ao fazer softDelete de snapshot de venture arquivada sem escrever` → escrita bloqueada.
- `marca archived no tracking da venture arquivada` → tracking inclui arquivados com `archived: true`.
- `marca archived falso no tracking da venture ativa` → flag correta para ativos.
- `lê a lista incluindo investimentos arquivados` → portfolio usa a leitura archive-aware.
- `coloca investimentos arquivados ao final por expiração crescente` → partição por estado.
- `coloca arquivados ao final mesmo na expiração decrescente` → independe de `dir`.
- `coloca arquivados ao final na ordenação por montante` → independe de `sort`.
- `propaga archived do tracking` → mapper da tabela expõe o flag.

## Pendências

- Desarquivar (`restore`) e arquivamento em lote seguem fora de escopo.
- Exportação continua excluindo arquivados.
- `tsc` imprime erros quando existem, mas retorna exit code 0 neste ambiente.
- Alterações não commitadas; o registro acompanha o commit da task.
