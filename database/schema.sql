-- ApexDrive Vehicle Service Management System - MySQL Schema
-- Engine: InnoDB | Charset: utf8mb4

CREATE DATABASE IF NOT EXISTS vehicle_service_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE vehicle_service_db;

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'CUSTOMER', 'MECHANIC') NOT NULL DEFAULT 'CUSTOMER',
  phone VARCHAR(30) DEFAULT NULL,
  avatar_url VARCHAR(255) DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  address VARCHAR(255) DEFAULT NULL,
  city VARCHAR(80) DEFAULT NULL,
  state VARCHAR(80) DEFAULT NULL,
  postal_code VARCHAR(20) DEFAULT NULL,
  emergency_contact VARCHAR(60) DEFAULT NULL,
  loyalty_points INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_customers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. MECHANICS
CREATE TABLE IF NOT EXISTS mechanics (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  specialization VARCHAR(140) NOT NULL DEFAULT 'General Diagnostics & Maintenance',
  experience_years INT NOT NULL DEFAULT 1,
  certification VARCHAR(140) DEFAULT NULL,
  hourly_rate DECIMAL(10, 2) NOT NULL DEFAULT 75.00,
  availability_status ENUM('AVAILABLE', 'BUSY', 'OFF_DUTY') NOT NULL DEFAULT 'AVAILABLE',
  bio TEXT DEFAULT NULL,
  upi_id VARCHAR(140) DEFAULT NULL,
  upi_address VARCHAR(180) DEFAULT NULL,
  upi_qr_image LONGTEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_mechanics_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_mechanics_status (availability_status)
) ENGINE=InnoDB;

-- 4. VEHICLES
CREATE TABLE IF NOT EXISTS vehicles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  make VARCHAR(80) NOT NULL,
  model VARCHAR(80) NOT NULL,
  year SMALLINT NOT NULL,
  license_plate VARCHAR(32) NOT NULL UNIQUE,
  vin VARCHAR(32) DEFAULT NULL,
  color VARCHAR(40) DEFAULT NULL,
  fuel_type ENUM('PETROL', 'DIESEL', 'ELECTRIC', 'HYBRID', 'CNG') NOT NULL DEFAULT 'PETROL',
  transmission ENUM('AUTOMATIC', 'MANUAL', 'CVT', 'DCT') NOT NULL DEFAULT 'AUTOMATIC',
  mileage INT NOT NULL DEFAULT 0,
  last_service_date DATE DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_vehicles_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_vehicles_customer (customer_id),
  INDEX idx_vehicles_plate (license_plate)
) ENGINE=InnoDB;

-- 5. SERVICE_CATEGORIES
CREATE TABLE IF NOT EXISTS service_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  slug VARCHAR(120) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  base_price DECIMAL(10, 2) NOT NULL,
  estimated_duration_mins INT NOT NULL DEFAULT 90,
  icon_name VARCHAR(50) NOT NULL DEFAULT 'Wrench',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_service_cat_active (is_active)
) ENGINE=InnoDB;

-- 6. BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_ref VARCHAR(32) NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  vehicle_id INT NOT NULL,
  service_category_id INT NOT NULL,
  mechanic_id INT DEFAULT NULL,
  appointment_date DATE NOT NULL,
  time_slot VARCHAR(30) NOT NULL,
  problem_description TEXT NOT NULL,
  priority ENUM('STANDARD', 'URGENT') NOT NULL DEFAULT 'STANDARD',
  status ENUM(
    'Pending',
    'Confirmed',
    'Inspection',
    'In Progress',
    'Quality Check',
    'Completed',
    'Cancelled'
  ) NOT NULL DEFAULT 'Pending',
  estimated_cost DECIMAL(10, 2) DEFAULT NULL,
  admin_notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  CONSTRAINT fk_bookings_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
  CONSTRAINT fk_bookings_category FOREIGN KEY (service_category_id) REFERENCES service_categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_mechanic FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE SET NULL,
  INDEX idx_bookings_status (status),
  INDEX idx_bookings_date (appointment_date),
  INDEX idx_bookings_customer (customer_id),
  INDEX idx_bookings_mechanic (mechanic_id)
) ENGINE=InnoDB;

-- 7. SPARE_PARTS
CREATE TABLE IF NOT EXISTS spare_parts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  part_number VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'General',
  unit_price DECIMAL(10, 2) NOT NULL,
  stock_quantity INT NOT NULL DEFAULT 0,
  reorder_level INT NOT NULL DEFAULT 5,
  supplier VARCHAR(120) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_parts_category (category)
) ENGINE=InnoDB;

-- 8. SERVICE_RECORDS
CREATE TABLE IF NOT EXISTS service_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  mechanic_id INT NOT NULL,
  inspection_notes TEXT DEFAULT NULL,
  repair_details TEXT DEFAULT NULL,
  diagnostics_summary TEXT DEFAULT NULL,
  labour_hours DECIMAL(6, 2) NOT NULL DEFAULT 1.00,
  labour_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  parts_total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  recommendations TEXT DEFAULT NULL,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_records_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_records_mechanic FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE RESTRICT,
  INDEX idx_records_mechanic (mechanic_id)
) ENGINE=InnoDB;

-- Normalized link for spare parts consumed per service record
CREATE TABLE IF NOT EXISTS service_record_parts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  service_record_id INT NOT NULL,
  spare_part_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL,
  line_total DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_srp_record FOREIGN KEY (service_record_id) REFERENCES service_records(id) ON DELETE CASCADE,
  CONSTRAINT fk_srp_part FOREIGN KEY (spare_part_id) REFERENCES spare_parts(id) ON DELETE RESTRICT,
  INDEX idx_srp_record (service_record_id)
) ENGINE=InnoDB;

-- 9. INVOICES
CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(40) NOT NULL UNIQUE,
  booking_id INT NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  service_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  labour_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  parts_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  additional_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  discount_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  tax_rate DECIMAL(5, 2) NOT NULL DEFAULT 8.50,
  tax_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  payment_status ENUM('UNPAID', 'PARTIAL', 'PAID', 'REFUNDED') NOT NULL DEFAULT 'UNPAID',
  notes TEXT DEFAULT NULL,
  issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  due_date DATE DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_invoices_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_invoices_status (payment_status),
  INDEX idx_invoices_customer (customer_id)
) ENGINE=InnoDB;

-- 10. PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT NOT NULL,
  customer_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method ENUM('CARD', 'UPI', 'BANK_TRANSFER', 'CASH', 'CASH_ON_SERVICE', 'WALLET') NOT NULL DEFAULT 'CARD',
  payer_upi_id VARCHAR(140) DEFAULT NULL,
  transaction_ref VARCHAR(80) NOT NULL UNIQUE,
  status ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'SUCCESS',
  paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  INDEX idx_payments_invoice (invoice_id),
  INDEX idx_payments_status (status)
) ENGINE=InnoDB;

-- Receiver Payment Settings (UPI QR Photo, UPI ID & Photo, Cash on Service Note)
CREATE TABLE IF NOT EXISTS payment_settings (
  id INT PRIMARY KEY DEFAULT 1,
  upi_id VARCHAR(140) DEFAULT NULL,
  upi_qr_image LONGTEXT DEFAULT NULL,
  upi_id_image LONGTEXT DEFAULT NULL,
  cash_on_service_note VARCHAR(255) NOT NULL DEFAULT 'Pay directly at the service center on the day of your service.',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 11. REVIEWS
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  customer_id INT NOT NULL,
  mechanic_id INT DEFAULT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title VARCHAR(140) DEFAULT NULL,
  comment TEXT NOT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_mechanic FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE SET NULL,
  INDEX idx_reviews_rating (rating)
) ENGINE=InnoDB;
