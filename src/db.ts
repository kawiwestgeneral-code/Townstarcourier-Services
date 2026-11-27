import Database from 'better-sqlite3';
import fs from 'fs';

/**
 * DATABASE CONNECTION STRATEGY:
 * By default, this app uses SQLite (better-sqlite3) for the AI Studio environment.
 * 
 * LOCAL DEVELOPMENT (XAMPP/MySQL):
 * If you download this project and want to use MySQL:
 * 1. Ensure mysql2 is installed (npm install mysql2)
 * 2. Set DB_TYPE="mysql" in your .env file
 * 3. Use the MySQL connection logic found in src/db-mysql.ts
 */

const isMysql = process.env.DB_TYPE === 'mysql';
if (isMysql) {
  console.log('--- DATABASE MODE: MYSQL (XAMPP) ---');
  console.log('To use MySQL, migrate your queries to async in server.ts.');
} else {
  console.log('--- DATABASE MODE: SQLITE (DEFAULT) ---');
}

function openDatabase(dbPath: string): Database.Database {
  const instance = new Database(dbPath);
  try {
    const check = instance.pragma('quick_check', { simple: true });
    if (check !== 'ok') {
      throw new Error(`SQLite quick_check failed: ${check}`);
    }
    return instance;
  } catch (err: any) {
    console.warn(`Detected corrupt SQLite database (${err.message}). Recreating ${dbPath}...`);
    try {
      instance.close();
    } catch {}
    for (const file of [dbPath, `${dbPath}-wal`, `${dbPath}-shm`, `${dbPath}-journal`]) {
      if (fs.existsSync(file)) {
        try {
          fs.unlinkSync(file);
        } catch {}
      }
    }
    return new Database(dbPath);
  }
}

const db = openDatabase('logiflow.db');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS shipments (
    id TEXT PRIMARY KEY,
    tracking_number TEXT UNIQUE NOT NULL,
    sender_name TEXT NOT NULL,
    receiver_name TEXT NOT NULL,
    sender_phone TEXT,
    receiver_phone TEXT,
    origin TEXT NOT NULL,
    destination TEXT NOT NULL,
    province TEXT,
    parcel_size TEXT,
    weight REAL,
    price REAL,
    delivery_cost REAL DEFAULT 0,
    profit REAL DEFAULT 0,
    status TEXT DEFAULT 'pending',
    estimated_delivery TEXT,
    user_id TEXT,
    driver_id TEXT,
    branch_id TEXT,
    product_description TEXT,
    delivery_proof_image TEXT,
    delivery_proof_signature TEXT,
    dispatch_method TEXT,
    dispatch_company_driver TEXT,
    dispatch_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS branches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    manager_id TEXT,
    province TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY,
    plate_number TEXT NOT NULL,
    type TEXT NOT NULL, -- truck, van, bike
    status TEXT DEFAULT 'active', -- active, maintenance, out_of_service
    model TEXT,
    current_location TEXT,
    last_maintenance DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL, -- fuel, maintenance, salary, rent, other
    amount REAL NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    branch_id TEXT,
    vehicle_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    action TEXT NOT NULL,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tracking_updates (
    id TEXT PRIMARY KEY,
    shipment_id TEXT NOT NULL,
    status TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(shipment_id) REFERENCES shipments(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL, -- assignment, system, alert
    read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS locations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT,
    city TEXT,
    country TEXT
  );

  CREATE TABLE IF NOT EXISTS saved_addresses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    label TEXT NOT NULL,
    full_name TEXT NOT NULL,
    address_line TEXT NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL,
    is_default INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS pricing (
    id TEXT PRIMARY KEY,
    province TEXT NOT NULL,
    town TEXT NOT NULL,
    small_price REAL NOT NULL,
    medium_price REAL NOT NULL,
    large_price REAL NOT NULL,
    fragile_extra REAL DEFAULT 0,
    estimated_days TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migrations for existing databases
try {
  db.exec("ALTER TABLE shipments ADD COLUMN province TEXT;");
} catch (e) {}
try {
  db.exec("ALTER TABLE shipments ADD COLUMN parcel_size TEXT;");
} catch (e) {}
try {
  db.exec("ALTER TABLE shipments ADD COLUMN delivery_cost REAL DEFAULT 0;");
} catch (e) {}
try {
  db.exec("ALTER TABLE shipments ADD COLUMN profit REAL DEFAULT 0;");
} catch (e) {}
try {
  db.exec("ALTER TABLE shipments ADD COLUMN driver_id TEXT;");
} catch (e) {}
try {
  db.exec("ALTER TABLE shipments ADD COLUMN branch_id TEXT;");
} catch (e) {}
try {
  db.exec("ALTER TABLE shipments ADD COLUMN delivery_proof_image TEXT;");
} catch (e) {}
try {
  db.exec("ALTER TABLE shipments ADD COLUMN delivery_proof_signature TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE users ADD COLUMN assigned_vehicle_id TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE users ADD COLUMN branch_id TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active';");
} catch (e) {}

try {
  db.exec("ALTER TABLE vehicles ADD COLUMN model TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE branches ADD COLUMN province TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE shipments ADD COLUMN product_description TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE vehicles ADD COLUMN make TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE vehicles ADD COLUMN mileage INTEGER DEFAULT 0;");
} catch (e) {}

try {
  db.exec("ALTER TABLE vehicles ADD COLUMN next_maintenance_date TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE shipments ADD COLUMN dispatch_method TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE shipments ADD COLUMN dispatch_company_driver TEXT;");
} catch (e) {}

try {
  db.exec("ALTER TABLE shipments ADD COLUMN dispatch_date TEXT;");
} catch (e) {}

export default db;
