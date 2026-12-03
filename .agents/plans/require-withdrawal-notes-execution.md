# Execução — Nota obrigatória em resgates (validação no campo)

- **Data:** 2026-11-19 · **Branch:** `main` · **Registro:** `require-withdrawal-notes-execution`
- **Resultado:** concluído

## Task

Exigir nota de observação válida (mínimo 10 caracteres após `trim`) em qualquer resgate, com a regra aplicada no próprio campo do modal de registro/edição. Pronto = formulário bloqueia resgate sem nota válida, inclusive na edição, e volta ao estado opcional nos demais tipos.

## Fase 1 — Análise

- **Área afetada:** [`registerSnapshotModal/view.eta`](src/views/components/registerSnapshotModal/view.eta) e [`modal.js`](src/views/components/registerSnapshotModal/modal.js).
- **Testes relacionados:** nenhum automatizado para o modal (decisão do projeto de não ter testes de SSR/UI).
- **Lacuna de cobertura:** nota era sempre opcional (`maxlength=280`), sem regra por tipo.
- **Proposta:** validação no campo via constraint nativa + `setCustomValidity`, sem backend e sem testes.

**Resposta do desenvolvedor:**

> Pode executar o plano

## Fase 2 — Testes e causas

Não aplicável: o desenvolvedor declarou não serem necessários testes para esta mudança.

## Fase 3 — Implementação

- [`registerSnapshotModal/view.eta`](src/views/components/registerSnapshotModal/view.eta) — `id="registerSnapshotNotesLabel"` no label da nota.
- [`registerSnapshotModal/modal.js`](src/views/components/registerSnapshotModal/modal.js):
  - constantes de mínimo (10), mensagem e placeholders;
  - `applyNotesRule()` define `required`, `minlength`, `setCustomValidity` (trim-aware) conforme `type === "WITHDRAWAL"`, além de label/placeholder;
  - chamada ao final de `setMode()` (cobre reset, registro e edição) e listeners de `change` no tipo e `input` na nota.
- **Testes do escopo:** não aplicável.
- **Regressão:** `bun test` 185 pass / 0 fail (13 arquivos) · `bunx tsc --noEmit` 0 erros.
- **Smoke (`PORT=3991`):** `GET /tesouro-direto` 200 com `registerSnapshotNotesLabel` no HTML e a regra presente no `modal.js` servido.

## Fase 4 — Relatório

Nenhum teste novo/alterado (Fase 2 não aplicável). Verificações executadas: suíte completa, `tsc` e smoke de render/asset.

## Pendências

- A regra é apenas de UI: chamadas diretas à API continuam aceitando resgate sem nota (decisão do desenvolvedor).
- Registros legados não são migrados; ao editar um `WITHDRAWAL` com nota curta, será exigido preencher 10 caracteres.
- Alterações não commitadas; o registro acompanha o commit da task.
