import type { IExportInvestment, IExportRecord } from "./export.types";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const money = (cents: number | null): string =>
  cents === null
    ? "—"
    : `${brl.format(cents / 100).replace(/\u00a0/g, " ")} (${cents} centavos)`;

const dateLabel = (iso: string | null): string => {
  if (!iso) {
    return "—";
  }

  const [year, month, day] = iso.split("-");

  return `${day}/${month}/${year}`;
};

const label = (value: string | number | null): string =>
  value === null ? "—" : String(value);

const markdownAttributes = (investment: IExportInvestment): string[] => {
  const lines = [
    `- ID: ${investment.id}`,
    `- Nome: ${investment.name}`,
    `- Código interno: ${label(investment.internalCode)}`,
    `- Categoria: ${investment.category}`,
    `- Tipo: ${investment.type}`,
    `- Valor inicial: ${money(investment.initialValueCents)}`,
    `- Compra: ${dateLabel(investment.boughtAt)}`,
    `- Vencimento: ${dateLabel(investment.expiresIn)}`,
  ];

  if (investment.category === "FIXED") {
    lines.push(
      `- Indexador: ${label(investment.indexer)}`,
      `- Taxa: ${label(investment.rate)}`,
      `- Fonte: ${label(investment.source)}`,
    );
  } else {
    lines.push(
      `- Quantidade: ${label(investment.quantity)}`,
      `- Preço unitário: ${money(investment.unitPriceCents)}`,
      `- Preço total: ${money(investment.totalPriceCents)}`,
    );
  }

  lines.push(`- Arquivado: ${investment.archived ? "Sim" : "Não"}`);

  return lines;
};

const markdownRecords = (records: IExportRecord[]): string[] => {
  if (records.length === 0) {
    return ["_Nenhum registro._"];
  }

  const header =
    "| Data | Tipo | Valor atual | Aportado | Lucro | Rentabilidade | Movimento | Nota |";
  const separator = "| --- | --- | --- | --- | --- | --- | --- | --- |";
  const rows = records.map(
    (record) =>
      `| ${dateLabel(record.referenceDate)} | ${record.type} | ${money(
        record.currentTotalValueCents,
      )} | ${money(record.totalContributedCents)} | ${money(
        record.grossProfitCents,
      )} | ${record.profitPercentage}% | ${money(
        record.movementValueCents,
      )} | ${record.notes ?? "—"} |`,
  );

  return [header, separator, ...rows];
};

export const toExportMarkdown = (
  investments: IExportInvestment[],
  meta: { label: string; date: string },
): string => {
  const sections = investments.flatMap((investment) => [
    `## ${investment.name}`,
    "",
    ...markdownAttributes(investment),
    "",
    "### Registros",
    "",
    ...markdownRecords(investment.records),
    "",
  ]);

  return [`# Exportação — ${meta.label} (${meta.date})`, "", ...sections].join(
    "\n",
  );
};
