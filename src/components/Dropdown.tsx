import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight } from "lucide-react";

interface DropdownItem {
  label?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  onClick?: () => void;
  divider?: boolean;
  children?: DropdownItem[];
}

interface DropdownProps {
  trigger: React.ReactNode;
  items: DropdownItem[];
  align?: "left" | "right";
  className?: string;
}

export default function Dropdown({ trigger, items, align = "left", className = "" }: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className={`relative inline-block ${className}`} ref={containerRef}>
      <div onClick={() => setIsOpen(!isOpen)} className="cursor-pointer">
        {trigger}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            transition={{ duration: 0.1 }}
            className={`absolute top-full z-50 mt-1 min-w-[200px] bg-white border border-[#e0e0e0] shadow-lg rounded py-1 ${
              align === "left" ? "left-0" : "right-0"
            }`}
          >
            {items.map((item, idx) => (
              <React.Fragment key={idx}>
                {item.divider ? (
                  <div className="h-[1px] bg-[#e0e0e0] my-1" />
                ) : (
                  <div
                    className="flex items-center justify-between px-3 py-1.5 hover:bg-[#f1f3f4] cursor-pointer group relative"
                    onClick={() => {
                      if (!item.children) {
                        item.onClick?.();
                        setIsOpen(false);
                      }
                    }}
                  >
                    <div className="flex items-center gap-3">
                      {item.icon && <span className="w-4 h-4 text-[#5f6368]">{item.icon}</span>}
                      <span className="text-[14px] text-[#202124]">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.shortcut && <span className="text-[12px] text-[#5f6368]">{item.shortcut}</span>}
                      {item.children && <ChevronRight className="w-3 h-3 text-[#5f6368]" />}
                    </div>

                    {/* Submenu */}
                    {item.children && (
                      <div className="absolute left-full top-0 hidden group-hover:block pl-1">
                        <div className="min-w-[200px] bg-white border border-[#e0e0e0] shadow-lg rounded py-1">
                          {item.children.map((child, cIdx) => (
                            <div
                              key={cIdx}
                              className="px-3 py-1.5 hover:bg-[#f1f3f4] cursor-pointer flex items-center justify-between"
                              onClick={(e) => {
                                e.stopPropagation();
                                child.onClick?.();
                                setIsOpen(false);
                              }}
                            >
                              <span className="text-[14px] text-[#202124]">{child.label}</span>
                              {child.shortcut && <span className="text-[12px] text-[#5f6368]">{child.shortcut}</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </React.Fragment>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
