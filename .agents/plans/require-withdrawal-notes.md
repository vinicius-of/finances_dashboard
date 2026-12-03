# Implementation Plan: Nota obrigatória em resgates (validação no campo)

- **Plan ID**: require-withdrawal-notes
- **Status**: Done
- **Date**: 2026-11-19

## 1. Requirements & Objectives

- **Goal**: exigir uma nota de observação válida (mínimo 10 caracteres após `trim`) para qualquer resgate (`WITHDRAWAL`), usando a validação do próprio campo no modal de registro/edição.
- **Scope**:
  - `textarea` de nota recebe, **dinamicamente**, `required` + `minlength="10"` + validação customizada (trim-aware) quando o tipo selecionado for `WITHDRAWAL`, inclusive no modo edição (tipo travado).
  - Mensagem nativa do browser em PT-BR: “Informe uma nota com pelo menos 10 caracteres para resgates.”; label e placeholder indicam obrigatoriedade no modo resgate e voltam ao texto “opcional” nos demais tipos.
  - O bloqueio reaproveita o `form.reportValidity()` já chamado no submit — nenhum envio ocorre com a nota inválida.
  - Regra reavaliada ao abrir o modal (registro/edição), ao trocar o tipo e ao digitar a nota.
- **Out of Scope**:
  - Validação no backend (`SnapshotsController`/`SnapshotsService`) — decisão do desenvolvedor: regra apenas no campo.
  - Migração/validação retroativa de snapshots existentes (fase de desenvolvimento, sem dados reais).
  - Testes automatizados (decisão do desenvolvedor: não necessários).
  - Alteração do limite máximo de 280 caracteres.
  - Outros tipos de registro (`MONTHLY_RECORD`, `CONTRIBUTION`).

## 2. Codebase Audit & Context

- **Affected Files / Modules**:
  - `src/views/components/registerSnapshotModal/view.eta` (Modify) — `id` no label da nota (para alternar o texto) e placeholder padrão mantido.
  - `src/views/components/registerSnapshotModal/modal.js` (Modify) — regra condicional no campo de nota (`required`, `minlength`, `setCustomValidity`), aplicada em `setMode`/reset/edição e nos eventos de `change` (tipo) e `input` (nota).
  - `.agents/memory/VIEWS_MEMORY.md` (Modify) — registrar a regra na memória do modal.
- **Dependencies Required**: nenhuma.

## 3. Architectural Options & Decision

### Option A: validador no campo (constraint nativa + `setCustomValidity`)

- **Pros**: regra junto do input; mensagem nativa; nenhuma mudança no backend; aproveita `reportValidity` existente.
- **Cons**: não protege chamadas diretas à API.

### Option B: service/controller (`422`/`400`)

- **Pros**: regra garantida para qualquer cliente.
- **Cons**: rejeitada pelo desenvolvedor; exigiria testes e alteraria contrato HTTP.

### Option C: A + B

- **Pros**: UX e garantia.
- **Cons**: duplicação; escopo maior que o pedido.

> **Decision**: Option A. A regra é aplicada como constraint do campo (`required` + `minlength` + `setCustomValidity` com `trim`), acionada quando `type === WITHDRAWAL`, e o `reportValidity()` do fluxo atual impede o envio.

### Regra (rascunho)

- `withdrawal = form.elements.type.value === "WITHDRAWAL"`.
- `notes.required = withdrawal`; `notes.minLength = withdrawal ? 10 : -1` (ou atributo removido).
- `notes.setCustomValidity(withdrawal && notes.value.trim().length < 10 ? MESSAGE : "")`.
- Label: “Nota (obrigatória)” no resgate, “Nota” nos demais; placeholder alterna entre “Observações do registro (obrigatória: mínimo 10 caracteres)” e “Observações do registro (opcional)”.

## 4. Step-by-Step Execution Plan

- [x] **Step 1 — Template**:
  - `registerSnapshotModal/view.eta`: adicionar `id` ao `<label>` da nota (ex.: `registerSnapshotNotesLabel`) sem alterar `maxlength`/placeholder padrão.
- [x] **Step 2 — Validador no script**:
  - `modal.js`: constantes (`NOTES_MIN_LENGTH`, mensagem, placeholders), helper `applyNotesRule()` e chamada ao final de `setMode` (cobre reset, abertura de registro e preenchimento de edição).
  - `modal.js`: listeners `change` no `select` de tipo e `input` na nota para reavaliar a regra.
  - `modal.js`: ao voltar para tipos sem exigência, limpar `setCustomValidity`, `required` e restaurar label/placeholder.
- [x] **Step 3 — Validação**:
  - `bun test` (garantir que nada regrediu) e `bunx tsc --noEmit`.
  - Smoke em `PORT=3992`: `GET /tesouro-direto` 200, script servido contém a regra e o HTML tem o `id` do label.
- [x] **Step 4 — Documentação e registro**:
  - Atualizar `MEM-2026-034` (VIEWS) com a regra de nota em resgates.
  - Criar `.agents/plans/<plan-id>-execution.md`.

## 5. Verification & Testing Strategy

- **Commands to run**:
  - `bun test`
  - `bunx tsc --noEmit`
- **Edge cases to verify**:
  - Resgate com nota vazia → bloqueado com mensagem nativa.
  - Resgate com apenas espaços (10+) → bloqueado (trim).
  - Resgate com 9 caracteres → bloqueado; 10 caracteres (após trim) → liberado.
  - Trocar de resgate para rendimento mensal → `required`/custom validity limpos e label/placeholder restaurados.
  - Edição de um `WITHDRAWAL` existente (tipo travado) → exige nota válida antes de salvar.
  - Edição de `MONTHLY_RECORD`/`CONTRIBUTION` → nota continua opcional (máximo 280).
  - `reportValidity` existente continua impedindo o `fetch` e focando o campo.

## 6. Developer Feedback & Revisions

- [x] Plan approved by developer
- _Feedback log / Iteration notes_:
  - **Fase 2 (respostas literais)**:
    > 1. Nenhum dos dois, insira esta regra dentro do campo por meio de um validador se possível.
    > 2. Recomendado
    > 3. Sim
    > 4. Sim
    > 5. Sim, não é necessário, estamos em fase de desenvolvimento, nenhum dado é real por enquanto.
    > 6. Sim
    > 7. Sem testes, não é necessário.
  - **Interpretação aplicada**: validação apenas no campo (`required`/`minlength`/`setCustomValidity`), trim-aware; aplicada também na edição; sem backend, sem migração e sem testes.

## 7. TODO List (Execution Checklist)

> Mandatory (Phase 5). Each item must be atomic, verifiable and traceable to its source step in Section 4. This list is the single source of truth for execution progress: update it in the same iteration as any plan change.

### Step 1: Template

- [x] `TODO-01` Em `registerSnapshotModal/view.eta`, adicionar `id="registerSnapshotNotesLabel"` ao `<label>` da nota.

### Step 2: Validador no script

- [x] `TODO-02` Em `modal.js`, definir `NOTES_MIN_LENGTH = 10`, mensagem de erro e os dois placeholders.
- [x] `TODO-03` Em `modal.js`, criar `applyNotesRule()` que define `required`, `minLength` e `setCustomValidity` conforme `type === "WITHDRAWAL"` e o `trim` da nota.
- [x] `TODO-04` Em `modal.js`, alternar label (“Nota (obrigatória)” / “Nota”) e placeholder dentro de `applyNotesRule()`.
- [x] `TODO-05` Em `modal.js`, chamar `applyNotesRule()` ao final de `setMode()`.
- [x] `TODO-06` Em `modal.js`, registrar listener `change` no `select` de tipo para reavaliar a regra.
- [x] `TODO-07` Em `modal.js`, registrar listener `input` na nota para reavaliar a regra enquanto digita.

### Step 3: Validação

- [x] `TODO-08` Rodar `bun test` e registrar as contagens.
- [x] `TODO-09` Rodar `bunx tsc --noEmit` e registrar o resultado.
- [x] `TODO-10` Smoke em `PORT=3992`: `GET /tesouro-direto` 200, `id` do label no HTML e regra presente no `modal.js` servido.

### Step 4: Documentação e registro

- [x] `TODO-11` Atualizar `MEM-2026-034` em `.agents/memory/VIEWS_MEMORY.md` com a regra de nota obrigatória em resgates.
- [x] `TODO-12` Criar o registro `.agents/plans/<plan-id>-execution.md` conforme DEFAULT_EXECUTE Fase 5.
