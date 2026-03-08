import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Dashboard from "./components/Dashboard";
import Spreadsheet from "./components/Spreadsheet/Spreadsheet";

export default function App() {
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);

  const handleSelectDoc = (id: string) => {
    setCurrentDocId(id);
  };

  const handleBack = () => {
    setCurrentDocId(null);
  };

  return (
    <div className="w-full h-full">
      <AnimatePresence mode="wait">
        {currentDocId ? (
          <motion.div
            key="sheet-view"
            initial={{ opacity: 0, scale: 0.992, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.996, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="h-full overflow-hidden"
          >
            <Spreadsheet docId={currentDocId} onBack={handleBack} />
          </motion.div>
        ) : (
          <motion.div
            key="dashboard-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="h-full overflow-y-auto overflow-x-hidden"
          >
            <Dashboard onSelectDoc={handleSelectDoc} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

