import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db;
let dbPath;
let saveInterval;

// Initialize database with custom path
export async function initDatabase(customPath) {
  const SQL = await initSqlJs();

  // Use custom path or default
  dbPath = customPath || path.join(__dirname, 'salary.db');

  // Ensure directory exists
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // Load existing database or create new one
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON');

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS shops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS positions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS employee_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      shop_id INTEGER NOT NULL,
      position_id INTEGER NOT NULL,
      std_base REAL DEFAULT 0,
      social_security_subsidy REAL DEFAULT 0,
      comp_subsidy REAL DEFAULT 0,
      post_subsidy REAL DEFAULT 0,
      status INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (shop_id) REFERENCES shops(id),
      FOREIGN KEY (position_id) REFERENCES positions(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS monthly_salary_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      position_name TEXT,
      actual_attendance REAL DEFAULT 0,
      public_holidays REAL DEFAULT 0,
      leave_days REAL DEFAULT 0,
      full_attendance_bonus REAL DEFAULT 0,
      performance_review REAL DEFAULT 0,
      task_bonus REAL DEFAULT 0,
      public_holiday_subsidy REAL DEFAULT 0,
      late_missed_clockin REAL DEFAULT 0,
      commission REAL DEFAULT 0,
      no_complaint_bonus REAL DEFAULT 0,
      no_error_bonus REAL DEFAULT 0,
      position_subsidy REAL DEFAULT 0,
      other_bonus REAL DEFAULT 0,
      calculated_net_salary REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (employee_id) REFERENCES employee_profiles(id),
      UNIQUE(employee_id, year, month)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);

  // Insert default settings if not exists
  const defaultDays = db.exec("SELECT value FROM system_settings WHERE key = 'work_days_per_month'");
  if (defaultDays.length === 0 || defaultDays[0].values.length === 0) {
    db.run("INSERT INTO system_settings (key, value) VALUES (?, ?)", ['work_days_per_month', '26']);
  }

  // Insert default positions if empty
  const posCount = db.exec('SELECT COUNT(*) as count FROM positions');
  if (posCount[0].values[0][0] === 0) {
    const positions = ['店长', '课长', '营业员', '收银员', '导购'];
    positions.forEach(name => {
      db.run('INSERT INTO positions (name) VALUES (?)', [name]);
    });
  }

  // Save to file
  saveDatabase();

  // Auto-save every 30 seconds
  if (saveInterval) clearInterval(saveInterval);
  saveInterval = setInterval(saveDatabase, 30000);

  return db;
}

// Save database to file
function saveDatabase() {
  if (!db || !dbPath) return;
  try {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  } catch (e) {
    console.error('Failed to save database:', e);
  }
}

// Helper to run query and return results as array of objects
export function query(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);

  const results = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row);
  }
  stmt.free();
  return results;
}

// Helper to run query and return first row
export function queryOne(sql, params = []) {
  const results = query(sql, params);
  return results.length > 0 ? results[0] : null;
}

// Helper to run insert/update/delete
export function run(sql, params = []) {
  db.run(sql, params);
  return {
    lastInsertRowid: db.exec('SELECT last_insert_rowid()')[0]?.values[0]?.[0] || 0,
    changes: db.getRowsModified()
  };
}

// Helper to run multiple operations in a transaction
export function transaction(fn) {
  try {
    db.exec('BEGIN TRANSACTION');
    const result = fn();
    db.exec('COMMIT');
    saveDatabase();
    return result;
  } catch (e) {
    try {
      db.exec('ROLLBACK');
    } catch (rollbackError) {
      // Ignore rollback errors
    }
    throw e;
  }
}

// Get database path
export function getDbPath() {
  return dbPath;
}

export default { query, queryOne, run, transaction, getDbPath };
