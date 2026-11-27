import mysql from 'mysql2/promise';

/**
 * For Local Development with XAMPP:
 * 1. Ensure your XAMPP MySQL server is running
 * 2. Create a database named 'logiflow'
 * 3. Run the schema initialization (see scripts/schema.sql)
 * 4. Update .env with your MySQL credentials
 */

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'logiflow',
  port: parseInt(process.env.MYSQL_PORT || '3306'),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export default pool;

export const getMysqlConnection = async () => {
  const connection = await pool.getConnection();
  console.log('Connected to MySQL via XAMPP Pool');
  return connection;
};
