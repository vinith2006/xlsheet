import { useState, useEffect, useCallback, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { nanoid } from "nanoid";
import { CellData, User, PresenceUser, CellFormat } from "../types";
import { parseFormula } from "../utils/formulas";

const COLORS = ["#FF5733", "#33FF57", "#3357FF", "#F333FF", "#FF33A8", "#33FFF3"];

export function useSpreadsheet(docId: string) {
  const [cells, setCells] = useState<Record<string, CellData>>({});
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [docTitle, setDocTitle] = useState("");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    // Initialize user
    const storedUser = localStorage.getItem("gridsync_user");
    let currentUser: User;
    if (storedUser) {
      currentUser = JSON.parse(storedUser);
    } else {
      currentUser = {
        id: nanoid(),
        name: `User ${Math.floor(Math.random() * 1000)}`,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      };
      localStorage.setItem("gridsync_user", JSON.stringify(currentUser));
    }
    setUser(currentUser);

    // Fetch initial data
    fetch(`/api/documents/${docId}`)
      .then((res) => res.json())
      .then((data) => {
        setDocTitle(data.title);
        const cellMap: Record<string, CellData> = {};
        data.cells.forEach((c: any) => {
          cellMap[c.cell_id] = {
            value: c.value,
            formula: c.formula,
            format: JSON.parse(c.format || "{}"),
          };
        });
        setCells(cellMap);
      })
      .catch(() => {
        setSaveStatus("error");
      });

    // Setup Socket.io
    const socket = io();
    socketRef.current = socket;

    socket.emit("join-document", { docId, user: currentUser });

    socket.on("cell-updated", ({ cellId, value, formula, format }) => {
      setCells((prev) => ({
        ...prev,
        [cellId]: { value, formula, format },
      }));
    });

    socket.on("presence-update", (users: PresenceUser[]) => {
      setPresence(users);
    });

    socket.on("cells-replaced", ({ cells: incomingCells }) => {
      const next: Record<string, CellData> = {};
      (incomingCells || []).forEach((c: any) => {
        next[c.cell_id] = {
          value: c.value,
          formula: c.formula,
          format: typeof c.format === "string" ? JSON.parse(c.format || "{}") : (c.format || {}),
        };
      });
      setCells(next);
      setSaveStatus("saved");
    });

    return () => {
      socket.disconnect();
    };
  }, [docId]);

  const updateCell = useCallback(
    (cellId: string, formula: string, format?: CellFormat) => {
      setSaveStatus("saving");
      
      const value = formula.startsWith("=") ? parseFormula(formula, cells) : formula;
      const newCellData = { value, formula, format: format || cells[cellId]?.format || {} };

      setCells((prev) => ({
        ...prev,
        [cellId]: newCellData,
      }));

      socketRef.current?.emit("cell-update", {
        docId,
        cellId,
        ...newCellData,
      });

      // Recalculate all formulas that might depend on this cell
      // Simple approach: re-evaluate all formulas
      setTimeout(() => {
        setCells((prev) => {
          const updated = { ...prev };
          Object.keys(updated).forEach((id) => {
            if (updated[id].formula.startsWith("=")) {
              updated[id].value = parseFormula(updated[id].formula, updated);
            }
          });
          return updated;
        });
        setSaveStatus("saved");
      }, 100);
    },
    [docId, cells]
  );

  const moveCursor = useCallback(
    (cellId: string) => {
      socketRef.current?.emit("cursor-move", { docId, cellId });
    },
    [docId]
  );

  const replaceCells = useCallback(
    async (nextCells: Record<string, CellData>) => {
      setSaveStatus("saving");
      setCells(nextCells);

      try {
        const payload = Object.entries(nextCells).map(([cell_id, value]) => ({
          cell_id,
          value: value.value,
          formula: value.formula,
          format: value.format || {},
        }));

        const res = await fetch(`/api/documents/${docId}/cells`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cells: payload }),
        });

        if (!res.ok) throw new Error("Failed to replace cells");
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    },
    [docId]
  );

  const renameDocument = useCallback(async (title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;

    setSaveStatus("saving");
    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      if (!res.ok) throw new Error("Failed to rename document");
      setDocTitle(trimmed);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [docId]);

  return {
    cells,
    presence,
    user,
    docTitle,
    saveStatus,
    updateCell,
    moveCursor,
    renameDocument,
    replaceCells,
  };
}
