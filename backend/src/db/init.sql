PRAGMA foreign_keys = ON; 

CREATE TABLE IF NOT EXISTS habitos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  data_criacao TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS habito_checks(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_habito INTEGER NOT NULL,
  dia TEXT NOT NULL, 
  data_criacao TEXT NOT NULL DEFAULT (datetime('now')),

  FOREIGN KEY (id_habito) REFERENCES habitos(id) ON DELETE CASCADE,
  UNIQUE (id_habito, dia)
);