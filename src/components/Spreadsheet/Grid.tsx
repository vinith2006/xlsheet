import React, { useRef, useEffect, useState } from "react";
import { CellData, PresenceUser, CellFormat } from "../../types";
import { idxToCol } from "../../utils/formulas";
import Cell from "./Cell";

interface GridProps {
  cells: Record<string, CellData>;
  presence: PresenceUser[];
  selectedCell: string | null;
  onCellSelect: (cellId: string) => void;
  onCellUpdate: (cellId: string, formula: string, format?: CellFormat) => void;
  showGridlines?: boolean;
}

const COLS = 26;
const ROWS = 100;

export default function Grid({ cells, presence, selectedCell, onCellSelect, onCellUpdate, showGridlines = true }: GridProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeCell, setActiveCell] = useState<string | null>(null);

  // Handle keyboard navigation and "start typing"
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedCell) return;
      
      // If we're typing in an input already, don't intercept
      if (document.activeElement?.tagName === "INPUT") return;

      const col = selectedCell.match(/[A-Z]+/)?.[0] || "";
      const row = parseInt(selectedCell.match(/[0-9]+/)?.[0] || "0");
      
      let nextCol = col;
      let nextRow = row;

      // Navigation
      if (e.key === "ArrowUp") nextRow = Math.max(1, row - 1);
      else if (e.key === "ArrowDown") nextRow = Math.min(ROWS, row + 1);
      else if (e.key === "ArrowLeft") {
        const idx = col.charCodeAt(0) - 65;
        nextCol = String.fromCharCode(Math.max(0, idx - 1) + 65);
      } else if (e.key === "ArrowRight") {
        const idx = col.charCodeAt(0) - 65;
        nextCol = String.fromCharCode(Math.min(COLS - 1, idx + 1) + 65);
      } else if (e.key === "Tab") {
        e.preventDefault();
        const idx = col.charCodeAt(0) - 65;
        nextCol = String.fromCharCode(Math.min(COLS - 1, idx + 1) + 65);
      } else if (e.key === "Enter") {
        e.preventDefault();
        // If not editing, move down. If editing, the cell handles it.
        nextRow = Math.min(ROWS, row + 1);
      } else if (e.key === "Backspace" || e.key === "Delete") {
        onCellUpdate(selectedCell, "");
        return;
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Start typing to edit - this will be caught by the Cell component
        // but we need to make sure the cell knows to start editing
        const event = new CustomEvent("start-editing", { detail: { cellId: selectedCell, char: e.key } });
        window.dispatchEvent(event);
        return;
      } else {
        return;
      }

      const nextCellId = `${nextCol}${nextRow}`;
      onCellSelect(nextCellId);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedCell, onCellSelect, onCellUpdate]);

  return (
    <div 
      ref={scrollContainerRef}
      className="w-full h-full overflow-auto bg-[#F5F5F5]"
    >
      <div className="inline-block min-w-full">
        {/* Header Row */}
        <div className="flex sticky top-0 z-10">
          <div className={`w-10 h-8 bg-[#f8f9fa] flex items-center justify-center text-[12px] text-[#5f6368] ${showGridlines ? "border-r border-b border-[#e0e0e0]" : ""}`} />
          {Array.from({ length: COLS }).map((_, i) => (
            <div 
              key={i} 
              className={`w-32 h-8 bg-[#f8f9fa] flex items-center justify-center text-[12px] text-[#5f6368] ${showGridlines ? "border-r border-b border-[#e0e0e0]" : ""}`}
            >
              {idxToCol(i)}
            </div>
          ))}
        </div>

        {/* Rows */}
        {Array.from({ length: ROWS }).map((_, r) => {
          const rowNum = r + 1;
          return (
            <div key={rowNum} className="flex">
              {/* Row Header */}
              <div className={`w-10 h-8 bg-[#f8f9fa] flex items-center justify-center text-[12px] text-[#5f6368] sticky left-0 z-10 ${showGridlines ? "border-r border-b border-[#e0e0e0]" : ""}`}>
                {rowNum}
              </div>
              
              {/* Row Cells */}
              {Array.from({ length: COLS }).map((_, c) => {
                const colLetter = idxToCol(c);
                const cellId = `${colLetter}${rowNum}`;
                const cellData = cells[cellId];
                const cellPresence = presence.filter(p => p.activeCell === cellId);

                return (
                  <Cell 
                    key={cellId}
                    id={cellId}
                    data={cellData}
                    presence={cellPresence}
                    isSelected={selectedCell === cellId}
                    showGridlines={showGridlines}
                    onSelect={() => onCellSelect(cellId)}
                    onUpdate={(formula: string) => onCellUpdate(cellId, formula)}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
