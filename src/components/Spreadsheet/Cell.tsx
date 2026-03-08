import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CellData, PresenceUser } from "../../types";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface CellProps {
  id: string;
  data?: CellData;
  presence: PresenceUser[];
  isSelected: boolean;
  showGridlines?: boolean;
  onSelect: () => void;
  onUpdate: (formula: string) => void;
}

const Cell: React.FC<CellProps> = ({ id, data, presence, isSelected, showGridlines = true, onSelect, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleStartEditing = (e: any) => {
      if (e.detail.cellId === id) {
        setIsEditing(true);
        setEditValue(e.detail.char);
      }
    };
    window.addEventListener("start-editing", handleStartEditing);
    return () => window.removeEventListener("start-editing", handleStartEditing);
  }, [id]);

  useEffect(() => {
    if (isSelected && isEditing && inputRef.current) {
      inputRef.current.focus();
      // Move cursor to end
      const len = inputRef.current.value.length;
      inputRef.current.setSelectionRange(len, len);
    }
  }, [isEditing, isSelected]);

  const handleDoubleClick = () => {
    setIsEditing(true);
    setEditValue(data?.formula || "");
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (editValue !== (data?.formula || "")) {
      onUpdate(editValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleBlur();
    } else if (e.key === "Escape") {
      setIsEditing(false);
      setEditValue(data?.formula || "");
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    onSelect();
  };

  const format = data?.format || {};

  return (
    <div 
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      className={cn(
        "w-32 h-8 relative cursor-cell transition-all flex items-center px-2 text-[13px]",
        showGridlines && "border-r border-b border-[#e0e0e0]",
        isSelected ? "bg-white ring-2 ring-[#1a73e8] z-10" : "bg-white",
        format.bold && "font-bold",
        format.italic && "italic"
      )}
      style={{
        color: format.color,
        backgroundColor: format.backgroundColor || "white",
        justifyContent: format.alignment === "center" ? "center" : format.alignment === "right" ? "flex-end" : "flex-start",
        textAlign: format.alignment || "left",
      }}
    >
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full h-full bg-transparent border-none outline-none text-[13px]"
        />
      ) : (
        <span className="truncate w-full">
          {data?.value || ""}
        </span>
      )}

      {/* Active cell dot */}
      {isSelected && (
        <div className="absolute bottom-[-3px] right-[-3px] w-1.5 h-1.5 bg-[#1a73e8] border border-white z-20" />
      )}

      {/* Presence Indicators */}
      <div className="absolute top-0 right-0 flex -space-x-1 p-0.5">
        {presence.map((p) => (
          <motion.div
            key={p.socketId}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-1.5 h-1.5 rounded-full shadow-sm"
            style={{ backgroundColor: p.color }}
            title={p.name}
          />
        ))}
      </div>

      {/* Selection Border for other users */}
      {presence.length > 0 && !isSelected && (
        <div 
          className="absolute inset-0 border-2 pointer-events-none opacity-40"
          style={{ borderColor: presence[0].color }}
        />
      )}
    </div>
  );
};

export default Cell;
