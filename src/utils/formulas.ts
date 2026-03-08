import { CellData } from "../types";

export function parseFormula(formula: string, cells: Record<string, CellData>): string {
  if (!formula.startsWith("=")) return formula;

  const expression = formula.substring(1).toUpperCase();

  // Handle SUM(A1:B2)
  if (expression.startsWith("SUM(")) {
    const rangeMatch = expression.match(/SUM\(([A-Z]+[0-9]+):([A-Z]+[0-9]+)\)/);
    if (rangeMatch) {
      const start = rangeMatch[1];
      const end = rangeMatch[2];
      const range = getCellRange(start, end);
      let sum = 0;
      range.forEach((cellId) => {
        const val = parseFloat(cells[cellId]?.value || "0");
        if (!isNaN(val)) sum += val;
      });
      return sum.toString();
    }
  }

  // Handle basic arithmetic and cell references
  try {
    // Replace cell references (e.g., A1, B2) with their values
    const processedExpr = expression.replace(/[A-Z]+[0-9]+/g, (match) => {
      const val = parseFloat(cells[match]?.value || "0");
      return isNaN(val) ? "0" : val.toString();
    });

    // Use Function constructor for safe evaluation of simple arithmetic
    // In a production app, use a proper expression parser library
    const result = new Function(`return ${processedExpr}`)();
    return result.toString();
  } catch (e) {
    return "#ERROR!";
  }
}

function getCellRange(start: string, end: string): string[] {
  const startCol = start.match(/[A-Z]+/)?.[0] || "";
  const startRow = parseInt(start.match(/[0-9]+/)?.[0] || "0");
  const endCol = end.match(/[A-Z]+/)?.[0] || "";
  const endRow = parseInt(end.match(/[0-9]+/)?.[0] || "0");

  const startColIdx = colToIdx(startCol);
  const endColIdx = colToIdx(endCol);

  const range: string[] = [];
  for (let r = Math.min(startRow, endRow); r <= Math.max(startRow, endRow); r++) {
    for (let c = Math.min(startColIdx, endColIdx); c <= Math.max(startColIdx, endColIdx); c++) {
      range.push(`${idxToCol(c)}${r}`);
    }
  }
  return range;
}

export function colToIdx(col: string): number {
  let idx = 0;
  for (let i = 0; i < col.length; i++) {
    idx = idx * 26 + (col.charCodeAt(i) - 64);
  }
  return idx - 1;
}

export function idxToCol(idx: number): string {
  let col = "";
  while (idx >= 0) {
    col = String.fromCharCode((idx % 26) + 65) + col;
    idx = Math.floor(idx / 26) - 1;
  }
  return col;
}
