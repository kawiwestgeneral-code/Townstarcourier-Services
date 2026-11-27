import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import 'dotenv/config';

async function migrate() {
  console.log('Starting MySQL Migration for Localhost XAMPP...');

  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    multipleStatements: true
  });

  try {
    const dbName = process.env.MYSQL_DATABASE || 'logiflow';
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
    await connection.query(`USE ${dbName}`);
    
    console.log(`Using database: ${dbName}`);

    const schemaPath = path.join(process.cwd(), 'scripts', 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    console.log('Applying schema...');
    await connection.query(schemaSql);
    
    console.log('Migration successful!');
  } catch (err: any) {
    console.error('Migration failed:', err.message);
  } finally {
    await connection.end();
  }
}

migrate();
