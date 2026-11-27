# Migration Guide: Localhost XAMPP MySQL

This guide explains how to migrate your Townstarcourier Services application to a local environment using **XAMPP**.

## Prerequisites
1. **XAMPP** installed (Apache & MySQL).
2. **Node.js** (v18+) installed.
3. Your downloaded Project ZIP.

## Step 1: MySQL Setup in XAMPP
1. Open the **XAMPP Control Panel**.
2. Start **Apache** and **MySQL**.
3. Click the **Admin** button next to MySQL to open **phpMyAdmin**.
4. Create a new database named `logiflow`.
5. Click on the `logiflow` database, go to the **Import** tab.
6. Select the file `scripts/schema.sql` from your project folder and click **Import/Go**.

## Step 2: Environment Configuration
1. In your project root, rename `.env.example` to `.env`.
2. Update the database settings:
   ```env
   DB_TYPE=mysql
   MYSQL_HOST=localhost
   MYSQL_USER=root
   MYSQL_PASSWORD= 
   MYSQL_DATABASE=logiflow
   MYSQL_PORT=3306
   ```

## Step 3: Server Implementation Note
The current deployment uses **SQLite** for zero-config startup in the cloud. To switch to MySQL locally:
1. Open `src/db.ts` and notice the MySQL comments.
2. The `server.ts` uses synchronous calls for SQLite. To use MySQL, you must update the database calls to be asynchronous using the `mysql-adapter` provided.

### Quick Fix for MySQL Connectivity:
If you want to keep the current server structure but use MySQL, you can use the `mysql2` sync-wrapper or (recommended) update the API routes in `server.ts` to use `await` with `db.query()`.

## Step 4: Run the App
1. Open a terminal in the project folder.
2. Run `npm install`.
3. Run `npm run dev`.
4. Your app is now running locally on `http://localhost:3000` connected to your XAMPP MySQL database.

## Troubleshooting
- **Port Conflict:** If port 3000 is taken, change the PORT in `.env`.
- **MySQL Connection Refused:** Ensure XAMPP MySQL is running and the credentials in `.env` match your XAMPP settings (default is root with no password).
