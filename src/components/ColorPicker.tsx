import React from "react";

interface ColorPickerProps {
  onSelect: (color: string) => void;
  onClose: () => void;
}

const COLORS = [
  "#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#efefef", "#f3f3f3", "#ffffff",
  "#980000", "#ff0000", "#ff9900", "#ffff00", "#00ff00", "#00ffff", "#4a86e8", "#0000ff", "#9900ff", "#ff00ff",
  "#e6b8af", "#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#d0e0e3", "#c9daf8", "#cfe2f3", "#d9d2e9", "#ead1dc",
  "#dd7e6b", "#ea9999", "#f9cb9c", "#ffe599", "#b6d7a8", "#a2c4c9", "#a4c2f4", "#9fc5e8", "#b4a7d6", "#d5a6bd",
];

export default function ColorPicker({ onSelect, onClose }: ColorPickerProps) {
  return (
    <div className="absolute top-full z-50 mt-1 p-2 bg-white border border-[#e0e0e0] shadow-lg rounded grid grid-cols-10 gap-1 w-[240px]">
      {COLORS.map((color) => (
        <div
          key={color}
          className="w-5 h-5 rounded-sm cursor-pointer border border-black/5 hover:scale-110 transition-transform"
          style={{ backgroundColor: color }}
          onClick={() => {
            onSelect(color);
            onClose();
          }}
        />
      ))}
      <div 
        className="col-span-10 text-center py-1 mt-1 text-[12px] text-[#5f6368] hover:bg-[#f1f3f4] cursor-pointer rounded"
        onClick={() => {
          onSelect("transparent");
          onClose();
        }}
      >
        Reset
      </div>
    </div>
  );
}
