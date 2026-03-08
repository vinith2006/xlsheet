import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Plus, Table as TableIcon, Clock, ChevronRight, Search, Sparkles, FolderKanban } from "lucide-react";
import { Document } from "../types";

interface DashboardProps {
  onSelectDoc: (id: string) => void;
}

export default function Dashboard({ onSelectDoc }: DashboardProps) {
  const [docs, setDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/documents")
      .then((res) => res.json())
      .then((data) => {
        setDocs(data);
        setLoading(false);
      });
  }, []);

  const createDoc = async () => {
    const res = await fetch("/api/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Untitled Spreadsheet" }),
    });
    const newDoc = await res.json();
    onSelectDoc(newDoc.id);
  };

  const filteredDocs = docs.filter((doc) =>
    doc.title.toLowerCase().includes(search.toLowerCase())
  );

  const totalDocs = filteredDocs.length;

  return (
    <div className="min-h-full bg-[#f1f4f2] font-sans text-[#141414] relative overflow-x-hidden">
      <div className="pointer-events-none absolute -top-36 -left-20 h-72 w-72 rounded-full bg-[#4f9d69]/20 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute top-16 -right-24 h-80 w-80 rounded-full bg-[#2a6adf]/15 blur-3xl animate-float-slower" />
      <div className="pointer-events-none absolute bottom-10 left-1/3 h-64 w-64 rounded-full bg-[#f5b942]/12 blur-3xl animate-float-slow" />

      <header className="bg-white/70 backdrop-blur-xl border-b border-[#141414]/10 px-4 md:px-8 py-4 flex items-center justify-between sticky top-0 z-20">
        <motion.div
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
          className="flex items-center gap-3"
        >
          <div className="w-11 h-11 bg-[#1b4332] rounded-xl flex items-center justify-center shadow-lg shadow-[#1b4332]/25">
            <TableIcon className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">GridSync</h1>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#1b4332]/70">Workspace</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.06 }}
          className="flex items-center gap-2 md:gap-4"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#141414]/40" />
            <input
              type="text"
              placeholder="Search documents..."
              className="pl-10 pr-4 py-2 bg-white/80 border border-[#141414]/10 rounded-full text-sm focus:ring-2 focus:ring-[#1b4332]/20 outline-none w-40 md:w-64 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <motion.button
            onClick={createDoc}
            whileHover={{ y: -1.5 }}
            whileTap={{ scale: 0.98 }}
            className="bg-[#1b4332] text-white px-4 md:px-6 py-2 rounded-full text-sm font-medium hover:bg-[#163d2d] transition-colors flex items-center gap-2 shadow-md shadow-[#1b4332]/25"
          >
            <Plus className="w-4 h-4" />
            New Sheet
          </motion.button>
        </motion.div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12 pb-14 md:pb-16 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="rounded-3xl bg-gradient-to-r from-[#1b4332] via-[#295c46] to-[#2f6f52] p-6 md:p-8 text-white mb-8 shadow-xl shadow-[#1b4332]/20"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-white/70 mb-2">Collaborative Spreadsheet Studio</p>
              <h2 className="text-2xl md:text-4xl font-semibold tracking-tight">Build, Analyze, and Share Faster</h2>
            </div>
            <div className="flex items-center gap-2 text-sm bg-white/10 px-4 py-2 rounded-2xl border border-white/20 w-fit">
              <Sparkles className="w-4 h-4" />
              Live formulas and multi-user presence
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.35 }}
          className="flex flex-wrap items-center justify-between gap-3 mb-6"
        >
          <h3 className="text-2xl font-semibold tracking-tight">Your Workspace</h3>
          <div className="flex items-center gap-2 text-sm text-[#244735] bg-white/80 border border-[#244735]/10 rounded-full px-4 py-2">
            <FolderKanban className="w-4 h-4" />
            {totalDocs} documents
          </div>
        </motion.div>

        <div className="flex flex-wrap gap-2 mb-7">
          {["Realtime", "Formulas", "CSV Export", "Presence"].map((chip, i) => (
            <motion.span
              key={chip}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 + i * 0.04 }}
              className="text-xs uppercase tracking-wider px-3 py-1.5 rounded-full bg-white/75 border border-[#141414]/10 text-[#1f3028]"
            >
              {chip}
            </motion.span>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-52 bg-white/90 rounded-3xl animate-pulse border border-[#141414]/5" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <motion.button
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              onClick={createDoc}
              whileHover={{ y: -6, scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              className="h-52 bg-white/90 border-2 border-dashed border-[#1b4332]/25 rounded-3xl flex flex-col items-center justify-center gap-4 hover:border-[#1b4332]/50 hover:bg-white transition-all group shadow-lg shadow-black/5"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#1b4332]/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Plus className="w-7 h-7 text-[#1b4332]/65" />
              </div>
              <span className="text-sm font-medium text-[#1f3028]/70">Create blank sheet</span>
            </motion.button>

            {filteredDocs.map((doc, idx) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.35 }}
                whileHover={{ y: -7, scale: 1.01 }}
                onClick={() => onSelectDoc(doc.id)}
                className="bg-white/95 p-6 rounded-3xl border border-[#141414]/8 hover:shadow-2xl hover:shadow-[#1b4332]/10 transition-all cursor-pointer group relative overflow-hidden"
              >
                <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1b4332]/70 via-[#2f6f52]/50 to-transparent" />
                <div className="flex flex-col h-full justify-between">
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-10 h-10 bg-[#1b4332]/8 rounded-xl flex items-center justify-center text-[#1b4332]/65">
                        <TableIcon className="w-5 h-5" />
                      </div>
                      <ChevronRight className="w-5 h-5 text-[#141414]/20 group-hover:text-[#1b4332]/70 transition-colors" />
                    </div>
                    <h3 className="font-semibold text-lg mb-1 group-hover:text-[#163d2d] transition-colors truncate">
                      {doc.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-[#141414]/45">
                      <Clock className="w-3 h-3" />
                      <span>Last edited {new Date(doc.updated_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-[#141414]/8 flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {[1, 2].map((i) => (
                        <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-[#1b4332]/14" />
                      ))}
                    </div>
                    <span className="text-[10px] uppercase tracking-widest font-bold text-[#1b4332]/45">
                      Shared
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
