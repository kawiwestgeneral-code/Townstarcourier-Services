# Townstar - Local Deployment Instructions (XAMPP & MySQL)

This document provides instructions for setting up Townstar on your local machine using XAMPP and MySQL.

## Prerequisites
1. **Node.js** (v18+) installed.
2. **XAMPP** installed (Apache & MySQL).
3. **npm** package manager (comes with Node.js).

## Setup Steps

### 1. Database Configuration (XAMPP)
1. Open the **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Go to your local phpMyAdmin panel at: [http://localhost/phpmyadmin](http://localhost/phpmyadmin).
3. Create a new database named `logiflow`.
4. Select the `logiflow` database in the left sidebar, and click on the **Import** tab on the top menu.
5. Click **Choose File** and select the file `scripts/schema.sql` from your downloaded project folders.
6. Click **Go** (or **Import**) at the bottom of the page to apply the schema.

### 2. Environment Variables
1. In your project's root folder, rename `.env.example` to `.env` (or create a new `.env` file).
2. Configure your MySQL credentials to match XAMPP defaults:
   ```env
   DB_TYPE=mysql
   MYSQL_HOST=localhost
   MYSQL_USER=root
   MYSQL_PASSWORD=
   MYSQL_DATABASE=logiflow
   MYSQL_PORT=3306
   JWT_SECRET=your_custom_secret_key_here
   ```

### 3. Database Migration Script
Alternatively, instead of importing via phpMyAdmin, you can let Node.js initialize MySQL automatically for you!
Simply open your terminal and run:
```bash
npm run migrate:mysql
```
This script will connect to your local XAMPP MySQL, create the `logiflow` database, establish all tables, and seed the initial dataset.

### 4. Running the App
1. Install all dependencies:
   ```bash
   npm install
   ```
2. Boot up the local server and client development environment:
   ```bash
   npm run dev
   ```
3. Your application is now running locally at: [http://localhost:3000](http://localhost:3000)

---

## 🔑 Default Sign-in Credentials
The database comes pre-seeded with the following credentials, allowing you to log in instantly upon setup:

* **Role**: System Admin
* **Email**: `admin@platinumcourier.com`
* **Password**: `admin123`

---

## Troubleshooting
* **Database Connection Error**: Double check that MySQL is turned green in your XAMPP Control Panel and running on standard port `3306`.
* **Port Conflict**: If port `3000` is already bound to another application on your local machine, you can change the `PORT` inside server.ts or specify a custom port.
