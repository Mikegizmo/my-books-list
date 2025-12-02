// index.js
const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const db = require("./db");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Helpers
function sanitizeBookInput(body) {
  const title = (body.title || "").trim();
  const author = (body.author || "").trim();
  const month_read = parseInt(body.month_read, 10);
  const year_read = parseInt(body.year_read, 10);
  const rating = body.rating === null || body.rating === "" ? null : parseInt(body.rating, 10);
  const notes = body.notes ? String(body.notes).trim() : null;

  return { title, author, month_read, year_read, rating, notes };
}

// GET /api/books?year=YYYY
app.get("/api/books", async (req, res) => {
  try {
    const { year } = req.query;
    if (year) {
      const result = await db.query(
        "SELECT * FROM books WHERE year_read = $1 ORDER BY year_read DESC, month_read DESC, created_at DESC",
        [parseInt(year, 10)]
      );
      return res.json(result.rows);
    } else {
      const result = await db.query(
        "SELECT * FROM books ORDER BY year_read DESC, month_read DESC, created_at DESC"
      );
      return res.json(result.rows);
    }
  } catch (err) {
    console.error("GET /api/books error:", err);
    res.status(500).json({ error: "Failed to fetch books." });
  }
});

// GET /api/books/search?q=...
app.get("/api/books/search", async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) {
      return res.json([]);
    }

    // Basic ILIKE search on title and author (works fine for moderate datasets)
    const term = `%${q}%`;
    const result = await db.query(
      `SELECT * FROM books WHERE title ILIKE $1 OR author ILIKE $1 ORDER BY year_read DESC, month_read DESC`,
      [term]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("GET /api/books/search error:", err);
    res.status(500).json({ error: "Search failed." });
  }
});

// POST /api/books
app.post("/api/books", async (req, res) => {
  try {
    const { title, author, month_read, year_read, rating, notes } = sanitizeBookInput(req.body);

    // basic validation:
    if (!title || !author || !month_read || !year_read) {
      return res.status(400).json({ error: "title, author, month_read, and year_read are required." });
    }

    if (month_read < 1 || month_read > 12) {
      return res.status(400).json({ error: "month_read must be between 1 and 12." });
    }

    const id = uuidv4();
    const now = new Date();

    const insert = `
      INSERT INTO books (id, title, author, month_read, year_read, rating, notes, created_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8)
      RETURNING *;
    `;
    const values = [id, title, author, month_read, year_read, rating, notes, now];
    const result = await db.query(insert, values);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("POST /api/books error:", err);
    res.status(500).json({ error: "Failed to create book." });
  }
});

// PUT /api/books/:id
app.put("/api/books/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const { title, author, month_read, year_read, rating, notes } = sanitizeBookInput(req.body);

    if (!title || !author || !month_read || !year_read) {
      return res.status(400).json({ error: "title, author, month_read, and year_read are required." });
    }

    const now = new Date();
    const update = `
      UPDATE books
      SET title=$1, author=$2, month_read=$3, year_read=$4, rating=$5, notes=$6, updated_at=$7
      WHERE id=$8
      RETURNING *;
    `;
    const values = [title, author, month_read, year_read, rating, notes, now, id];
    const result = await db.query(update, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Book not found." });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error("PUT /api/books/:id error:", err);
    res.status(500).json({ error: "Failed to update book." });
  }
});

// DELETE /api/books/:id
app.delete("/api/books/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const result = await db.query("DELETE FROM books WHERE id=$1 RETURNING *", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Book not found." });
    }
    res.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/books/:id error:", err);
    res.status(500).json({ error: "Failed to delete book." });
  }
});

// Fallback
app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Start
app.listen(PORT, () => {
  console.log(`MyBooks API listening on port ${PORT}`);
});
