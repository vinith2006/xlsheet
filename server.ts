import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import { nanoid } from "nanoid";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("spreadsheet.db");

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cells (
    doc_id TEXT,
    cell_id TEXT,
    value TEXT,
    formula TEXT,
    format TEXT,
    PRIMARY KEY (doc_id, cell_id),
    FOREIGN KEY (doc_id) REFERENCES documents(id) ON DELETE CASCADE
  );
`);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/documents", (req, res) => {
    const docs = db.prepare("SELECT * FROM documents ORDER BY updated_at DESC").all();
    res.json(docs);
  });

  app.post("/api/documents", (req, res) => {
    const { title } = req.body;
    const id = nanoid(10);
    db.prepare("INSERT INTO documents (id, title) VALUES (?, ?)").run(id, title || "Untitled Sheet");
    res.json({ id, title });
  });

  app.get("/api/documents/:id", (req, res) => {
    const doc = db.prepare("SELECT * FROM documents WHERE id = ?").get(req.params.id);
    if (!doc) return res.status(404).json({ error: "Not found" });
    
    const cells = db.prepare("SELECT * FROM cells WHERE doc_id = ?").all(req.params.id);
    res.json({ ...doc, cells });
  });

  app.put("/api/documents/:id/cells", (req, res) => {
    const doc = db.prepare("SELECT id FROM documents WHERE id = ?").get(req.params.id);
    if (!doc) return res.status(404).json({ error: "Not found" });

    const nextCells = Array.isArray(req.body?.cells) ? req.body.cells : [];
    const clearCells = db.prepare("DELETE FROM cells WHERE doc_id = ?");
    const insertCell = db.prepare(
      "INSERT INTO cells (doc_id, cell_id, value, formula, format) VALUES (?, ?, ?, ?, ?)"
    );

    const tx = db.transaction(() => {
      clearCells.run(req.params.id);
      for (const c of nextCells) {
        insertCell.run(
          req.params.id,
          c.cell_id,
          c.value || "",
          c.formula || "",
          JSON.stringify(c.format || {})
        );
      }
      db.prepare("UPDATE documents SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(req.params.id);
    });

    tx();

    io.to(req.params.id).emit("cells-replaced", {
      cells: nextCells,
    });

    res.json({ ok: true, count: nextCells.length });
  });

  app.patch("/api/documents/:id", (req, res) => {
    const { title } = req.body;
    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "Title is required" });
    }

    const result = db
      .prepare("UPDATE documents SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
      .run(title.trim(), req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: "Not found" });
    }

    const updated = db.prepare("SELECT * FROM documents WHERE id = ?").get(req.params.id);
    res.json(updated);
  });

  app.delete("/api/documents/:id", (req, res) => {
    const result = db.prepare("DELETE FROM documents WHERE id = ?").run(req.params.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: "Not found" });
    }
    res.status(204).send();
  });

  app.post("/api/documents/:id/copy", (req, res) => {
    const sourceDoc = db.prepare("SELECT * FROM documents WHERE id = ?").get(req.params.id);
    if (!sourceDoc) {
      return res.status(404).json({ error: "Not found" });
    }

    const newId = nanoid(10);
    const copyTitle = `${sourceDoc.title} (Copy)`;
    db.prepare("INSERT INTO documents (id, title) VALUES (?, ?)").run(newId, copyTitle);

    const sourceCells = db.prepare("SELECT * FROM cells WHERE doc_id = ?").all(req.params.id) as any[];
    const insertCell = db.prepare(
      "INSERT INTO cells (doc_id, cell_id, value, formula, format) VALUES (?, ?, ?, ?, ?)"
    );

    const tx = db.transaction(() => {
      for (const cell of sourceCells) {
        insertCell.run(newId, cell.cell_id, cell.value, cell.formula, cell.format);
      }
    });
    tx();

    res.status(201).json({ id: newId, title: copyTitle });
  });

  // Socket.io logic
  const presence: Record<string, any> = {};

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-document", ({ docId, user }) => {
      socket.join(docId);
      presence[socket.id] = { ...user, docId, socketId: socket.id };
      
      // Broadcast presence to others in the room
      const usersInRoom = Object.values(presence).filter((p: any) => p.docId === docId);
      io.to(docId).emit("presence-update", usersInRoom);
    });

    socket.on("cell-update", ({ docId, cellId, value, formula, format }) => {
      // Persist to DB
      db.prepare(`
        INSERT INTO cells (doc_id, cell_id, value, formula, format)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(doc_id, cell_id) DO UPDATE SET
          value = excluded.value,
          formula = excluded.formula,
          format = excluded.format
      `).run(docId, cellId, value, formula, JSON.stringify(format));

      db.prepare("UPDATE documents SET updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(docId);

      // Broadcast to others
      socket.to(docId).emit("cell-updated", { cellId, value, formula, format });
    });

    socket.on("cursor-move", ({ docId, cellId }) => {
      if (presence[socket.id]) {
        presence[socket.id].activeCell = cellId;
        const usersInRoom = Object.values(presence).filter((p: any) => p.docId === docId);
        io.to(docId).emit("presence-update", usersInRoom);
      }
    });

    socket.on("disconnect", () => {
      const user = presence[socket.id];
      if (user) {
        const docId = user.docId;
        delete presence[socket.id];
        const usersInRoom = Object.values(presence).filter((p: any) => p.docId === docId);
        io.to(docId).emit("presence-update", usersInRoom);
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
