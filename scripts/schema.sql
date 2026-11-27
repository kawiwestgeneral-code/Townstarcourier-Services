-- Townstar MySQL Schema for Local Development (XAMPP)

-- Create Database
CREATE DATABASE IF NOT EXISTS logiflow;
USE logiflow;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  status VARCHAR(50) DEFAULT 'active',
  assigned_vehicle_id VARCHAR(255),
  branch_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shipments Table
CREATE TABLE IF NOT EXISTS shipments (
  id VARCHAR(255) PRIMARY KEY,
  tracking_number VARCHAR(100) UNIQUE NOT NULL,
  sender_name VARCHAR(255) NOT NULL,
  receiver_name VARCHAR(255) NOT NULL,
  sender_phone VARCHAR(50),
  receiver_phone VARCHAR(50),
  origin TEXT NOT NULL,
  destination TEXT NOT NULL,
  province VARCHAR(100),
  parcel_size VARCHAR(50),
  weight DECIMAL(10, 2),
  price DECIMAL(10, 2),
  delivery_cost DECIMAL(10, 2) DEFAULT 0,
  profit DECIMAL(10, 2) DEFAULT 0,
  status VARCHAR(50) DEFAULT 'pending',
  estimated_delivery DATETIME,
  user_id VARCHAR(255),
  driver_id VARCHAR(255),
  branch_id VARCHAR(255),
  product_description TEXT,
  delivery_proof_image LONGTEXT,
  delivery_proof_signature LONGTEXT,
  dispatch_method VARCHAR(50),
  dispatch_company_driver VARCHAR(255),
  dispatch_date VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Branches Table
CREATE TABLE IF NOT EXISTS branches (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  location TEXT NOT NULL,
  manager_id VARCHAR(255),
  province VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles Table
CREATE TABLE IF NOT EXISTS vehicles (
  id VARCHAR(255) PRIMARY KEY,
  plate_number VARCHAR(100) NOT NULL,
  type VARCHAR(100) NOT NULL,
  status VARCHAR(50) DEFAULT 'active',
  model VARCHAR(255),
  make VARCHAR(255),
  mileage INT DEFAULT 0,
  next_maintenance_date VARCHAR(100),
  current_location TEXT,
  last_maintenance DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Expenses Table
CREATE TABLE IF NOT EXISTS expenses (
  id VARCHAR(255) PRIMARY KEY,
  type VARCHAR(100) NOT NULL,
  amount DECIMAL(15, 2) NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  branch_id VARCHAR(255),
  vehicle_id VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Activity Logs Table
CREATE TABLE IF NOT EXISTS activity_logs (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  action VARCHAR(255) NOT NULL,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tracking Updates Table
CREATE TABLE IF NOT EXISTS tracking_updates (
  id VARCHAR(255) PRIMARY KEY,
  shipment_id VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL,
  location TEXT NOT NULL,
  description TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(shipment_id) REFERENCES shipments(id)
);

-- Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NOT NULL,
  `read` TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Saved Addresses Table
CREATE TABLE IF NOT EXISTS saved_addresses (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  label VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  address_line TEXT NOT NULL,
  city VARCHAR(255) NOT NULL,
  country VARCHAR(255) NOT NULL,
  is_default TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

-- Pricing Table
CREATE TABLE IF NOT EXISTS pricing (
  id VARCHAR(255) PRIMARY KEY,
  province VARCHAR(255) NOT NULL,
  town VARCHAR(255) NOT NULL,
  small_price DECIMAL(10, 2) NOT NULL,
  medium_price DECIMAL(10, 2) NOT NULL,
  large_price DECIMAL(10, 2) NOT NULL,
  fragile_extra DECIMAL(10, 2) DEFAULT 0,
  estimated_days VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================================================
-- PREMIUM DEMO SEED DATA
-- =========================================================================

-- Seed Branches
INSERT INTO branches (id, name, location, manager_id, province) VALUES
('branch-1', 'Lusaka General Hub', 'Plot 4, Great East Road, Lusaka', NULL, 'Lusaka'),
('branch-2', 'Copperbelt Kitwe Hub', 'Plot 12, President Avenue, Kitwe', NULL, 'Copperbelt'),
('branch-3', 'Southern Livingstone Hub', 'Plot 45, Mosi-O-Tunya Road, Livingstone', NULL, 'Southern'),
('branch-4', 'Central Kabwe Hub', 'Plot 9, Independence Way, Kabwe', NULL, 'Central'),
('branch-5', 'Eastern Chipata Hub', 'Plot 88, Great East Road, Chipata', NULL, 'Eastern')
ON DUPLICATE KEY UPDATE id=id;

-- Seed Vehicles
INSERT INTO vehicles (id, plate_number, type, status, model, make, mileage, next_maintenance_date, last_maintenance) VALUES
('vehicle-1', 'LOGI-774', 'truck', 'active', 'Volvo FH16 BigRig', 'Volvo', 12400, '2026-09-15', '2026-03-10'),
('vehicle-2', 'LOGI-202', 'van', 'active', 'Sprinter 314 CDI', 'Mercedes-Benz', 8500, '2026-08-10', '2026-02-15'),
('vehicle-3', 'LOGI-101', 'bike', 'active', 'Super Cub 110', 'Honda', 3200, '2026-07-05', '2026-01-20'),
('vehicle-4', 'LOGI-999', 'truck', 'maintenance', 'R500 Flatbed', 'Scania', 18900, '2026-06-01', '2025-12-05')
ON DUPLICATE KEY UPDATE id=id;

-- Seed Users (Bcrypt hashes for password 'admin123')
INSERT INTO users (id, name, email, password, role, status, assigned_vehicle_id, branch_id) VALUES 
('user-admin-1', 'Platinum Admin', 'admin@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'admin', 'active', NULL, 'branch-1'),
('user-manager-1', 'Bwalya Banda', 'manager@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'manager', 'active', NULL, 'branch-1'),
('user-bmanager-1', 'Mwansa Phiri', 'branch@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'branch_manager', 'active', NULL, 'branch-2'),
('user-driver-1', 'Chileshe Mulenga', 'driver1@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'driver', 'active', 'vehicle-1', 'branch-1'),
('user-driver-2', 'Sampa Zulu', 'driver2@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'driver', 'active', 'vehicle-2', 'branch-1'),
('user-driver-3', 'Kabaso Chilufya', 'driver3@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'driver', 'active', 'vehicle-3', 'branch-2'),
('user-customer-1', 'John Tembo', 'customer1@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'user', 'active', NULL, NULL),
('user-customer-2', 'Grace Nalungwe', 'customer2@platinumcourier.com', '$2y$10$fV2y6XU8lFmAnZ2Wiz.TdeUFr0m1aQ4G1vX69e9.b57dC21t93xGu', 'user', 'active', NULL, NULL)
ON DUPLICATE KEY UPDATE id=id;

-- Update branches manager_id with seeded managers
UPDATE branches SET manager_id = 'user-manager-1' WHERE id = 'branch-1';
UPDATE branches SET manager_id = 'user-bmanager-1' WHERE id = 'branch-2';

-- Seed Pricing Grid
INSERT INTO pricing (id, province, town, small_price, medium_price, large_price, fragile_extra, estimated_days) VALUES
('pr-1', 'Lusaka', 'Lusaka Hub', 50.00, 100.00, 150.00, 25.00, 'Same Day'),
('pr-2', 'Copperbelt', 'Kitwe', 120.00, 200.00, 350.00, 50.00, '1-2 Days'),
('pr-3', 'Copperbelt', 'Ndola', 120.00, 200.00, 350.00, 50.00, '1-2 Days'),
('pr-4', 'Southern', 'Livingstone', 150.00, 250.00, 450.00, 75.00, '2-3 Days'),
('pr-5', 'Central', 'Kabwe', 80.00, 140.00, 220.00, 35.00, 'Next Day'),
('pr-6', 'Muchinga', 'Chinsali', 180.00, 300.00, 500.00, 80.00, '3-4 Days'),
('pr-7', 'Eastern', 'Chipata', 140.00, 220.00, 400.00, 60.00, '2-3 Days')
ON DUPLICATE KEY UPDATE id=id;

-- Seed Shipments
INSERT INTO shipments (id, tracking_number, sender_name, receiver_name, sender_phone, receiver_phone, origin, destination, province, parcel_size, weight, price, delivery_cost, profit, status, estimated_delivery, user_id, driver_id, branch_id, product_description, dispatch_method, dispatch_company_driver, dispatch_date, created_at) VALUES
('sh-1', 'LF-77F8A2D9', 'John Tembo', 'Mary Mwansa', '0977112233', '0966445566', 'Lusaka Hub', 'Kitwe', 'Copperbelt', 'medium', 4.50, 200.00, 50.00, 150.00, 'delivered', '2026-05-15 14:30:00', 'user-customer-1', 'user-driver-1', 'branch-1', 'Electronic Spare Parts and Inverter', 'car', 'Chileshe Mulenga (Driver 1)', '2026-05-14 09:00:00', '2026-05-14 08:00:00'),
('sh-2', 'LF-B8C2D4E1', 'Grace Nalungwe', 'David Phiri', '0955998877', '0977884422', 'Kitwe', 'Livingstone', 'Southern', 'large', 12.00, 450.00, 120.00, 330.00, 'in_transit', '2026-05-24 17:00:00', 'user-customer-2', 'user-driver-2', 'branch-2', 'Medical Diagnostics Kits & Pipettes', 'truck', 'Sampa Zulu (Driver 2)', '2026-05-21 11:30:00', '2026-05-21 10:15:00'),
('sh-3', 'LF-A1X2Y3Z4', 'Harrison Chanda', 'Bwalya Kunda', '0976111111', '0966222222', 'Lusaka General Hub', 'Kabwe', 'Central', 'small', 1.20, 80.00, 20.00, 60.00, 'out_for_delivery', '2026-05-23 12:00:00', 'user-customer-1', 'user-driver-3', 'branch-1', 'Legal Agreements & Signature Dossiers', 'bike', 'Kabaso Chilufya (Driver 3)', '2026-05-22 08:30:00', '2026-05-22 07:10:00'),
('sh-4', 'LF-D9R4F7G0', 'Evelyn Museba', 'Kondwani Banda', '0975667788', '0965223344', 'Livingstone', 'Ndola', 'Copperbelt', 'medium', 6.00, 200.00, 50.00, 150.00, 'pending', '2026-05-26 10:00:00', 'user-customer-2', NULL, 'branch-3', 'Home Brewed Organic Raw Honey Jars', NULL, NULL, NULL, '2026-05-22 14:00:00'),
('sh-5', 'LF-T3Y6H8J1', 'Martha Sampa', 'Agness Chileshe', '0977555666', '0966444888', 'Chipata', 'Lusaka Hub', 'Lusaka', 'large', 22.00, 500.00, 150.00, 350.00, 'picked_up', '2026-05-25 15:00:00', 'user-customer-1', 'user-driver-1', 'branch-5', 'Industrial Valve Assemblies & Pumps', 'truck', 'Chileshe Mulenga (Driver 1)', '2026-05-22 15:45:00', '2026-05-22 13:00:00'),
('sh-6', 'LF-K5J9H2G7', 'Michael Phiri', 'Samuel Mwansa', '0977112244', '0966445577', 'Kabwe', 'Kitwe', 'Copperbelt', 'small', 2.10, 120.00, 30.00, 90.00, 'delivered', '2026-05-18 16:00:00', 'user-customer-2', 'user-driver-3', 'branch-4', 'Mobile Accessories Consignment', 'motorbike', 'Kabaso Chilufya (Driver 3)', '2026-05-17 10:30:00', '2026-05-16 09:15:00'),
('sh-7', 'LF-U8P1O0Q2', 'Naomi Tembo', 'Geoffrey Chilambwe', '0955667711', '0977882299', 'Lusaka General Hub', 'Livingstone', 'Southern', 'medium', 5.50, 250.00, 60.00, 190.00, 'cancelled', NULL, 'user-customer-1', NULL, 'branch-1', 'Delicate Glassware Ornaments', NULL, NULL, NULL, '2026-05-15 11:00:00')
ON DUPLICATE KEY UPDATE id=id;

-- Seed Tracking Updates
INSERT INTO tracking_updates (id, shipment_id, status, location, description, timestamp) VALUES
('tu-1', 'sh-1', 'pending', 'Lusaka Hub', 'Shipment registered in system, dispatch queued.', '2026-05-14 08:00:00'),
('tu-2', 'sh-1', 'picked_up', 'Lusaka Hub', 'Consignment loaded successfully by assigned driver.', '2026-05-14 09:30:00'),
('tu-3', 'sh-1', 'in_transit', 'Kabwe Toll Plaza', 'Transit crossing Central Province, heading North.', '2026-05-14 13:00:00'),
('tu-4', 'sh-1', 'delivered', 'Kitwe Hub', 'Delivered safely. Received and signed by Mary Mwansa.', '2026-05-15 14:15:00'),

('tu-5', 'sh-2', 'pending', 'Kitwe Hub', 'Shipment registered, awaiting special vehicle assignment.', '2026-05-21 10:15:00'),
('tu-6', 'sh-2', 'picked_up', 'Kitwe Hub', 'Industrial consignment loaded and ready to dispatch.', '2026-05-21 11:35:00'),
('tu-7', 'sh-2', 'in_transit', 'Lusaka West Bypass', 'Enroute Southern Province, shipment in heavy transit vehicle.', '2026-05-22 17:00:00'),

('tu-8', 'sh-3', 'pending', 'Lusaka Hub', 'Priority document received at frontdesk.', '2026-05-22 07:10:00'),
('tu-9', 'sh-3', 'picked_up', 'Lusaka Hub', 'Documents secured in dispatch pack.', '2026-05-22 08:45:00'),
('tu-10', 'sh-3', 'out_for_delivery', 'Kabwe Center', 'Driver out for delivery of priority pack.', '2026-05-22 16:30:00')
ON DUPLICATE KEY UPDATE id=id;

-- Seed Expenses
INSERT INTO expenses (id, type, amount, description, date, branch_id, vehicle_id) VALUES
('ex-1', 'fuel', 1200.00, 'Heavy Truck Diesel Refuel for Kitwe-Lusaka Triangulation', '2026-05-14', 'branch-1', 'vehicle-1'),
('ex-2', 'maintenance', 850.00, 'Sprinter Mercedes Brake Pads installation and oil change', '2026-05-15', 'branch-1', 'vehicle-2'),
('ex-3', 'salary', 3500.00, 'Specialist Driver Month Allowance - Driver 1', '2026-05-10', 'branch-1', 'vehicle-1'),
('ex-4', 'rent', 6500.00, 'Lusaka Prime Hub Office and Warehouse Monthly Leasing Fee', '2026-05-01', 'branch-1', NULL),
('ex-5', 'fuel', 450.00, 'Sprinter van routine dispatch fuel allocation', '2026-05-18', 'branch-1', 'vehicle-2'),
('ex-6', 'utilities', 320.00, 'Water utility and electrical power recharging cards', '2026-05-05', 'branch-2', NULL),
('ex-7', 'fuel', 180.00, 'Logistics Bike Cub fuel tanking', '2026-05-19', 'branch-2', 'vehicle-3')
ON DUPLICATE KEY UPDATE id=id;

-- Seed Notifications
INSERT INTO notifications (id, user_id, title, message, type, `read`) VALUES
('nt-1', 'user-driver-1', 'New Vehicle Assigned', 'You have been assigned to heavy duty truck LOGI-774. Please verify status & log current odometer.', 'assignment', 0),
('nt-2', 'user-driver-2', 'New Vehicle Assigned', 'You have been assigned to Sprinter Delivery Van LOGI-202.', 'assignment', 0),
('nt-3', 'user-admin-1', 'System Alert: Maintenance Due', 'Vehicle Flatbed Truck (LOGI-999) has reached maintenance cycle date. Shifted to Maintenance.', 'alert', 0),
('nt-4', 'user-manager-1', 'Monthly Target Excel', 'Your Hub branch 1 reports a safe net margin of 62% for May 2026. Keep operations optimized!', 'system', 0)
ON DUPLICATE KEY UPDATE id=id;
