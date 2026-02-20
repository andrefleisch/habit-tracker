import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initSqlPath = path.join(__dirname, 'init.sql');

const caminhoDb = path.join(__dirname, '..', '..', 'habito.db');

const db = new Database(caminhoDb);

db.pragma('foreign_keys = ON');

const initSql = fs.readFileSync(initSqlPath, 'utf-8');
db.exec(initSql);

export default db;
