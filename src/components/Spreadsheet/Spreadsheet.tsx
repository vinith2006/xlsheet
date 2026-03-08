import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Share2, 
  Download, 
  Bold, 
  Italic, 
  Palette, 
  CheckCircle2, 
  Users,
  Star,
  MessageSquare,
  Video,
  Lock,
  ChevronDown,
  Search,
  Undo2,
  Redo2,
  Printer,
  Type,
  Baseline,
  Highlighter,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link,
  Plus,
  Menu,
  History,
  X,
  FilePlus,
  FolderOpen,
  Copy,
  Trash2,
  Maximize2,
  Table,
  Grid3X3
} from "lucide-react";
import { useSpreadsheet } from "../../hooks/useSpreadsheet";
import Grid from "./Grid";
import Dropdown from "../Dropdown";
import ColorPicker from "../ColorPicker";

interface SpreadsheetProps {
  docId: string;
  onBack: () => void;
}

export default function Spreadsheet({ docId, onBack }: SpreadsheetProps) {
  const { 
    cells, 
    presence, 
    user, 
    docTitle, 
    saveStatus, 
    updateCell, 
    moveCursor,
    renameDocument,
    replaceCells,
  } = useSpreadsheet(docId);

  type HistoryEntry = {
    cellId: string;
    prevFormula: string;
    prevFormat: Record<string, any>;
    nextFormula: string;
    nextFormat: Record<string, any>;
  };

  const VIEW_OPTIONS_KEY = "gridsync_view_options";
  const MAX_ROWS = 100;
  const MAX_COL_IDX = 25;

  const [selectedCell, setSelectedCell] = useState<string | null>(null);
  const [activeFormat, setActiveFormat] = useState({ 
    bold: false, 
    italic: false, 
    alignment: "left" as "left" | "center" | "right" 
  });
  const [formulaValue, setFormulaValue] = useState("");
  const [isStarred, setIsStarred] = useState(false);
  const [textColorPickerOpen, setTextColorPickerOpen] = useState(false);
  const [fillColorPickerOpen, setFillColorPickerOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [findQuery, setFindQuery] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [viewOptions, setViewOptions] = useState<{ showFormulaBar: boolean; showGridlines: boolean }>(() => {
    const saved = localStorage.getItem(VIEW_OPTIONS_KEY);
    if (!saved) return { showFormulaBar: true, showGridlines: true };
    try {
      const parsed = JSON.parse(saved);
      return {
        showFormulaBar: parsed.showFormulaBar !== false,
        showGridlines: parsed.showGridlines !== false,
      };
    } catch {
      return { showFormulaBar: true, showGridlines: true };
    }
  });

  const undoStackRef = useRef<HistoryEntry[]>([]);
  const redoStackRef = useRef<HistoryEntry[]>([]);
  const findInputRef = useRef<HTMLInputElement>(null);

  const setToast = (message: string) => {
    setStatusMessage(message);
    window.setTimeout(() => setStatusMessage(null), 1800);
  };

  const getSortedCellIds = () => {
    const colIndex = (col: string) =>
      col.split("").reduce((acc, ch) => acc * 26 + (ch.charCodeAt(0) - 64), 0);

    return Object.keys(cells).sort((a, b) => {
      const aCol = a.match(/[A-Z]+/)?.[0] || "A";
      const bCol = b.match(/[A-Z]+/)?.[0] || "A";
      const aRow = Number(a.match(/\d+/)?.[0] || 0);
      const bRow = Number(b.match(/\d+/)?.[0] || 0);
      if (aRow !== bRow) return aRow - bRow;
      return colIndex(aCol) - colIndex(bCol);
    });
  };

  const triggerDownload = (filename: string, content: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAsCsv = () => {
    const sortedCells = getSortedCellIds();
    if (sortedCells.length === 0) {
      setToast("No data to download");
      return;
    }
    const rows = new Map<number, Record<string, string>>();
    let maxCol = 0;
    for (const cellId of sortedCells) {
      const col = cellId.match(/[A-Z]+/)?.[0] || "A";
      const row = Number(cellId.match(/\d+/)?.[0] || 1);
      const colIdx = col.charCodeAt(0) - 65;
      maxCol = Math.max(maxCol, colIdx);
      const value = cells[cellId]?.value || "";
      if (!rows.has(row)) rows.set(row, {});
      rows.get(row)![col] = value;
    }

    const output: string[] = [];
    const maxRow = Math.max(...Array.from(rows.keys()));
    for (let r = 1; r <= maxRow; r += 1) {
      const row = rows.get(r) || {};
      const cols: string[] = [];
      for (let c = 0; c <= maxCol; c += 1) {
        const col = String.fromCharCode(65 + c);
        const val = (row[col] || "").replace(/"/g, '""');
        cols.push(`"${val}"`);
      }
      output.push(cols.join(","));
    }
    triggerDownload(`${(titleInput || "sheet").replace(/\s+/g, "_")}.csv`, output.join("\n"), "text/csv;charset=utf-8");
    setToast("CSV downloaded");
  };

  const downloadAsHtml = () => {
    const sortedCells = getSortedCellIds();
    const rows = new Map<number, Record<string, string>>();
    let maxCol = 0;
    for (const cellId of sortedCells) {
      const col = cellId.match(/[A-Z]+/)?.[0] || "A";
      const row = Number(cellId.match(/\d+/)?.[0] || 1);
      const colIdx = col.charCodeAt(0) - 65;
      maxCol = Math.max(maxCol, colIdx);
      if (!rows.has(row)) rows.set(row, {});
      rows.get(row)![col] = cells[cellId]?.value || "";
    }

    const maxRow = rows.size ? Math.max(...Array.from(rows.keys())) : 1;
    let html = "<table border=\"1\" cellspacing=\"0\" cellpadding=\"6\">";
    for (let r = 1; r <= maxRow; r += 1) {
      html += "<tr>";
      const row = rows.get(r) || {};
      for (let c = 0; c <= maxCol; c += 1) {
        const col = String.fromCharCode(65 + c);
        html += `<td>${row[col] || ""}</td>`;
      }
      html += "</tr>";
    }
    html += "</table>";

    triggerDownload(`${(titleInput || "sheet").replace(/\s+/g, "_")}.html`, html, "text/html;charset=utf-8");
    setToast("HTML downloaded");
  };

  const applyCellUpdate = (cellId: string, formula: string, format?: Record<string, any>, trackHistory = true) => {
    const current = cells[cellId];
    const prevFormula = current?.formula || "";
    const prevFormat = current?.format || {};
    const nextFormat = format || prevFormat;

    if (trackHistory && (prevFormula !== formula || JSON.stringify(prevFormat) !== JSON.stringify(nextFormat))) {
      undoStackRef.current.push({ cellId, prevFormula, prevFormat, nextFormula: formula, nextFormat });
      redoStackRef.current = [];
    }

    updateCell(cellId, formula, nextFormat);
  };

  const handleUndo = () => {
    const last = undoStackRef.current.pop();
    if (!last) return;
    const current = cells[last.cellId];
    redoStackRef.current.push({
      cellId: last.cellId,
      prevFormula: last.prevFormula,
      prevFormat: last.prevFormat,
      nextFormula: current?.formula || "",
      nextFormat: current?.format || {},
    });
    applyCellUpdate(last.cellId, last.prevFormula, last.prevFormat, false);
  };

  const handleRedo = () => {
    const last = redoStackRef.current.pop();
    if (!last) return;
    undoStackRef.current.push(last);
    applyCellUpdate(last.cellId, last.nextFormula, last.nextFormat, false);
  };

  const handleCopyDocument = async () => {
    const res = await fetch(`/api/documents/${docId}/copy`, { method: "POST" });
    if (!res.ok) {
      setToast("Unable to copy document");
      return;
    }
    setToast("Document copied");
    onBack();
  };

  const handleDeleteDocument = async () => {
    const shouldDelete = window.confirm("Move this file to trash?");
    if (!shouldDelete) return;
    const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
    if (!res.ok) {
      setToast("Unable to delete document");
      return;
    }
    onBack();
  };

  const handleNewDocument = async () => {
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Untitled Spreadsheet" }),
    });
    if (!res.ok) {
      setToast("Unable to create new document");
      return;
    }
    setToast("New document created");
    onBack();
  };

  const handleRename = async () => {
    const nextTitle = window.prompt("Rename file", titleInput || docTitle);
    if (!nextTitle) return;
    await renameDocument(nextTitle);
    setTitleInput(nextTitle);
    setToast("Title updated");
  };

  const handleFindNext = () => {
    if (!findQuery.trim()) return;
    const sorted = getSortedCellIds();
    const query = findQuery.trim().toLowerCase();
    const selectedIndex = selectedCell ? sorted.indexOf(selectedCell) : -1;
    const searchPool = [...sorted.slice(selectedIndex + 1), ...sorted.slice(0, selectedIndex + 1)];
    const found = searchPool.find((id) => {
      const formula = cells[id]?.formula?.toLowerCase() || "";
      const value = cells[id]?.value?.toLowerCase() || "";
      return formula.includes(query) || value.includes(query);
    });

    if (!found) {
      setToast("No matching cell");
      return;
    }
    handleCellSelect(found);
  };

  const handleInsertLink = () => {
    if (!selectedCell) return;
    const url = window.prompt("Enter URL (https://...)");
    if (!url) return;
    applyCellUpdate(selectedCell, url);
  };

  const parseSelectedCell = () => {
    if (!selectedCell) return null;
    const col = selectedCell.match(/[A-Z]+/)?.[0] || "A";
    const row = Number(selectedCell.match(/\d+/)?.[0] || 1);
    return { col, row };
  };

  const transformCells = (transform: (cellId: string, cell: any) => { newId?: string; remove?: boolean }) => {
    const next: Record<string, any> = {};
    Object.entries(cells).forEach(([cellId, cell]) => {
      const result = transform(cellId, cell);
      if (result.remove) return;
      const key = result.newId || cellId;
      next[key] = cell;
    });
    return next;
  };

  const insertRow = async () => {
    const parsed = parseSelectedCell();
    if (!parsed) return;

    const next = transformCells((cellId, cell) => {
      const col = cellId.match(/[A-Z]+/)?.[0] || "A";
      const row = Number(cellId.match(/\d+/)?.[0] || 1);
      if (row === MAX_ROWS && row >= parsed.row) return { remove: true };
      if (row >= parsed.row) {
        return { newId: `${col}${row + 1}` };
      }
      return {};
    });

    await replaceCells(next);
    handleCellSelect(`${parsed.col}${parsed.row}`);
    setToast(`Inserted row ${parsed.row}`);
  };

  const deleteRow = async () => {
    const parsed = parseSelectedCell();
    if (!parsed) return;

    const next = transformCells((cellId, cell) => {
      const col = cellId.match(/[A-Z]+/)?.[0] || "A";
      const row = Number(cellId.match(/\d+/)?.[0] || 1);
      if (row === parsed.row) return { remove: true };
      if (row > parsed.row) return { newId: `${col}${row - 1}` };
      return {};
    });

    await replaceCells(next);
    handleCellSelect(`${parsed.col}${Math.max(1, parsed.row - 1)}`);
    setToast(`Deleted row ${parsed.row}`);
  };

  const insertColumn = async () => {
    const parsed = parseSelectedCell();
    if (!parsed) return;
    const selectedColIdx = parsed.col.charCodeAt(0) - 65;

    const next = transformCells((cellId, cell) => {
      const col = cellId.match(/[A-Z]+/)?.[0] || "A";
      const row = Number(cellId.match(/\d+/)?.[0] || 1);
      const colIdx = col.charCodeAt(0) - 65;
      if (colIdx === MAX_COL_IDX && colIdx >= selectedColIdx) return { remove: true };
      if (colIdx >= selectedColIdx) {
        return { newId: `${String.fromCharCode(colIdx + 66)}${row}` };
      }
      return {};
    });

    await replaceCells(next);
    handleCellSelect(`${parsed.col}${parsed.row}`);
    setToast(`Inserted column ${parsed.col}`);
  };

  const deleteColumn = async () => {
    const parsed = parseSelectedCell();
    if (!parsed) return;
    const selectedColIdx = parsed.col.charCodeAt(0) - 65;

    const next = transformCells((cellId, cell) => {
      const col = cellId.match(/[A-Z]+/)?.[0] || "A";
      const row = Number(cellId.match(/\d+/)?.[0] || 1);
      const colIdx = col.charCodeAt(0) - 65;
      if (colIdx === selectedColIdx) return { remove: true };
      if (colIdx > selectedColIdx) {
        return { newId: `${String.fromCharCode(Math.max(65, colIdx + 64))}${row}` };
      }
      return {};
    });

    await replaceCells(next);
    handleCellSelect(`${String.fromCharCode(Math.max(65, selectedColIdx + 64))}${parsed.row}`);
    setToast(`Deleted column ${parsed.col}`);
  };

  const toggleViewOption = (key: "showFormulaBar" | "showGridlines") => {
    setViewOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setToast("Link copied");
    } catch {
      setToast("Clipboard unavailable");
    }
  };

  useEffect(() => {
    setTitleInput(docTitle);
  }, [docTitle]);

  useEffect(() => {
    localStorage.setItem(VIEW_OPTIONS_KEY, JSON.stringify(viewOptions));
  }, [viewOptions]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isMod = event.ctrlKey || event.metaKey;
      if (!isMod) return;

      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        handleUndo();
      } else if (event.key.toLowerCase() === "y") {
        event.preventDefault();
        handleRedo();
      } else if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        findInputRef.current?.focus();
      } else if (event.key.toLowerCase() === "p") {
        event.preventDefault();
        window.print();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleCellSelect = (cellId: string) => {
    setSelectedCell(cellId);
    moveCursor(cellId);
    const cell = cells[cellId];
    setFormulaValue(cell?.formula || "");
    setActiveFormat({
      bold: cell?.format?.bold || false,
      italic: cell?.format?.italic || false,
      alignment: cell?.format?.alignment || "left",
    });
  };

  // Sync formula bar when external changes happen to selected cell
  React.useEffect(() => {
    if (selectedCell) {
      setFormulaValue(cells[selectedCell]?.formula || "");
    }
  }, [cells, selectedCell]);

  const handleFormulaChange = (val: string) => {
    setFormulaValue(val);
    if (selectedCell) {
      applyCellUpdate(selectedCell, val);
    }
  };

  const toggleFormat = (type: "bold" | "italic") => {
    if (!selectedCell) return;
    const currentFormat = cells[selectedCell]?.format || {};
    const newFormat = { ...currentFormat, [type]: !currentFormat[type] };
    applyCellUpdate(selectedCell, cells[selectedCell]?.formula || "", newFormat);
    setActiveFormat(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const setAlignment = (align: "left" | "center" | "right") => {
    if (!selectedCell) return;
    const currentFormat = cells[selectedCell]?.format || {};
    const newFormat = { ...currentFormat, alignment: align };
    applyCellUpdate(selectedCell, cells[selectedCell]?.formula || "", newFormat);
    setActiveFormat(prev => ({ ...prev, alignment: align }));
  };

  const setCellColor = (color: string, type: "color" | "backgroundColor") => {
    if (!selectedCell) return;
    const currentFormat = cells[selectedCell]?.format || {};
    const newFormat = { ...currentFormat, [type]: color };
    applyCellUpdate(selectedCell, cells[selectedCell]?.formula || "", newFormat);
  };

  const menuItems: Record<string, any[]> = {
    File: [
      { label: "New", icon: <FilePlus />, shortcut: "Ctrl+N", onClick: handleNewDocument },
      { label: "Open", icon: <FolderOpen />, shortcut: "Ctrl+O", onClick: onBack },
      { label: "Make a copy", icon: <Copy />, onClick: handleCopyDocument },
      { divider: true },
      { label: "Share", icon: <Share2 />, onClick: () => setShareModalOpen(true) },
      { label: "Email", icon: <MessageSquare />, onClick: () => copyShareLink() },
      { label: "Download", icon: <Download />, children: [
        { label: "Microsoft Excel (.xlsx)", onClick: downloadAsCsv },
        { label: "OpenDocument (.ods)", onClick: downloadAsCsv },
        { label: "PDF Document (.pdf)", onClick: () => window.print() },
        { label: "Web Page (.html)", onClick: downloadAsHtml },
        { label: "CSV (.csv)", onClick: downloadAsCsv },
      ]},
      { divider: true },
      { label: "Rename", icon: <Type />, onClick: handleRename },
      { label: "Move to trash", icon: <Trash2 />, onClick: handleDeleteDocument },
      { divider: true },
      { label: "Print", icon: <Printer />, shortcut: "Ctrl+P", onClick: () => window.print() },
    ],
    Edit: [
      { label: "Undo", icon: <Undo2 />, shortcut: "Ctrl+Z", onClick: handleUndo },
      { label: "Redo", icon: <Redo2 />, shortcut: "Ctrl+Y", onClick: handleRedo },
      { divider: true },
      { label: "Cut", shortcut: "Ctrl+X", onClick: () => setToast("Use native keyboard shortcut") },
      { label: "Copy", shortcut: "Ctrl+C", onClick: () => setToast("Use native keyboard shortcut") },
      { label: "Paste", shortcut: "Ctrl+V", onClick: () => setToast("Use native keyboard shortcut") },
      { divider: true },
      { label: "Delete", children: [
        { label: "Values", onClick: () => selectedCell && applyCellUpdate(selectedCell, "") },
        { label: "Row" },
        { label: "Column" },
        { label: "Cells and shift up" },
      ]},
      { label: "Find and replace", icon: <Search />, shortcut: "Ctrl+H", onClick: () => findInputRef.current?.focus() },
    ],
    View: [
      { label: "Show", children: [
        { label: `Formula bar (${viewOptions.showFormulaBar ? "on" : "off"})`, onClick: () => toggleViewOption("showFormulaBar") },
        { label: `Gridlines (${viewOptions.showGridlines ? "on" : "off"})`, onClick: () => toggleViewOption("showGridlines") },
        { label: "Formulas", onClick: () => setToast("Formulas shown in formula bar") },
      ]},
      { label: "Freeze", children: [
        { label: "No rows" },
        { label: "1 row" },
        { label: "2 rows" },
        { divider: true },
        { label: "No columns" },
        { label: "1 column" },
      ]},
      { divider: true },
      { label: "Full screen", icon: <Maximize2 />, onClick: () => document.documentElement.requestFullscreen?.() },
    ],
    Insert: [
      { label: "Cells", icon: <Plus />, onClick: () => setToast("Select a cell and start typing") },
      { label: "Rows", icon: <Plus />, onClick: insertRow },
      { label: "Columns", icon: <Plus />, onClick: insertColumn },
      { divider: true },
      { label: "Chart", icon: <Table />, onClick: () => setToast("Chart builder is not implemented yet") },
      { label: "Pivot table", icon: <Grid3X3 />, onClick: () => setToast("Pivot table is not implemented yet") },
      { label: "Image", icon: <Palette />, onClick: () => setToast("Image insert is not implemented yet") },
      { label: "Link", icon: <Link />, shortcut: "Ctrl+K", onClick: handleInsertLink },
      { label: "Checkbox", icon: <CheckCircle2 />, onClick: () => selectedCell && applyCellUpdate(selectedCell, "TRUE") },
    ],
    Format: [
      { label: "Theme", icon: <Palette /> },
      { divider: true },
      { label: "Number", children: [
        { label: "Automatic" },
        { label: "Plain text" },
        { label: "Number" },
        { label: "Percent" },
        { label: "Currency" },
        { label: "Date" },
        { label: "Time" },
      ]},
      { divider: true },
      { label: "Bold", icon: <Bold />, shortcut: "Ctrl+B", onClick: () => toggleFormat("bold") },
      { label: "Italic", icon: <Italic />, shortcut: "Ctrl+I", onClick: () => toggleFormat("italic") },
      { label: "Underline", shortcut: "Ctrl+U" },
      { label: "Strikethrough", shortcut: "Alt+Shift+5" },
      { divider: true },
      { label: "Alignment", children: [
        { label: "Left", icon: <AlignLeft />, onClick: () => setAlignment("left") },
        { label: "Center", icon: <AlignCenter />, onClick: () => setAlignment("center") },
        { label: "Right", icon: <AlignRight />, onClick: () => setAlignment("right") },
      ]},
    ],
  };

  const dataMenuItems = [
    { label: "Sort sheet A -> Z", onClick: () => setToast("Sort action prepared") },
    { label: "Sort sheet Z -> A", onClick: () => setToast("Sort action prepared") },
    { divider: true },
    { label: "Delete row", onClick: deleteRow },
    { label: "Delete column", onClick: deleteColumn },
  ];

  const toolsMenuItems = [
    { label: "Find", shortcut: "Ctrl+F", onClick: () => findInputRef.current?.focus() },
    { label: "Create link", shortcut: "Ctrl+K", onClick: handleInsertLink },
    { label: "Word count", onClick: () => setToast(`Filled cells: ${Object.keys(cells).length}`) },
  ];

  const extensionsMenuItems = [
    { label: "Apps Script", onClick: () => setToast("Extensions panel is not implemented") },
    { label: "Add-ons", onClick: () => setToast("Extensions panel is not implemented") },
  ];

  const helpMenuItems = [
    { label: "Keyboard shortcuts", onClick: () => setToast("Try Ctrl+Z, Ctrl+Y, Ctrl+F, Ctrl+P") },
    { label: "About GridSync", onClick: () => setToast("GridSync Spreadsheet Editor") },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: "easeOut" }}
      className="h-screen flex flex-col bg-white text-[#3c4043] font-sans overflow-hidden"
    >
      {/* Top Bar - Google Sheets Style */}
      <motion.header initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="pt-2 px-4 bg-white border-b border-[#e0e0e0]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 flex items-center justify-center cursor-pointer" onClick={onBack}>
              <svg viewBox="0 0 48 48" className="w-8 h-8">
                <path fill="#0F9D58" d="M28 4H10c-2.2 0-4 1.8-4 4v32c0 2.2 1.8 4 4 4h28c2.2 0 4-1.8 4-4V18L28 4z"/>
                <path fill="#B7E1CD" d="M42 18H28V4l14 14z"/>
                <path fill="#F1F3F4" d="M14 22h20v4H14v-4zm0 8h20v4H14v-4zm0-16h10v4H14v-4z"/>
              </svg>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  onBlur={() => renameDocument(titleInput)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur();
                    }
                  }}
                  className="text-[18px] text-[#202124] leading-tight bg-transparent border-none outline-none focus:ring-1 focus:ring-[#1a73e8] px-1 rounded"
                />
                <Star 
                  className={`w-4 h-4 cursor-pointer transition-colors ${isStarred ? 'text-yellow-400 fill-yellow-400' : 'text-[#5f6368] hover:text-yellow-400'}`} 
                  onClick={() => setIsStarred(!isStarred)}
                />
                <div className="w-4 h-4 bg-[#5f6368]/10 rounded flex items-center justify-center ml-1 group relative">
                   <CheckCircle2 className="w-3 h-3 text-[#5f6368]" />
                   <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block bg-[#3c4043] text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-50">
                     {saveStatus === "saving" ? "Saving..." : saveStatus === "error" ? "Save failed" : "Document saved"}
                   </div>
                </div>
              </div>
              <nav className="flex items-center gap-1 mt-1">
                {Object.entries(menuItems).map(([name, items]) => (
                  <div key={name}>
                    <Dropdown
                      trigger={
                        <button className="text-[14px] text-[#202124] hover:bg-[#f1f3f4] px-1.5 py-0.5 rounded transition-colors cursor-pointer">
                          {name}
                        </button>
                      }
                      items={items}
                    />
                  </div>
                ))}
                <Dropdown
                  trigger={<button className="text-[14px] text-[#202124] hover:bg-[#f1f3f4] px-1.5 py-0.5 rounded transition-colors cursor-pointer">Data</button>}
                  items={dataMenuItems}
                />
                <Dropdown
                  trigger={<button className="text-[14px] text-[#202124] hover:bg-[#f1f3f4] px-1.5 py-0.5 rounded transition-colors cursor-pointer">Tools</button>}
                  items={toolsMenuItems}
                />
                <Dropdown
                  trigger={<button className="text-[14px] text-[#202124] hover:bg-[#f1f3f4] px-1.5 py-0.5 rounded transition-colors cursor-pointer">Extensions</button>}
                  items={extensionsMenuItems}
                />
                <Dropdown
                  trigger={<button className="text-[14px] text-[#202124] hover:bg-[#f1f3f4] px-1.5 py-0.5 rounded transition-colors cursor-pointer">Help</button>}
                  items={helpMenuItems}
                />
              </nav>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <button onClick={() => setToast("Version history is not implemented yet")} className="p-2 hover:bg-[#f1f3f4] rounded-full transition-colors group relative">
                <History className="w-5 h-5 text-[#5f6368]" />
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block bg-[#3c4043] text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-50">
                  Last edit was seconds ago
                </div>
              </button>
              <button onClick={() => setToast("Comments are not implemented yet")} className="p-2 hover:bg-[#f1f3f4] rounded-full transition-colors">
                <MessageSquare className="w-5 h-5 text-[#5f6368]" />
              </button>
              <button onClick={() => setToast("Meet integration is not implemented yet")} className="p-2 hover:bg-[#f1f3f4] rounded-full transition-colors flex items-center gap-1">
                <Video className="w-5 h-5 text-[#5f6368]" />
                <ChevronDown className="w-3 h-3 text-[#5f6368]" />
              </button>
            </div>
            <button 
              onClick={() => setShareModalOpen(true)}
              className="flex items-center gap-2 px-6 py-2 bg-[#c2e7ff] text-[#001d35] rounded-full text-sm font-medium hover:shadow-md transition-all"
            >
              <Lock className="w-4 h-4" />
              Share
            </button>
            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-medium cursor-pointer ring-2 ring-white">
              {user?.name.charAt(0)}
            </div>
          </div>
        </div>
      </motion.header>

      {/* Toolbar - Google Sheets Style */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.05 }}
        className="h-12 mx-4 my-1 bg-[#edf2fa] rounded-xl flex items-center px-4 gap-2 overflow-x-auto no-scrollbar shadow-sm border border-[#e0e0e0]"
      >
        <div className="flex items-center gap-1">
          <button onClick={handleUndo} className="p-2 hover:bg-[#dee1e6] rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px]">
            <Undo2 className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Undo</span>
          </button>
          <button onClick={handleRedo} className="p-2 hover:bg-[#dee1e6] rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px]">
            <Redo2 className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Redo</span>
          </button>
        </div>
        
        <div className="w-[1px] h-6 bg-[#c4c7c5] mx-1" />
        
        <button onClick={() => window.print()} className="p-2 hover:bg-[#dee1e6] rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px]">
          <Printer className="w-4 h-4 text-[#444746]" />
          <span className="text-[10px] text-[#444746] font-medium">Print</span>
        </button>
        
        <div className="w-[1px] h-6 bg-[#c4c7c5] mx-1" />
        
        <div className="flex items-center gap-1">
          <button 
            onClick={() => toggleFormat("bold")}
            className={`p-2 rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px] ${activeFormat.bold ? 'bg-[#d3e3fd]' : 'hover:bg-[#dee1e6]'}`}
          >
            <Bold className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Bold</span>
          </button>
          <button 
            onClick={() => toggleFormat("italic")}
            className={`p-2 rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px] ${activeFormat.italic ? 'bg-[#d3e3fd]' : 'hover:bg-[#dee1e6]'}`}
          >
            <Italic className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Italic</span>
          </button>
        </div>

        <div className="w-[1px] h-6 bg-[#c4c7c5] mx-1" />

        <div className="relative">
          <button 
            onClick={() => setTextColorPickerOpen(!textColorPickerOpen)}
            className="p-2 hover:bg-[#dee1e6] rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px]"
          >
            <Baseline className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Color</span>
          </button>
          {textColorPickerOpen && (
            <ColorPicker 
              onSelect={(color) => setCellColor(color, "color")} 
              onClose={() => setTextColorPickerOpen(false)} 
            />
          )}
        </div>

        <div className="relative">
          <button 
            onClick={() => setFillColorPickerOpen(!fillColorPickerOpen)}
            className="p-2 hover:bg-[#dee1e6] rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px]"
          >
            <Highlighter className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Fill</span>
          </button>
          {fillColorPickerOpen && (
            <ColorPicker 
              onSelect={(color) => setCellColor(color, "backgroundColor")} 
              onClose={() => setFillColorPickerOpen(false)} 
            />
          )}
        </div>

        <div className="w-[1px] h-6 bg-[#c4c7c5] mx-1" />

        <div className="flex items-center gap-1">
          <button 
            onClick={() => setAlignment("left")}
            className={`p-2 rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px] ${activeFormat.alignment === "left" ? 'bg-[#d3e3fd]' : 'hover:bg-[#dee1e6]'}`}
          >
            <AlignLeft className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Left</span>
          </button>
          <button 
            onClick={() => setAlignment("center")}
            className={`p-2 rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px] ${activeFormat.alignment === "center" ? 'bg-[#d3e3fd]' : 'hover:bg-[#dee1e6]'}`}
          >
            <AlignCenter className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Center</span>
          </button>
          <button 
            onClick={() => setAlignment("right")}
            className={`p-2 rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px] ${activeFormat.alignment === "right" ? 'bg-[#d3e3fd]' : 'hover:bg-[#dee1e6]'}`}
          >
            <AlignRight className="w-4 h-4 text-[#444746]" />
            <span className="text-[10px] text-[#444746] font-medium">Right</span>
          </button>
        </div>

        <div className="w-[1px] h-6 bg-[#c4c7c5] mx-1" />

        <button onClick={handleInsertLink} className="p-2 hover:bg-[#dee1e6] rounded-lg transition-colors flex flex-col items-center gap-0.5 min-w-[40px]">
          <Link className="w-4 h-4 text-[#444746]" />
          <span className="text-[10px] text-[#444746] font-medium">Link</span>
        </button>

        <div className="flex-1" />

        <div className="flex items-center bg-white/50 rounded-lg px-2 py-1 border border-[#c4c7c5] gap-2">
          <Search className="w-3.5 h-3.5 text-[#444746]" />
          <input 
            ref={findInputRef}
            type="text" 
            placeholder="Find in sheet..." 
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleFindNext();
              }
            }}
            className="bg-transparent border-none outline-none text-[12px] w-32 text-[#444746]"
          />
        </div>
      </motion.div>

      {/* Formula Bar - Google Sheets Style */}
      {viewOptions.showFormulaBar && (
      <div className="h-9 border-b border-[#e0e0e0] flex items-center px-2 gap-0 bg-white">
        <div className="w-12 text-center text-[13px] text-[#5f6368] font-medium border-r border-[#e0e0e0] h-full flex items-center justify-center">
          {selectedCell || ""}
        </div>
        <div className="px-2 flex items-center justify-center h-full border-r border-[#e0e0e0] w-10">
          <span className="text-[14px] italic font-serif text-[#5f6368]">fx</span>
        </div>
        <input 
          type="text"
          value={formulaValue}
          onChange={(e) => handleFormulaChange(e.target.value)}
          placeholder=""
          className="flex-1 bg-transparent border-none outline-none text-[14px] px-3 text-[#202124]"
        />
      </div>
      )}

      {/* Grid Area */}
      <div className="flex-1 overflow-hidden relative">
        <Grid 
          cells={cells} 
          presence={presence}
          selectedCell={selectedCell}
          onCellSelect={handleCellSelect}
          onCellUpdate={applyCellUpdate}
          showGridlines={viewOptions.showGridlines}
        />
      </div>

      {/* Footer - Google Sheets Style */}
      <motion.footer initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.09 }} className="h-10 border-t border-[#e0e0e0] bg-[#f8f9fa] flex items-center px-4 justify-between z-10">
        <div className="flex items-center h-full">
          <button onClick={handleNewDocument} className="p-2 hover:bg-[#e8eaed] rounded transition-colors mr-2">
            <Plus className="w-4 h-4 text-[#5f6368]" />
          </button>
          <button onClick={() => setToast("Sheet menu opened")} className="p-2 hover:bg-[#e8eaed] rounded transition-colors mr-4">
            <Menu className="w-4 h-4 text-[#5f6368]" />
          </button>
          <div className="h-full flex items-center">
            <div className="h-full px-6 bg-white border-x border-[#e0e0e0] flex items-center gap-2 text-[14px] text-[#1a73e8] font-medium border-t-2 border-t-[#1a73e8] cursor-pointer">
              Sheet1
              <ChevronDown className="w-3 h-3" />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-[#5f6368]">
           <div className="flex items-center gap-1">
             <Users className="w-3 h-3" />
             {presence.length + 1} active
           </div>
           <AnimatePresence>
             {statusMessage && (
               <motion.span
                 initial={{ opacity: 0, y: 4 }}
                 animate={{ opacity: 1, y: 0 }}
                 exit={{ opacity: 0, y: -4 }}
                 transition={{ duration: 0.18 }}
                 className="rounded-full bg-[#d3e3fd] text-[#113355] px-3 py-1"
               >
                 {statusMessage}
               </motion.span>
             )}
           </AnimatePresence>
        </div>
      </motion.footer>

      {/* Share Modal */}
      <AnimatePresence>
        {shareModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShareModalOpen(false)}
              className="absolute inset-0 bg-black/50"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-medium text-[#202124]">Share "{titleInput || docTitle}"</h2>
                  <button onClick={() => setShareModalOpen(false)} className="p-2 hover:bg-[#f1f3f4] rounded-full transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="mb-6">
                  <label className="block text-sm font-medium text-[#5f6368] mb-2">Add people and groups</label>
                  <div className="flex items-center gap-2 p-2 border border-[#e0e0e0] rounded-lg focus-within:ring-2 focus-within:ring-[#1a73e8] transition-all">
                    <input type="text" placeholder="Enter email address" className="flex-1 outline-none text-sm" />
                    <button className="text-[#1a73e8] text-sm font-medium px-2">Done</button>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="text-sm font-medium text-[#202124] mb-3">People with access</h3>
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs">
                        {user?.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#202124]">{user?.name} (you)</p>
                        <p className="text-xs text-[#5f6368]">Owner</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[#e0e0e0]">
                  <button onClick={copyShareLink} className="flex items-center gap-2 text-[#1a73e8] text-sm font-medium hover:bg-[#f1f3f4] px-4 py-2 rounded-full transition-colors">
                    <Link className="w-4 h-4" />
                    Copy link
                  </button>
                  <button onClick={() => setShareModalOpen(false)} className="bg-[#1a73e8] text-white text-sm font-medium px-6 py-2 rounded-full hover:shadow-md transition-all">
                    Done
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
