-- create_books_table.sql
CREATE TABLE IF NOT EXISTS books (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  month_read INTEGER NOT NULL CHECK (month_read >= 1 AND month_read <= 12),
  year_read INTEGER NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- optional index for faster search by title/author
CREATE INDEX IF NOT EXISTS idx_books_title_author ON books USING gin (
  to_tsvector('english', coalesce(title,'') || ' ' || coalesce(author,''))
);
