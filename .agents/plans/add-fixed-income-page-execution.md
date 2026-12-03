# Execução — Página de Rendas Fixas

- **Data:** 2026-12-03 · **Branch:** `main` · **Registro:** `add-fixed-income-page-execution`
- **Plan ID:** `add-fixed-income-page`
- **Resultado:** concluído

## Task

Criar a página `/rendas-fixas` replicando o fluxo do Tesouro Direto (toolbar com busca/indexador/ordenação, tabela com registros expandíveis, modais de registrar/editar/excluir/arquivar, novo investimento e exportação) para `CDB`, `LCI`, `LCA` e `CRA`, sem alterar os componentes originais do Tesouro. Critério de pronto: filtro `types` no `PortfolioService`, componentes copiados em `src/views/rendasFixas/components/`, página renderizando apenas tipos de renda fixa, `bun test` e `tsc` verdes.

## Fase 1 — Análise

- **Área afetada:** `src/api/services/portfolio/` (`portfolio.types.ts`, `portfolio.service.ts`, `portfolio.test.ts`), `src/views/rendasFixas/`, `src/views/views.controller.ts`, `index.ts`, `src/utils/staticAssets.ts`.
- **Testes relacionados:** `src/api/services/portfolio/portfolio.test.ts` (6 casos, todos ok antes da mudança; sem cobertura de `types`).
- **Lacuna de cobertura:** o filtro por lista de tipos (`types`) não existia.
- **Proposta:** `types` por inclusão, interseção com `type` e `types: []` vazio.
- **Observação:** `views.controller.ts` estava com imports apontando para `@/src/views/tesouroDireto/components/...` (diretório inexistente), quebrando `tsc`. Imports restaurados para `@/src/views/components/...` para manter os originais intactos conforme o plano.

## Fase 2 — Testes e causas

- **Testes escritos:** `portfolio.test.ts` — `filtra os ventures pela lista de tipos informada`, `aplica interseção quando type e types são informados`, `retorna vazio quando a lista de tipos é vazia`.
- **Execução:** 10 pass / 0 fail em `portfolio.test.ts`.
- **Causas:** `portfolio.service.ts:29` filtrava apenas por `type` (igualdade), sem suporte a lista de tipos.

## Fase 3 — Implementação

- **Backend:** `portfolio.types.ts` (`types?: VentureType[]`) e `portfolio.service.ts` (filtro por `type` e `types`, com `types: []` retornando vazio).
- **Componentes novos:** `src/views/rendasFixas/components/rendasFixasTable/` e `rendasFixasToolbar/` (template/CSS próprios; re-export da lógica pura do Tesouro) + barrel e `RENDAS_FIXAS_TYPES`.
- **Página/controller:** `src/views/rendasFixas/view.eta` completo; `ViewsController.rendasFixas(req?)`; rota com `req`; `staticAssets.ts` com os novos `viewStyles`.
- **Testes do escopo:** 10 pass / 0 fail.
- **Regressão:** `bun test` 188 pass / 0 fail (13 arquivos) · `bunx tsc --noEmit` 0 erros.
- **Smoke (`PORT=3990`, DB em `/tmp`):** `/rendas-fixas` 200, `/tesouro-direto` 200, `GET /api/export/json?scope=rendas-fixas` 200; página contém apenas CDB/LCI/LCA/CRA (sem TREASURY/STOCK/FII); export JSON apenas dos tipos do escopo; sem erros no log.

## Fase 4 — Relatório

- `filtra os ventures pela lista de tipos informada` → `types` seleciona apenas os tipos pedidos (`portfolio.test.ts`).
- `aplica interseção quando type e types são informados` → `type` + `types` aplicam ambos os filtros.
- `retorna vazio quando a lista de tipos é vazia` → `types: []` não consulta tracking.

## Pendências

- `views.controller.ts` tinha imports inconsistentes para um diretório inexistente (`src/views/tesouroDireto/components/`); foram corrigidos para `src/views/components/`. Se a intenção era mover os componentes do Tesouro para junto da página, o mover completo (includes ETA, rotas de script e `stylePath`) fica como próximo passo a combinar.
- Botões “Editar” do investimento e “Importar” permanecem inertes (fora do escopo).
