import express from "express";
import "dotenv/config";
import { createServer as createViteServer } from "vite";
import path from "path";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import db from "./src/db";

const JWT_SECRET = process.env.JWT_SECRET || "logiflow_secret_key_123";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- MIDDLEWARE ---
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      console.warn('Authentication failed: Missing Authorization header');
      return res.status(401).json({ error: "Unauthorized" });
    }
    const token = authHeader.split(" ")[1];
    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) {
        console.warn('Authentication failed: Invalid token', err.message);
        return res.status(401).json({ error: "Invalid token" });
      }
      req.user = user;
      next();
    });
  };

  const authorizeRole = (roles: string[]) => {
    return (req: any, res: any, next: any) => {
      if (!req.user) {
        console.warn('Authorization failed: req.user is missing');
        return res.status(403).json({ error: "Forbidden: Not authenticated" });
      }
      if (!roles.includes(req.user.role)) {
        console.warn(`Authorization failed: User role '${req.user.role}' not in permitted roles [${roles.join(', ')}]`);
        return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
      }
      next();
    };
  };

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // --- API ROUTES ---

  // Auth: Register
  app.post("/api/register", async (req, res) => {
    const { name, email, password } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const id = uuidv4();
      const stmt = db.prepare("INSERT INTO users (id, name, email, password) VALUES (?, ?, ?, ?)");
      stmt.run(id, name, email, hashedPassword);
      res.json({ success: true, message: "User registered" });
    } catch (err: any) {
      res.status(400).json({ error: "Email already exists or invalid data" });
    }
  });

  // Auth: Login
  app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare(`
      SELECT u.*, v.id as vehicle_id, v.plate_number, v.type as vehicle_type, v.model as vehicle_model, v.status as vehicle_status
      FROM users u
      LEFT JOIN vehicles v ON u.assigned_vehicle_id = v.id
      WHERE u.email = ?
    `).get(email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: "Your account has been suspended. Please contact support." });
    }

    const token = jwt.sign({ id: user.id, role: user.role, branch_id: user.branch_id }, JWT_SECRET, { expiresIn: "24h" });

    const responseUser: any = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      assigned_vehicle_id: user.vehicle_id,
      branch_id: user.branch_id
    };

    if (user.vehicle_id) {
      responseUser.assigned_vehicle = {
        id: user.vehicle_id,
        plate_number: user.plate_number,
        type: user.vehicle_type,
        model: user.vehicle_model,
        status: user.vehicle_status
      };
    }

    res.json({ token, user: responseUser });
  });

  // Vehicles: List All
  app.get("/api/vehicles", authenticateToken, authorizeRole(['admin', 'driver']), (req, res) => {
    const vehicles = db.prepare(`
      SELECT v.*, u.name as current_driver, u.id as current_driver_id
      FROM vehicles v
      LEFT JOIN users u ON v.id = u.assigned_vehicle_id
    `).all();
    res.json(vehicles);
  });

  // Vehicles: Get Single (for QR scans)
  app.get("/api/vehicles/:id", authenticateToken, (req, res) => {
    try {
      const { id } = req.params;
      const vehicle = db.prepare(`
        SELECT v.*, u.name as current_driver, u.id as current_driver_id, b.name as branch_name
        FROM vehicles v
        LEFT JOIN users u ON v.id = u.assigned_vehicle_id
        LEFT JOIN branches b ON u.branch_id = b.id
        WHERE v.id = ?
      `).get(id);
      
      if (!vehicle) {
        return res.status(404).json({ error: "Vehicle not found" });
      }
      res.json(vehicle);
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Driver: Assign Vehicle
  app.post("/api/driver/vehicle", authenticateToken, authorizeRole(['driver']), (req: any, res: any) => {
    try {
      const { vehicleId } = req.body;
      db.prepare("UPDATE users SET assigned_vehicle_id = ? WHERE id = ?").run(vehicleId, req.user.id);
      
      const vehicle = db.prepare("SELECT * FROM vehicles WHERE id = ?").get(vehicleId);
      res.json({ success: true, vehicle });
    } catch (err) {
      res.status(500).json({ error: "Failed to assign vehicle" });
    }
  });

  // Tracking: Get Shipment
  app.get("/api/track/:tracking_number", (req, res) => {
    const { tracking_number } = req.params;
    const shipment: any = db.prepare("SELECT * FROM shipments WHERE tracking_number = ?").get(tracking_number);
    if (!shipment) return res.status(404).json({ error: "Shipment not found" });

    const updates = db.prepare("SELECT * FROM tracking_updates WHERE shipment_id = ? ORDER BY timestamp DESC").all(shipment.id);
    res.json({ ...shipment, updates });
  });

  // Pricing: Get Full List
  app.get("/api/pricing", (req, res) => {
    const pricing = db.prepare("SELECT * FROM pricing ORDER BY province, town").all();
    res.json(pricing);
  });

  // Pricing: Get Locations for Calculator
  app.get("/api/pricing/locations", (req, res) => {
    const locations = db.prepare("SELECT DISTINCT province, town FROM pricing ORDER BY province, town").all();
    res.json(locations);
  });

  // Pricing: Calculate
  app.post("/api/pricing/calculate", (req, res) => {
    const { town, size, isFragile } = req.body;
    const rate: any = db.prepare("SELECT * FROM pricing WHERE town = ?").get(town);
    
    if (!rate) return res.status(404).json({ error: "Location not supported" });

    let basePrice = 0;
    if (size === 'small') basePrice = rate.small_price;
    else if (size === 'medium') basePrice = rate.medium_price;
    else if (size === 'large') basePrice = rate.large_price;

    const total = basePrice + (isFragile ? rate.fragile_extra : 0);
    
    res.json({
      price: total,
      basePrice,
      fragileExtra: isFragile ? rate.fragile_extra : 0,
      eta: rate.estimated_days,
      province: rate.province,
      town: rate.town
    });
  });

  // Admin: Update Pricing
  app.put("/api/admin/pricing/:id", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { id } = req.params;
      const { small_price, medium_price, large_price, fragile_extra, estimated_days } = req.body;

      db.prepare(`
        UPDATE pricing 
        SET small_price = ?, medium_price = ?, large_price = ?, fragile_extra = ?, estimated_days = ?
        WHERE id = ?
      `).run(small_price, medium_price, large_price, fragile_extra, estimated_days, id);

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Create Pricing
  app.post("/api/admin/pricing", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { province, town, small_price, medium_price, large_price, fragile_extra, estimated_days } = req.body;
      const id = uuidv4();

      db.prepare(`
        INSERT INTO pricing (id, province, town, small_price, medium_price, large_price, fragile_extra, estimated_days)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, province, town, small_price, medium_price, large_price, fragile_extra, estimated_days);

      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // User: Get Personal Shipments
  app.get("/api/my-shipments", authenticateToken, authorizeRole(['user', 'admin']), (req: any, res) => {
    try {
      const shipments = db.prepare("SELECT * FROM shipments WHERE user_id = ?").all(req.user.id);
      res.json(shipments);
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // User: Get Saved Addresses
  app.get("/api/addresses", authenticateToken, authorizeRole(['user', 'admin']), (req: any, res) => {
    try {
      const addresses = db.prepare("SELECT * FROM saved_addresses WHERE user_id = ? ORDER BY created_at DESC").all(req.user.id);
      res.json(addresses);
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // User: Add Address
  app.post("/api/addresses", authenticateToken, authorizeRole(['user', 'admin']), (req: any, res) => {
    try {
      const { label, full_name, address_line, city, country } = req.body;
      const id = uuidv4();
      
      const stmt = db.prepare(`
        INSERT INTO saved_addresses (id, user_id, label, full_name, address_line, city, country)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(id, req.user.id, label, full_name, address_line, city, country);
      
      res.json({ success: true, id });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // User: Update Address
  app.put("/api/addresses/:id", authenticateToken, authorizeRole(['user', 'admin']), (req: any, res: any) => {
    try {
      const { id } = req.params;
      const { label, full_name, address_line, city, country } = req.body;
      
      const stmt = db.prepare(`
        UPDATE saved_addresses 
        SET label = ?, full_name = ?, address_line = ?, city = ?, country = ?
        WHERE id = ? AND user_id = ?
      `);
      const result = stmt.run(label, full_name, address_line, city, country, id, req.user.id);
      
      if (result.changes === 0) return res.status(404).json({ error: "Address not found or unauthorized" });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // User: Delete Address
  app.delete("/api/addresses/:id", authenticateToken, authorizeRole(['user', 'admin']), (req: any, res: any) => {
    try {
      const { id } = req.params;
      
      const stmt = db.prepare("DELETE FROM saved_addresses WHERE id = ? AND user_id = ?");
      const result = stmt.run(id, req.user.id);
      
      if (result.changes === 0) return res.status(404).json({ error: "Address not found or unauthorized" });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin & Manager: Create Shipment
  app.post("/api/admin/shipments", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req: any, res) => {
    try {
      const { 
        sender_name, receiver_name, sender_phone, receiver_phone, 
        origin, destination, province, parcel_size, weight, 
        user_id, price, delivery_cost, estimated_delivery, branch_id,
        product_description, dispatch_method, dispatch_company_driver, dispatch_date
      } = req.body;
      const id = uuidv4();
      const tracking_number = "LF" + Math.random().toString(36).substring(2, 10).toUpperCase();

      const profit = (price || 0) - (delivery_cost || 0);

      let finalBranchId = branch_id;
      if (req.user.role === 'manager' || req.user.role === 'branch_manager') {
        const user: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(req.user.id);
        finalBranchId = user.branch_id;
      }

      const stmt = db.prepare(`
        INSERT INTO shipments (id, tracking_number, sender_name, receiver_name, sender_phone, receiver_phone, origin, destination, province, parcel_size, weight, price, delivery_cost, profit, user_id, estimated_delivery, branch_id, product_description, dispatch_method, dispatch_company_driver, dispatch_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(id, tracking_number, sender_name, receiver_name, sender_phone || null, receiver_phone || null, origin, destination, province || null, parcel_size || null, weight, price || 0, delivery_cost || 0, profit, user_id || null, estimated_delivery || null, finalBranchId || null, product_description || null, dispatch_method || null, dispatch_company_driver || null, dispatch_date || null);

      // Add initial update
      db.prepare("INSERT INTO tracking_updates (id, shipment_id, status, location, description) VALUES (?, ?, ?, ?, ?)")
        .run(uuidv4(), id, "pending", origin, "Shipment details received, awaiting pickup.");

      res.json({ success: true, tracking_number });
    } catch (err: any) {
      console.error('Shipment Creation Error:', err);
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin & Manager: Update Shipment Status
  app.post("/api/admin/shipments/:id/updates", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req: any, res) => {
    try {
      const { id } = req.params;
      const { status, location, description } = req.body;

      if (req.user.role === 'manager' || req.user.role === 'branch_manager') {
        const mgr: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(req.user.id);
        const shipment: any = db.prepare("SELECT branch_id FROM shipments WHERE id = ?").get(id);
        
        if (!mgr.branch_id || mgr.branch_id !== shipment.branch_id) {
          return res.status(403).json({ error: "Forbidden: Not authorized for this branch" });
        }
      }

      // Start transaction
      const updateShipment = db.prepare("UPDATE shipments SET status = ? WHERE id = ?");
      const addUpdate = db.prepare("INSERT INTO tracking_updates (id, shipment_id, status, location, description) VALUES (?, ?, ?, ?, ?)");

      const transaction = db.transaction(() => {
        updateShipment.run(status, id);
        addUpdate.run(uuidv4(), id, status, location, description);
      });

      transaction();

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Notifications API
  app.get("/api/notifications", authenticateToken, (req: any, res) => {
    try {
      const notifications = db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50").all(req.user.id);
      res.json(notifications);
    } catch (err) { res.status(500).json({ error: "Server error" }); }
  });

  app.patch("/api/notifications/:id/read", authenticateToken, (req: any, res) => {
    try {
      db.prepare("UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
      res.json({ success: true });
    } catch (err) { res.status(500).json({ error: "Server error" }); }
  });

  // Admin & Manager & Driver: Get Shipments
  app.get("/api/admin/shipments", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager', 'driver']), (req: any, res) => {
    try {
      let shipments;
      if (req.user.role === 'admin') {
        shipments = db.prepare(`
          SELECT s.*, u.name as driver_name 
          FROM shipments s
          LEFT JOIN users u ON s.driver_id = u.id
          ORDER BY s.created_at DESC
        `).all();
      } else if (req.user.role === 'manager' || req.user.role === 'branch_manager') {
        // Manager sees shipments in their branch
        const user: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(req.user.id);
        if (!user || !user.branch_id) {
          shipments = [];
        } else {
          shipments = db.prepare(`
            SELECT s.*, u.name as driver_name 
            FROM shipments s
            LEFT JOIN users u ON s.driver_id = u.id
            WHERE s.branch_id = ? 
            ORDER BY s.created_at DESC
          `).all(user.branch_id);
        }
      } else {
        shipments = db.prepare(`
          SELECT s.*, u.name as driver_name 
          FROM shipments s
          LEFT JOIN users u ON s.driver_id = u.id
          WHERE s.driver_id = ? 
          ORDER BY s.created_at DESC
        `).all(req.user.id);
      }
      res.json(shipments);
    } catch (err: any) {
      console.error('Shipments Fetch Error:', err);
      res.status(500).json({ error: "Server error", message: err.message });
    }
  });

  // Manager: Get Drivers in Branch
  app.get("/api/manager/drivers", authenticateToken, authorizeRole(['manager', 'branch_manager']), (req: any, res) => {
    try {
      const user: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(req.user.id);
      if (!user || !user.branch_id) return res.json([]);

      const drivers = db.prepare("SELECT id, name, email, role, status FROM users WHERE role = 'driver' AND branch_id = ?").all(user.branch_id);
      res.json(drivers);
    } catch (err) { res.status(500).json({ error: "Server error" }); }
  });

  // Admin & Manager: Assign Driver to Shipment
  app.patch("/api/admin/shipments/:id/assign", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req: any, res) => {
    try {
      const { id } = req.params;
      const { driver_id } = req.body;

      if (req.user.role === 'manager' || req.user.role === 'branch_manager') {
        // Verify shipment and driver are in manager's branch
        const mgr: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(req.user.id);
        const shipment: any = db.prepare("SELECT branch_id FROM shipments WHERE id = ?").get(id);
        const driver: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(driver_id);

        if (!mgr.branch_id || mgr.branch_id !== shipment.branch_id || mgr.branch_id !== driver.branch_id) {
          return res.status(403).json({ error: "Forbidden: Cross-branch assignment not allowed" });
        }
      }

      db.prepare("UPDATE shipments SET driver_id = ? WHERE id = ?").run(driver_id, id);

      // Create notification for driver
      if (driver_id) {
        const shipment: any = db.prepare("SELECT tracking_number FROM shipments WHERE id = ?").get(id);
        db.prepare("INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)")
          .run(uuidv4(), driver_id, "New Assignment", `You have been assigned shipment ${shipment.tracking_number}.`, "assignment");
      }

      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Analytics Summary
  app.get("/api/admin/analytics/summary", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { range } = req.query;
      let dateFilter = "";
      if (range === '30d') dateFilter = "WHERE created_at >= date('now', '-30 days')";
      else if (range === '90d') dateFilter = "WHERE created_at >= date('now', '-90 days')";

      const stats: any = db.prepare(`
        SELECT 
          SUM(price) as total_revenue,
          SUM(profit) as total_profit,
          COUNT(*) as total_shipments,
          SUM(CASE WHEN status IN ('pending', 'picked_up', 'warehouse') THEN 1 ELSE 0 END) as pending_deliveries,
          SUM(CASE WHEN status IN ('in_transit', 'out_for_delivery', 'delivering') THEN 1 ELSE 0 END) as in_transit_deliveries,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_parcels,
          SUM(CASE WHEN status = 'exception' OR status = 'failed' THEN 1 ELSE 0 END) as failed_deliveries
        FROM shipments
        ${dateFilter}
      `).get();

      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Location Stats
  app.get("/api/admin/analytics/locations", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { range } = req.query;
      let dateFilter = "";
      if (range === '30d') dateFilter = "WHERE created_at >= date('now', '-30 days')";
      else if (range === '90d') dateFilter = "WHERE created_at >= date('now', '-90 days')";

      const stats = db.prepare(`
        SELECT 
          COALESCE(province, 'Unknown') as province,
          destination as town,
          COUNT(*) as shipments,
          SUM(price) as revenue,
          SUM(profit) as profit
        FROM shipments
        ${dateFilter}
        GROUP BY province, destination
        ORDER BY revenue DESC
      `).all();

      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Revenue Trends (Daily/Monthly)
  app.get("/api/admin/analytics/trends", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { range } = req.query;
      let dateFilter = "";
      let dailyLimit = 30;
      
      if (range === '30d') {
        dateFilter = "WHERE created_at >= date('now', '-30 days')";
        dailyLimit = 30;
      } else if (range === '90d') {
        dateFilter = "WHERE created_at >= date('now', '-90 days')";
        dailyLimit = 90;
      } else {
        dailyLimit = 1000; // Effectively all for a small-mid app
      }

      const daily = db.prepare(`
        SELECT 
          strftime('%Y-%m-%d', created_at) as date,
          SUM(price) as revenue,
          SUM(profit) as profit
        FROM shipments
        ${dateFilter}
        GROUP BY date
        ORDER BY date ASC
        LIMIT ${dailyLimit}
      `).all();

      const monthly = db.prepare(`
        SELECT 
          strftime('%Y-%m', created_at) as month,
          SUM(price) as revenue,
          SUM(profit) as profit
        FROM shipments
        GROUP BY month
        ORDER BY month ASC
      `).all();

      res.json({ daily, monthly });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Delete Shipment
  app.delete("/api/admin/shipments/:id", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { id } = req.params;

      const deleteUpdates = db.prepare("DELETE FROM tracking_updates WHERE shipment_id = ?");
      const deleteShipment = db.prepare("DELETE FROM shipments WHERE id = ?");

      const transaction = db.transaction(() => {
        deleteUpdates.run(id);
        deleteShipment.run(id);
      });

      transaction();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // --- ENTERPRISE ENDPOINTS ---

  // Admin: Manage Users (All)
  app.get("/api/admin/users", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const users = db.prepare("SELECT id, name, email, role, branch_id, assigned_vehicle_id, status, created_at FROM users").all();
      res.json(users);
    } catch (err: any) {
      console.error('Users Fetch Error:', err);
      res.status(500).json({ error: "Server error", message: err.message });
    }
  });

  // Admin: Update User Status
  app.patch("/api/admin/users/:id/status", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req: any, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      const target: any = db.prepare("SELECT role, branch_id FROM users WHERE id = ?").get(id);
      if (!target) return res.status(404).json({ error: "User not found" });

      if (req.user.role === 'manager' || req.user.role === 'branch_manager') {
        const mgr: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(req.user.id);
        if (target.role !== 'driver' || target.branch_id !== mgr.branch_id) {
          return res.status(403).json({ error: "Unauthorized: Can only manage branch drivers" });
        }
      }

      db.prepare("UPDATE users SET status = ? WHERE id = ?").run(status, id);
      res.json({ success: true });
    } catch (err) { res.status(500).json({ error: "Server error" }); }
  });

  // Admin: Update User Role
  app.patch("/api/admin/users/:id/role", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { id } = req.params;
      const { role, branch_id } = req.body;
      if (branch_id !== undefined) {
        db.prepare("UPDATE users SET role = ?, branch_id = ? WHERE id = ?").run(role, branch_id, id);
      } else {
        db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, id);
      }
      res.json({ success: true });
    } catch (err) { res.status(500).json({ error: "Server error" }); }
  });

  // Admin: Manage Staff (Drivers/Managers)
  app.get("/api/admin/staff", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const staff = db.prepare("SELECT id, name, email, role, created_at FROM users WHERE role IN ('admin', 'manager', 'branch_manager', 'driver')").all();
      res.json(staff);
    } catch (err) { res.status(500).json({ error: "Server error" }); }
  });

  app.post("/api/admin/staff", authenticateToken, authorizeRole(['admin']), async (req, res) => {
    const { name, email, password, role, branch_id, assigned_vehicle_id } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const id = uuidv4();
      db.prepare("INSERT INTO users (id, name, email, password, role, branch_id, vehicle_id) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(id, name, email, hashedPassword, role || 'driver', branch_id || null, assigned_vehicle_id || null);
      res.json({ success: true });
    } catch (err) { 
      console.error('Staff Creation Error:', err);
      res.status(400).json({ error: "Failed to create staff" }); 
    }
  });

  // Admin: Branches
  app.get("/api/admin/branches", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req, res) => {
    const branches = db.prepare("SELECT * FROM branches").all();
    res.json(branches);
  });

  app.post("/api/admin/branches", authenticateToken, authorizeRole(['admin', 'manager']), (req, res) => {
    const { name, location, manager_id, province } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO branches (id, name, location, manager_id, province) VALUES (?, ?, ?, ?, ?)")
      .run(id, name, location, manager_id || null, province || null);
    res.json({ success: true, id });
  });

  app.put("/api/admin/branches/:id", authenticateToken, authorizeRole(['admin']), (req, res) => {
    const { id } = req.params;
    const { name, location, manager_id, province } = req.body;
    db.prepare("UPDATE branches SET name = ?, location = ?, manager_id = ?, province = ? WHERE id = ?")
      .run(name, location, manager_id || null, province || null, id);
    res.json({ success: true });
  });

  app.delete("/api/admin/branches/:id", authenticateToken, authorizeRole(['admin']), (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM branches WHERE id = ?").run(id);
    // Also clear branch_id for users assigned to this branch
    db.prepare("UPDATE users SET branch_id = NULL WHERE branch_id = ?").run(id);
    res.json({ success: true });
  });

  // Manager: Branch Stats
  app.get("/api/manager/branch-stats", authenticateToken, authorizeRole(['manager', 'branch_manager']), (req: any, res) => {
    try {
      const user: any = db.prepare("SELECT branch_id FROM users WHERE id = ?").get(req.user.id);
      if (!user || !user.branch_id) {
        return res.json({
          total_revenue: 0,
          total_profit: 0,
          total_shipments: 0,
          pending_deliveries: 0,
          delivered_parcels: 0,
          trends: []
        });
      }

      const stats: any = db.prepare(`
        SELECT 
          SUM(price) as total_revenue,
          SUM(profit) as total_profit,
          COUNT(*) as total_shipments,
          SUM(CASE WHEN status NOT IN ('delivered', 'exception') THEN 1 ELSE 0 END) as pending_deliveries,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_parcels
        FROM shipments
        WHERE branch_id = ?
      `).get(user.branch_id);

      const trends = db.prepare(`
        SELECT 
          strftime('%Y-%m-%d', created_at) as date,
          SUM(price) as revenue,
          SUM(profit) as profit,
          COUNT(*) as shipments
        FROM shipments
        WHERE branch_id = ?
        GROUP BY date
        ORDER BY date ASC
        LIMIT 30
      `).all(user.branch_id);

      const monthly_trends = db.prepare(`
        SELECT 
          strftime('%Y-%m', created_at) as month,
          SUM(price) as revenue,
          SUM(profit) as profit,
          COUNT(*) as shipments
        FROM shipments
        WHERE branch_id = ?
        GROUP BY month
        ORDER BY month ASC
      `).all(user.branch_id);

      res.json({ ...stats, trends, monthly_trends });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Specific Branch Stats
  app.get("/api/admin/branch-stats/:branchId", authenticateToken, authorizeRole(['admin']), (req: any, res) => {
    try {
      const { branchId } = req.params;
      
      const stats: any = db.prepare(`
        SELECT 
          SUM(price) as total_revenue,
          SUM(profit) as total_profit,
          COUNT(*) as total_shipments,
          SUM(CASE WHEN status NOT IN ('delivered', 'exception') THEN 1 ELSE 0 END) as pending_deliveries,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_parcels
        FROM shipments
        WHERE branch_id = ?
      `).get(branchId);

      const trends = db.prepare(`
        SELECT 
          strftime('%Y-%m-%d', created_at) as date,
          SUM(price) as revenue,
          SUM(profit) as profit,
          COUNT(*) as shipments
        FROM shipments
        WHERE branch_id = ?
        GROUP BY date
        ORDER BY date ASC
        LIMIT 30
      `).all(branchId);

      const monthly_trends = db.prepare(`
        SELECT 
          strftime('%Y-%m', created_at) as month,
          SUM(price) as revenue,
          SUM(profit) as profit,
          COUNT(*) as shipments
        FROM shipments
        WHERE branch_id = ?
        GROUP BY month
        ORDER BY month ASC
      `).all(branchId);

      res.json({ ...stats, trends, monthly_trends });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin/Manager: Potential Managers list
  app.get("/api/admin/potential-managers", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req, res) => {
    try {
      const managers = db.prepare("SELECT id, name, email FROM users WHERE role IN ('manager', 'branch_manager', 'admin')").all();
      res.json(managers);
    } catch (err) { res.status(500).json({ error: "Server error" }); }
  });

  // Admin: Expenses
  app.get("/api/admin/expenses", authenticateToken, authorizeRole(['admin']), (req, res) => {
    const expenses = db.prepare("SELECT * FROM expenses ORDER BY date DESC").all();
    res.json(expenses);
  });

  app.post("/api/admin/expenses", authenticateToken, authorizeRole(['admin']), (req, res) => {
    const { type, amount, description, date, branch_id, vehicle_id } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO expenses (id, type, amount, description, date, branch_id, vehicle_id) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(id, type, amount, description, date, branch_id || null, vehicle_id || null);
    res.json({ success: true, id });
  });

  // Admin: Vehicles
  app.get("/api/admin/vehicles", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req, res) => {
    try {
      const vehicles = db.prepare(`
        SELECT v.*, u.name as driver_name, b.name as branch_name
        FROM vehicles v
        LEFT JOIN users u ON v.id = u.assigned_vehicle_id
        LEFT JOIN branches b ON u.branch_id = b.id
      `).all();
      res.json(vehicles);
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.post("/api/admin/vehicles", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { plate_number, type, make, model, mileage, status, last_maintenance, next_maintenance_date } = req.body;
      const id = uuidv4();
      
      db.prepare(`
        INSERT INTO vehicles (id, plate_number, type, make, model, mileage, status, last_maintenance, next_maintenance_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, plate_number, type, make || null, model || null, mileage || 0, status || 'active', last_maintenance || null, next_maintenance_date || null);
      
      res.json({ success: true, id });
    } catch (err: any) {
      console.error('Vehicle Creation Error:', err);
      res.status(400).json({ error: "Plate number must be unique" });
    }
  });

  app.put("/api/admin/vehicles/:id", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req, res) => {
    try {
      const { id } = req.params;
      const { plate_number, type, make, model, mileage, status, last_maintenance, next_maintenance_date } = req.body;
      
      db.prepare(`
        UPDATE vehicles 
        SET plate_number = ?, type = ?, make = ?, model = ?, mileage = ?, status = ?, last_maintenance = ?, next_maintenance_date = ?
        WHERE id = ?
      `).run(plate_number, type, make || null, model || null, mileage || 0, status || 'active', last_maintenance || null, next_maintenance_date || null, id);
      
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  app.delete("/api/admin/vehicles/:id", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      const { id } = req.params;
      
      // Clear assignments first
      db.prepare("UPDATE users SET assigned_vehicle_id = NULL WHERE assigned_vehicle_id = ?").run(id);
      db.prepare("DELETE FROM vehicles WHERE id = ?").run(id);
      
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Get Unassigned Drivers
  app.get("/api/admin/drivers/unassigned", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req, res) => {
    try {
      const drivers = db.prepare("SELECT id, name FROM users WHERE role = 'driver' AND assigned_vehicle_id IS NULL").all();
      res.json(drivers);
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Assign Driver to Vehicle
  app.post("/api/admin/vehicles/:id/assign", authenticateToken, authorizeRole(['admin', 'manager', 'branch_manager']), (req, res) => {
    try {
      const { id } = req.params;
      const { driver_id } = req.body;
      
      const transaction = db.transaction(() => {
        // Clear previous driver for this vehicle
        db.prepare("UPDATE users SET assigned_vehicle_id = NULL WHERE assigned_vehicle_id = ?").run(id);
        
        // Assign new driver
        if (driver_id) {
          db.prepare("UPDATE users SET assigned_vehicle_id = ? WHERE id = ?").run(id, driver_id);
        }
      });
      
      transaction();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Server error" });
    }
  });

  // Admin: Activity Logs
  app.get("/api/admin/logs", authenticateToken, authorizeRole(['admin']), (req, res) => {
    const logs = db.prepare(`
      SELECT l.*, u.name as user_name 
      FROM activity_logs l 
      JOIN users u ON l.user_id = u.id 
      ORDER BY l.created_at DESC LIMIT 100
    `).all();
    res.json(logs);
  });

  // Admin: SQL Export for Migration (MySQL/XAMPP compatibility)
  app.get("/api/admin/export/sql", authenticateToken, authorizeRole(['admin']), (req, res) => {
    try {
      let sql = "-- Townstarcourier Services - Migration Dump\n";
      sql += "-- Prepared for LOCALHOST XAMPP MYSQL\n";
      sql += "-- Generated: " + new Date().toISOString() + "\n\n";
      
      sql += "SET SQL_MODE = \"NO_AUTO_VALUE_ON_ZERO\";\n";
      sql += "START TRANSACTION;\n";
      sql += "SET time_zone = \"+00:00\";\n\n";

      sql += "CREATE DATABASE IF NOT EXISTS courier_db;\nUSE courier_db;\n\n";

      const tableDefinitions: Record<string, string> = {
        users: "CREATE TABLE IF NOT EXISTS users (id VARCHAR(255) PRIMARY KEY, name VARCHAR(255), email VARCHAR(255) UNIQUE, password VARCHAR(255), role VARCHAR(50), branch_id VARCHAR(255), status VARCHAR(50) DEFAULT 'active', created_at DATETIME DEFAULT CURRENT_TIMESTAMP)",
        branches: "CREATE TABLE IF NOT EXISTS branches (id VARCHAR(255) PRIMARY KEY, name VARCHAR(255), location VARCHAR(255), manager_id VARCHAR(255), created_at DATETIME DEFAULT CURRENT_TIMESTAMP)",
        shipments: "CREATE TABLE IF NOT EXISTS shipments (id VARCHAR(255) PRIMARY KEY, tracking_number VARCHAR(255) UNIQUE, sender_name VARCHAR(255), sender_phone VARCHAR(255), receiver_name VARCHAR(255), receiver_phone VARCHAR(255), origin TEXT, destination TEXT, province VARCHAR(100), town VARCHAR(100), product_description TEXT, weight DECIMAL(10,2), price DECIMAL(10,2), cost DECIMAL(10,2), profit DECIMAL(10,2), status VARCHAR(50), driver_id VARCHAR(255), branch_id VARCHAR(255), delivery_proof_image LONGTEXT, delivery_proof_signature LONGTEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)",
        tracking_updates: "CREATE TABLE IF NOT EXISTS tracking_updates (id VARCHAR(255) PRIMARY KEY, shipment_id VARCHAR(255), status VARCHAR(50), location TEXT, description TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)",
        vehicles: "CREATE TABLE IF NOT EXISTS vehicles (id VARCHAR(255) PRIMARY KEY, plate_number VARCHAR(50) UNIQUE, type VARCHAR(50), status VARCHAR(50), driver_id VARCHAR(255), branch_id VARCHAR(255))",
        pricing: "CREATE TABLE IF NOT EXISTS pricing (id VARCHAR(255) PRIMARY KEY, origin_province VARCHAR(100), dest_province VARCHAR(100), base_fee DECIMAL(10,2), per_kg_fee DECIMAL(10,2))",
        expenses: "CREATE TABLE IF NOT EXISTS expenses (id VARCHAR(255) PRIMARY KEY, category VARCHAR(255), amount DECIMAL(10,2), description TEXT, date DATE, branch_id VARCHAR(255))"
      };

      const tableOrder = ['users', 'branches', 'shipments', 'vehicles', 'pricing', 'tracking_updates', 'expenses'];

      for (const table of tableOrder) {
        sql += `-- --------------------------------------------------------\n`;
        sql += `-- Structure for table: ${table}\n`;
        sql += `${tableDefinitions[table]};\n\n`;

        const rows = db.prepare(`SELECT * FROM ${table}`).all();
        if (rows.length > 0) {
          sql += `-- Data for table: ${table}\n`;
          const cols = Object.keys(rows[0] as object);
          
          // Chunk inserts to avoid large queries
          const chunkSize = 100;
          for (let i = 0; i < rows.length; i += chunkSize) {
            const chunk = rows.slice(i, i + chunkSize);
            sql += `INSERT INTO ${table} (${cols.join(', ')}) VALUES\n`;
            
            const valuesStrings = chunk.map(row => {
              const vals = cols.map(col => {
                const val = (row as any)[col];
                if (val === null) return "NULL";
                if (typeof val === 'string') return `'${val.replace(/'/g, "''")}'`;
                return val;
              });
              return `(${vals.join(', ')})`;
            });
            
            sql += valuesStrings.join(',\n') + ';\n';
          }
        }
        sql += "\n";
      }

      sql += "COMMIT;\n";

      res.setHeader('Content-Type', 'text/sql');
      res.setHeader('Content-Disposition', 'attachment; filename=platinum_courier_export.sql');
      res.send(sql);
    } catch (err) {
      console.error('SQL Export Error:', err);
      res.status(500).json({ error: "Export failed" });
    }
  });

  // Driver: Update Shipment with Proof
  app.patch("/api/driver/shipments/:id", authenticateToken, authorizeRole(['driver']), (req, res) => {
    const { status, location, description, proof_images, signature } = req.body;
    const { id } = req.params;
    
    const transaction = db.transaction(() => {
      // images are stored as a JSON string
      const imagesJson = proof_images ? JSON.stringify(proof_images) : null;

      db.prepare(`
        UPDATE shipments 
        SET status = ?, delivery_proof_image = ?, delivery_proof_signature = ? 
        WHERE id = ?
      `).run(status, imagesJson, signature || null, id);

      db.prepare("INSERT INTO tracking_updates (id, shipment_id, status, location, description) VALUES (?, ?, ?, ?, ?)")
        .run(uuidv4(), id, status, location, description);
    });

    transaction();
    res.json({ success: true });
  });

  // Driver: Bulk Update Shipments to Delivered
  app.patch("/api/driver/shipments/bulk/delivered", authenticateToken, authorizeRole(['driver']), (req: any, res: any) => {
    try {
      const { ids, location, proofType, proofData } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: "No shipment IDs provided" });
      }

      const status = 'delivered';
      const description = 'Bulk updated to delivered by driver.';

      const transaction = db.transaction(() => {
        const updateShipment = db.prepare(`
          UPDATE shipments 
          SET status = ?, 
              delivery_proof_image = ?, 
              delivery_proof_signature = ? 
          WHERE id = ? AND driver_id = ?
        `);
        const addUpdate = db.prepare("INSERT INTO tracking_updates (id, shipment_id, status, location, description) VALUES (?, ?, ?, ?, ?)");

        const proofImage = proofType === 'image' ? proofData : null;
        const proofSignature = proofType === 'signature' ? proofData : null;

        for (const id of ids) {
          const result = updateShipment.run(status, proofImage, proofSignature, id, req.user.id);
          if (result.changes > 0) {
            addUpdate.run(uuidv4(), id, status, location || 'Point of Delivery', description);
          }
        }
      });

      transaction();
      res.json({ success: true, message: `Successfully updated ${ids.length} shipments` });
    } catch (err: any) {
      console.error('Bulk Update Error:', err);
      res.status(500).json({ error: "Server error", message: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Global Error Handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error('Unhandled Server Error:', err);
    res.status(500).json({ 
      error: "Critical Server Error", 
      message: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined 
    });
  });

  const server = app.listen(PORT, "0.0.0.0", async () => {
    // Check if shipments are empty to seed the complete Premium Demo Experience
    const shipmentsExist: any = db.prepare("SELECT COUNT(*) as count FROM shipments").get();
    if (shipmentsExist.count === 0) {
      console.log("Preparing premium demo dataset...");
      
      const pwdHash = await bcrypt.hash("admin123", 10);

      // Clean tables to prevent foreign key or uniqueness constraint errors while loading demo
      try {
        db.prepare("DELETE FROM tracking_updates").run();
        db.prepare("DELETE FROM notifications").run();
        db.prepare("DELETE FROM expenses").run();
        db.prepare("DELETE FROM shipments").run();
        db.prepare("DELETE FROM users").run();
        db.prepare("DELETE FROM vehicles").run();
        db.prepare("DELETE FROM branches").run();
        db.prepare("DELETE FROM pricing").run();
      } catch (e) {
        console.log("Note during table reset:", e);
      }

      // 1. Seed Branches
      const branches = [
        ['branch-1', 'Lusaka General Hub', 'Plot 4, Great East Road, Lusaka', 'Lusaka'],
        ['branch-2', 'Copperbelt Kitwe Hub', 'Plot 12, President Avenue, Kitwe', 'Copperbelt'],
        ['branch-3', 'Southern Livingstone Hub', 'Plot 45, Mosi-O-Tunya Road, Livingstone', 'Southern'],
        ['branch-4', 'Central Kabwe Hub', 'Plot 9, Independence Way, Kabwe', 'Central'],
        ['branch-5', 'Eastern Chipata Hub', 'Plot 88, Great East Road, Chipata', 'Eastern']
      ];
      const insertBranch = db.prepare("INSERT INTO branches (id, name, location, province) VALUES (?, ?, ?, ?)");
      branches.forEach(b => insertBranch.run(...b));

      // 2. Seed Vehicles
      const vehicles = [
        ['vehicle-1', 'LOGI-774', 'truck', 'active', 'Volvo FH16 BigRig', 'Volvo', 12400, '2026-09-15', '2026-03-10'],
        ['vehicle-2', 'LOGI-202', 'van', 'active', 'Sprinter 314 CDI', 'Mercedes-Benz', 8500, '2026-08-10', '2026-02-15'],
        ['vehicle-3', 'LOGI-101', 'bike', 'active', 'Super Cub 110', 'Honda', 3200, '2026-07-05', '2026-01-20'],
        ['vehicle-4', 'LOGI-999', 'truck', 'maintenance', 'R500 Flatbed', 'Scania', 18900, '2026-06-01', '2025-12-05']
      ];
      const insertVehicle = db.prepare(`
        INSERT INTO vehicles (id, plate_number, type, status, model, make, mileage, next_maintenance_date, last_maintenance) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      vehicles.forEach(v => insertVehicle.run(...v));

      // 3. Seed Users
      const users = [
        ['user-admin-1', 'Townstar Admin', 'admin@townstarcourier.com', pwdHash, 'admin', 'active', null, 'branch-1'],
        ['user-manager-1', 'Bwalya Banda', 'manager@townstarcourier.com', pwdHash, 'manager', 'active', null, 'branch-1'],
        ['user-bmanager-1', 'Mwansa Phiri', 'branch@townstarcourier.com', pwdHash, 'branch_manager', 'active', null, 'branch-2'],
        ['user-driver-1', 'Chileshe Mulenga', 'driver1@townstarcourier.com', pwdHash, 'driver', 'active', 'vehicle-1', 'branch-1'],
        ['user-driver-2', 'Sampa Zulu', 'driver2@townstarcourier.com', pwdHash, 'driver', 'active', 'vehicle-2', 'branch-1'],
        ['user-driver-3', 'Kabaso Chilufya', 'driver3@townstarcourier.com', pwdHash, 'driver', 'active', 'vehicle-3', 'branch-2'],
        ['user-customer-1', 'John Tembo', 'customer1@townstarcourier.com', pwdHash, 'user', 'active', null, null],
        ['user-customer-2', 'Grace Nalungwe', 'customer2@townstarcourier.com', pwdHash, 'user', 'active', null, null]
      ];
      const insertUser = db.prepare(`
        INSERT INTO users (id, name, email, password, role, status, assigned_vehicle_id, branch_id) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      users.forEach(u => insertUser.run(...u));

      // Update branch with managers
      db.prepare("UPDATE branches SET manager_id = 'user-manager-1' WHERE id = 'branch-1'").run();
      db.prepare("UPDATE branches SET manager_id = 'user-bmanager-1' WHERE id = 'branch-2'").run();

      // 4. Seed Pricing Grid
      const pricing = [
        ['pr-1', 'Lusaka', 'Lusaka Hub', 50.00, 100.00, 150.00, 25.00, 'Same Day'],
        ['pr-2', 'Copperbelt', 'Kitwe', 120.00, 200.00, 350.00, 50.00, '1-2 Days'],
        ['pr-3', 'Copperbelt', 'Ndola', 120.00, 200.00, 350.00, 50.00, '1-2 Days'],
        ['pr-4', 'Southern', 'Livingstone', 150.00, 250.00, 450.00, 75.00, '2-3 Days'],
        ['pr-5', 'Central', 'Kabwe', 80.00, 140.00, 220.00, 35.00, 'Next Day'],
        ['pr-6', 'Muchinga', 'Chinsali', 180.00, 300.00, 500.00, 80.00, '3-4 Days'],
        ['pr-7', 'Eastern', 'Chipata', 140.00, 220.00, 400.00, 60.00, '2-3 Days']
      ];
      const insertPricing = db.prepare(`
        INSERT INTO pricing (id, province, town, small_price, medium_price, large_price, fragile_extra, estimated_days) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      pricing.forEach(p => insertPricing.run(...p));

      // 5. Seed Shipments
      const shipments = [
        ['sh-1', 'LF-77F8A2D9', 'John Tembo', 'Mary Mwansa', '0977112233', '0966445566', 'Lusaka Hub', 'Kitwe', 'Copperbelt', 'medium', 4.50, 200.00, 50.00, 150.00, 'delivered', '2026-05-15 14:30:00', 'user-customer-1', 'user-driver-1', 'branch-1', 'Electronic Spare Parts and Inverter', 'car', 'Chileshe Mulenga (Driver 1)', '2026-05-14 09:00:00', '2026-05-14 08:00:00'],
        ['sh-2', 'LF-B8C2D4E1', 'Grace Nalungwe', 'David Phiri', '0955998877', '0977884422', 'Kitwe', 'Livingstone', 'Southern', 'large', 12.00, 450.00, 120.00, 330.00, 'in_transit', '2026-05-24 17:00:00', 'user-customer-2', 'user-driver-2', 'branch-2', 'Medical Diagnostics Kits & Pipettes', 'truck', 'Sampa Zulu (Driver 2)', '2026-05-21 11:30:00', '2026-05-21 10:15:00'],
        ['sh-3', 'LF-A1X2Y3Z4', 'Harrison Chanda', 'Bwalya Kunda', '0976111111', '0966222222', 'Lusaka General Hub', 'Kabwe', 'Central', 'small', 1.20, 80.00, 20.00, 60.00, 'out_for_delivery', '2026-05-23 12:00:00', 'user-customer-1', 'user-driver-3', 'branch-1', 'Legal Agreements & Signature Dossiers', 'bike', 'Kabaso Chilufya (Driver 3)', '2026-05-22 08:30:00', '2026-05-22 07:10:00'],
        ['sh-4', 'LF-D9R4F7G0', 'Evelyn Museba', 'Kondwani Banda', '0975667788', '0965223344', 'Livingstone', 'Ndola', 'Copperbelt', 'medium', 6.00, 200.00, 50.00, 150.00, 'pending', '2026-05-26 10:00:00', 'user-customer-2', null, 'branch-3', 'Home Brewed Organic Raw Honey Jars', null, null, null, '2026-05-22 14:00:00'],
        ['sh-5', 'LF-T3Y6H8J1', 'Martha Sampa', 'Agness Chileshe', '0977555666', '0966444888', 'Chipata', 'Lusaka Hub', 'Lusaka', 'large', 22.00, 500.00, 150.00, 350.00, 'picked_up', '2026-05-25 15:00:00', 'user-customer-1', 'user-driver-1', 'branch-5', 'Industrial Valve Assemblies & Pumps', 'truck', 'Chileshe Mulenga (Driver 1)', '2026-05-22 15:45:00', '2026-05-22 13:00:00'],
        ['sh-6', 'LF-K5J9H2G7', 'Michael Phiri', 'Samuel Mwansa', '0977112244', '0966445577', 'Kabwe', 'Kitwe', 'Copperbelt', 'small', 2.10, 120.00, 30.00, 90.00, 'delivered', '2026-05-18 16:00:00', 'user-customer-2', 'user-driver-3', 'branch-4', 'Mobile Accessories Consignment', 'motorbike', 'Kabaso Chilufya (Driver 3)', '2026-05-17 10:30:00', '2026-05-16 09:15:00'],
        ['sh-7', 'LF-U8P1O0Q2', 'Naomi Tembo', 'Geoffrey Chilambwe', '0955667711', '0977882299', 'Lusaka General Hub', 'Livingstone', 'Southern', 'medium', 5.50, 250.00, 60.00, 190.00, 'cancelled', null, 'user-customer-1', null, 'branch-1', 'Delicate Glassware Ornaments', null, null, null, '2026-05-15 11:00:00']
      ];
      const insertShipment = db.prepare(`
        INSERT INTO shipments (id, tracking_number, sender_name, receiver_name, sender_phone, receiver_phone, origin, destination, province, parcel_size, weight, price, delivery_cost, profit, status, estimated_delivery, user_id, driver_id, branch_id, product_description, dispatch_method, dispatch_company_driver, dispatch_date, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      shipments.forEach(s => insertShipment.run(...s));

      // 6. Seed Tracking Updates
      const trackingUpdates = [
        ['tu-1', 'sh-1', 'pending', 'Lusaka Hub', 'Shipment registered in system, dispatch queued.', '2026-05-14 08:00:00'],
        ['tu-2', 'sh-1', 'picked_up', 'Lusaka Hub', 'Consignment loaded successfully by assigned driver.', '2026-05-14 09:30:00'],
        ['tu-3', 'sh-1', 'in_transit', 'Kabwe Toll Plaza', 'Transit crossing Central Province, heading North.', '2026-05-14 13:00:00'],
        ['tu-4', 'sh-1', 'delivered', 'Kitwe Hub', 'Delivered safely. Received and signed by Mary Mwansa.', '2026-05-15 14:15:00'],
        ['tu-5', 'sh-2', 'pending', 'Kitwe Hub', 'Shipment registered, awaiting special vehicle assignment.', '2026-05-21 10:15:00'],
        ['tu-6', 'sh-2', 'picked_up', 'Kitwe Hub', 'Industrial consignment loaded and ready to dispatch.', '2026-05-21 11:35:00'],
        ['tu-7', 'sh-2', 'in_transit', 'Lusaka West Bypass', 'Enroute Southern Province, shipment in heavy transit vehicle.', '2026-05-22 17:00:00'],
        ['tu-8', 'sh-3', 'pending', 'Lusaka Hub', 'Priority document received at frontdesk.', '2026-05-22 07:10:00'],
        ['tu-9', 'sh-3', 'picked_up', 'Lusaka Hub', 'Documents secured in dispatch pack.', '2026-05-22 08:45:00'],
        ['tu-10', 'sh-3', 'out_for_delivery', 'Kabwe Center', 'Driver out for delivery of priority pack.', '2026-05-22 16:30:00']
      ];
      const insertUpdate = db.prepare(`
        INSERT INTO tracking_updates (id, shipment_id, status, location, description, timestamp) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      trackingUpdates.forEach(tu => insertUpdate.run(...tu));

      // 7. Seed Expenses
      const expenses = [
        ['ex-1', 'fuel', 1200.00, 'Heavy Truck Diesel Refuel for Kitwe-Lusaka Triangulation', '2026-05-14', 'branch-1', 'vehicle-1'],
        ['ex-2', 'maintenance', 850.00, 'Sprinter Mercedes Brake Pads installation and oil change', '2026-05-15', 'branch-1', 'vehicle-2'],
        ['ex-3', 'salary', 3500.00, 'Specialist Driver Month Allowance - Driver 1', '2026-05-10', 'branch-1', 'vehicle-1'],
        ['ex-4', 'rent', 6500.00, 'Lusaka Prime Hub Office and Warehouse Monthly Leasing Fee', '2026-05-01', 'branch-1', null],
        ['ex-5', 'fuel', 450.00, 'Sprinter van routine dispatch fuel allocation', '2026-05-18', 'branch-1', 'vehicle-2'],
        ['ex-6', 'utilities', 320.00, 'Water utility and electrical power recharging cards', '2026-05-05', 'branch-2', null],
        ['ex-7', 'fuel', 180.00, 'Logistics Bike Cub fuel tanking', '2026-05-19', 'branch-2', 'vehicle-3']
      ];
      const insertExpense = db.prepare(`
        INSERT INTO expenses (id, type, amount, description, date, branch_id, vehicle_id) 
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      expenses.forEach(ex => insertExpense.run(...ex));

      // 8. Seed Notifications
      const notifications = [
        ['nt-1', 'user-driver-1', 'New Vehicle Assigned', 'You have been assigned to heavy duty truck LOGI-774. Please verify status & log current odometer.', 'assignment', 0],
        ['nt-2', 'user-driver-2', 'New Vehicle Assigned', 'You have been assigned to Sprinter Delivery Van LOGI-202.', 'assignment', 0],
        ['nt-3', 'user-admin-1', 'System Alert: Maintenance Due', 'Vehicle Flatbed Truck (LOGI-999) has reached maintenance cycle date. Shifted to Maintenance.', 'alert', 0],
        ['nt-4', 'user-manager-1', 'Monthly Target Excel', 'Your Hub branch 1 reports a safe net margin of 62% for May 2026. Keep operations optimized!', 'system', 0]
      ];
      const insertNotification = db.prepare(`
        INSERT INTO notifications (id, user_id, title, message, type, read) 
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      notifications.forEach(nt => insertNotification.run(...nt));

      console.log("Premium demo dataset successfully preloaded in SQLite.");
    } else {
      // Upgrade legacy demo emails to Townstar and ensure demo accounts exist idempotently
      const emailUpgrades: [string, string, string][] = [
        ['user-admin-1', 'Townstar Admin', 'admin@townstarcourier.com'],
        ['user-manager-1', 'Bwalya Banda', 'manager@townstarcourier.com'],
        ['user-bmanager-1', 'Mwansa Phiri', 'branch@townstarcourier.com'],
        ['user-driver-1', 'Chileshe Mulenga', 'driver1@townstarcourier.com'],
        ['user-customer-1', 'John Tembo', 'customer1@townstarcourier.com'],
      ];
      const updateEmail = db.prepare("UPDATE users SET name = ?, email = ? WHERE id = ? AND email LIKE '%@platinumcourier.com'");
      for (const [id, name, email] of emailUpgrades) {
        updateEmail.run(name, email, id);
      }

      const pwdHash = await bcrypt.hash("admin123", 10);
      const demoAccounts = [
        ['user-admin-1', 'Townstar Admin', 'admin@townstarcourier.com', pwdHash, 'admin', 'active', null, 'branch-1'],
        ['user-manager-1', 'Bwalya Banda', 'manager@townstarcourier.com', pwdHash, 'manager', 'active', null, 'branch-1'],
        ['user-bmanager-1', 'Mwansa Phiri', 'branch@townstarcourier.com', pwdHash, 'branch_manager', 'active', null, 'branch-2'],
        ['user-driver-1', 'Chileshe Mulenga', 'driver1@townstarcourier.com', pwdHash, 'driver', 'active', 'vehicle-1', 'branch-1'],
        ['user-customer-1', 'John Tembo', 'customer1@townstarcourier.com', pwdHash, 'user', 'active', null, null],
      ];
      const insertOrIgnoreUser = db.prepare(`
        INSERT OR IGNORE INTO users (id, name, email, password, role, status, assigned_vehicle_id, branch_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const acc of demoAccounts) {
        insertOrIgnoreUser.run(...acc);
      }
    }

    console.log(`Server running on http://localhost:${PORT}`);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Exiting so the process manager can recover.`);
      process.exit(1);
    } else {
      console.error("Server error:", err);
      process.exit(1);
    }
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer();
