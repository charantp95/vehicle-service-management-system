# ApexDrive — Complete System Documentation

## 1. What This Application Is & What It Does

**ApexDrive (Auto Care OS)** is a full-stack **Vehicle Service Management System** built entirely in **JavaScript** (React, Node.js, Express, and MySQL). It digitizes the entire lifecycle of an automotive service center—from a vehicle owner booking an appointment online and paying via COD or UPI, to a mechanic diagnosing and logging spare parts, to an administrator managing revenue, inventory, staff, and invoices.

### Core Capabilities by User Role

1. **Public Landing Page (`/`)**
   - Brand showcase (*"Your Vehicle Deserves Better Care."*), workshop overview, live service catalog fetched from MySQL, 4-step workflow guide, verified customer testimonials, and concierge contact form.
   - Unified Sign In (`/login`) with quick demo buttons and Customer Registration (`/register`).

2. **Customer Portal (`/customer`)**
   - **Garage Overview:** Summary KPIs (registered vehicles, active services, completed visits, total spent in `₹`), live 6-stage service progress tracker, and registered vehicles list.
   - **My Vehicles (`/customer/vehicles`):** Add, edit, and remove multiple vehicles (make, model, year, license plate, VIN, fuel type, transmission, mileage).
   - **Book a Service (`/customer/book`):** 5-step guided wizard:
     1. Select vehicle & service category.
     2. Describe vehicle problem & priority (`STANDARD` / `URGENT`).
     3. Pick date & check real-time open time slots.
     4. Review summary and click **Confirm & Proceed to Payment** (creates the booking, auto-assigns a mechanic, and generates the initial invoice).
     5. Complete checkout payment using **COD (Cash on Service Center)** or **UPI** (scan Mechanic/Workshop **UPI QR Code Photo** or pay to **UPI ID & Address**).
   - **Bookings & Records (`/customer/bookings`):** Filter bookings, view 6-stage progress (`Pending` → `Confirmed` → `Inspection` → `In Progress` → `Quality Check` → `Completed` / `Cancelled`), inspect mechanic notes & spare parts used, cancel eligible bookings, and submit star ratings/reviews.
   - **Invoices & Payments (`/customer/invoices`):** View itemized `₹` invoices, print receipts, settle unpaid/partial balances via COD/UPI/Card/Bank Transfer, and view payment history.
   - **Profile Settings (`/customer/profile`):** Update contact details, address, loyalty points view, and change password.

3. **Mechanic Portal (`/mechanic`)**
   - **Day Overview (`/mechanic`):** Active jobs, today's schedule, completed jobs, average customer rating, and active queue table.
   - **Assigned Jobs (`/mechanic/jobs`):** View assigned jobs (plus claim any unassigned open requests), open the **Worklog Workspace** to record inspection notes, diagnostics summary, repair details, labour hours/charges, and spare parts consumed (automatically deducts inventory stock), and advance status through `Inspection` → `In Progress` → `Quality Check` → `Completed`. Completing a job automatically updates/generates the final invoice while preserving any prior checkout payment.
   - **Completed History (`/mechanic/history`):** Archive of finished repairs and parts used.
   - **Technician Profile (`/mechanic/profile`):** Update specialization, daily availability (`AVAILABLE`, `BUSY`, `OFF_DUTY`), bio, and upload the mechanic's **UPI ID**, **UPI Address / Payee Name**, and **UPI QR Code Photo** for customer checkout.

4. **Admin Console (`/admin`)**
   - **Command Center (`/admin`):** Live KPIs (customers, vehicles, mechanics, bookings, pending/completed services, monthly & total paid revenue in `₹`, unpaid balance), revenue analytics bar chart, status & category breakdowns, recent bookings, and recent customers.
   - **Appointments (`/admin/bookings`):** Filter/search bookings, assign/reassign mechanics, update booking statuses, and create walk-in appointments.
   - **Customers (`/admin/customers`):** Full CRUD for customer accounts.
   - **Vehicles (`/admin/vehicles`):** Full CRUD for all registered fleet/customer vehicles.
   - **Mechanics (`/admin/mechanics`):** Full CRUD for certified technicians, hourly rates, and availability.
   - **Services & Parts (`/admin/services`):** Full CRUD for service categories/pricing and OEM spare parts inventory with low-stock indicators.
   - **Invoices & Payments (`/admin/invoices`):** Generate/edit invoices (service, labour, parts, additional charges, discounts, tax %), print invoices, configure workshop **UPI & Cash Settings** (UPI ID, UPI QR Photo, UPI ID Photo, Cash on Service Center note), and click **Confirm Cash** to settle `PENDING` COD payments.
   - **Reports & Analytics (`/admin/reports`):** Category revenue breakdown, mechanic performance leaderboard, and customer reviews.
   - **User Access (`/admin/users`):** Create `ADMIN`, `MECHANIC`, or `CUSTOMER` accounts and activate/suspend user access.

---

## 2. Technology Stack & What Each Package Is Used For

### Frontend (`client/`)
| Technology | Purpose |
| :--- | :--- |
| **React 18** | Component-based UI and state management |
| **Vite 5** | Fast development server and optimized production bundler (`npm run build`) |
| **React Router DOM v6** | Client-side routing and role-protected routes (`ProtectedRoute`) |
| **Axios** | HTTP client with automatic JWT Bearer token attachment and API URL resolution (`VITE_API_URL`) |
| **Lucide React** | Crisp vector icons across landing page and all dashboards |
| **CSS3 (`index.css`)** | Custom dark luxury theme (`#090B0A` primary, `#111512` secondary, `#171C18` cards, `#B7FF35` neon green, `#E89548` orange accents), glassmorphism, responsive grids, and `@media print` invoice styling |

### Backend (`server/`)
| Technology | Purpose |
| :--- | :--- |
| **Node.js & Express.js** | REST API server and serverless handler (`api/index.js` for Vercel) |
| **mysql2** | Promise-based MySQL/MariaDB connection pool and transaction support (`withTransaction`) |
| **jsonwebtoken (`JWT`)** | Stateless authentication tokens (`Bearer <token>`) |
| **bcryptjs** | Secure password hashing and verification |
| **cors** | Cross-Origin Resource Sharing configured for localhost and `*.vercel.app` origins |
| **helmet** | HTTP security headers |
| **morgan** | HTTP request logging |
| **dotenv** | Environment variable loading from `server/.env` |

### Database (`database/` & Cloud)
| Technology | Purpose |
| :--- | :--- |
| **MySQL 8 / MariaDB 11.4** | Relational database (`vehicle_service_db` locally, `defaultdb` on **Aiven Cloud MySQL** with SSL enabled) |

---

## 3. Project Folder Structure

```text
vehicle-service-management/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vercel.json                        # SPA rewrite rule for Vercel React Router
│   ├── vite.config.js                     # Vite config & /api proxy for local dev
│   └── src/
│       ├── App.jsx                        # Main router & role navigation definitions
│       ├── main.jsx                       # React entrypoint
│       ├── assets/service-bay.jpg         # Workshop diagnostics visual
│       ├── components/
│       │   ├── AnalyticsCharts.jsx        # Revenue bar chart & category progress bars
│       │   ├── BookingTimeline.jsx        # 6-stage visual service tracker
│       │   ├── BrandLogo.jsx              # ApexDrive crest & wordmark
│       │   ├── EmptyState.jsx             # Loading spinner & empty state cards
│       │   ├── HeroCarVisual.jsx          # SVG sports sedan & telemetry HUD
│       │   ├── InvoiceModal.jsx           # Printable invoice & COD/UPI payment modal
│       │   ├── Modal.jsx                  # Reusable modal & confirmation dialog
│       │   ├── ProtectedRoute.jsx         # Role-based route guard
│       │   └── StatusBadge.jsx            # Color-coded status pills
│       ├── context/
│       │   ├── AuthContext.jsx            # Login, register, logout, session restore
│       │   └── ToastContext.jsx           # Global success/error toast notifications
│       ├── layouts/
│       │   └── DashboardLayout.jsx        # Responsive sidebar, search topbar, notifications, profile menu
│       ├── pages/
│       │   ├── LandingPage.jsx            # Public home page
│       │   ├── auth/
│       │   │   ├── LoginPage.jsx          # Sign in + quick demo credentials
│       │   │   └── RegisterPage.jsx       # Customer registration
│       │   ├── admin/                     # 9 Admin Console pages
│       │   ├── customer/                  # 6 Customer Portal pages
│       │   └── mechanic/                  # 3 Mechanic Portal pages
│       ├── services/api.js                # Axios instance & response interceptors
│       └── styles/index.css               # Global dark-neon design system
├── server/
│   ├── .env.example                       # Environment template
│   ├── api/index.js                       # Vercel serverless Express wrapper
│   ├── vercel.json                        # Vercel serverless routing
│   ├── package.json
│   ├── server.js                          # Express app setup & route mounting
│   ├── config/db.js                       # MySQL pool, query(), withTransaction()
│   ├── controllers/                       # Business logic (auth, admin, booking, customer, mechanic, vehicle, service, sparePart, invoice, payment, review)
│   ├── middleware/
│   │   ├── auth.js                        # protect() & authorize(...roles)
│   │   └── errorHandler.js                # ApiError, asyncHandler, notFound, errorHandler
│   ├── routes/                            # Express routers
│   └── utils/
│       ├── helpers.js                     # JWT helper, reference generators, invoice math
│       ├── initDb.js                      # Schema creation & initial seed script
│       ├── importUserData.js              # Sample KA09 Indian fleet/customer data importer
│       └── testApi.js                     # Automated E2E API test script
├── database/
│   └── schema.sql                         # Complete MySQL relational schema
├── PROJECT_DOCUMENTATION.md               # This complete guide
└── README.md
```

---

## 4. Database Schema (MySQL Tables)

1. **`users`**: Core authentication table (`id`, `name`, `email`, `password_hash`, `role` [`ADMIN`, `CUSTOMER`, `MECHANIC`], `phone`, `is_active`).
2. **`customers`**: Customer profile linked 1:1 to `users` (`address`, `city`, `state`, `postal_code`, `emergency_contact`, `loyalty_points`).
3. **`mechanics`**: Mechanic profile linked 1:1 to `users` (`specialization`, `experience_years`, `certification`, `hourly_rate`, `availability_status`, `bio`, `upi_id`, `upi_address`, `upi_qr_image`).
4. **`vehicles`**: Customer-owned vehicles (`customer_id`, `make`, `model`, `year`, `license_plate`, `vin`, `color`, `fuel_type`, `transmission`, `mileage`, `last_service_date`).
5. **`service_categories`**: Service packages & pricing (`name`, `slug`, `description`, `base_price`, `estimated_duration_mins`, `icon_name`, `is_active`).
6. **`bookings`**: Appointments (`booking_ref`, `customer_id`, `vehicle_id`, `service_category_id`, `mechanic_id`, `appointment_date`, `time_slot`, `problem_description`, `priority`, `status`, `estimated_cost`).
7. **`spare_parts`**: Inventory catalog (`part_number`, `name`, `category`, `unit_price`, `stock_quantity`, `reorder_level`, `supplier`).
8. **`service_records`**: Mechanic worklogs per booking (`booking_id`, `mechanic_id`, `inspection_notes`, `repair_details`, `diagnostics_summary`, `labour_hours`, `labour_charges`, `parts_total`, `recommendations`, `completed_at`).
9. **`service_record_parts`**: Parts consumed per service record (`service_record_id`, `spare_part_id`, `quantity`, `unit_price`, `line_total`).
10. **`invoices`**: Automated tax invoices (`invoice_number`, `booking_id`, `customer_id`, `service_charges`, `labour_charges`, `parts_charges`, `additional_charges`, `discount_amount`, `tax_rate`, `tax_amount`, `total_amount`, `payment_status`).
11. **`payments`**: Payment transactions (`invoice_id`, `customer_id`, `amount`, `payment_method` [`CARD`, `UPI`, `BANK_TRANSFER`, `CASH`, `CASH_ON_SERVICE`, `WALLET`], `payer_upi_id`, `transaction_ref`, `status`).
12. **`payment_settings`**: Single-row workshop receiver settings (`upi_id`, `upi_qr_image`, `upi_id_image`, `cash_on_service_note`).
13. **`reviews`**: Customer ratings (`booking_id`, `customer_id`, `mechanic_id`, `rating`, `title`, `comment`, `is_featured`).

---

## 5. Complete REST API Reference

- **Health:** `GET /`, `GET /api`, `GET /api/health`
- **Auth (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`, `PUT /profile`, `PUT /password`
- **Customers (`/api/customers`):** `GET /dashboard`, `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- **Mechanics (`/api/mechanics`):** `GET /dashboard`, `POST /jobs/:bookingId/claim`, `PUT /jobs/:bookingId/worklog`, `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Vehicles (`/api/vehicles`):** `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Services (`/api/services`):** `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Bookings (`/api/bookings`):** `GET /slots?date=YYYY-MM-DD`, `GET /`, `GET /:id`, `POST /`, `PUT /:id`
- **Spare Parts (`/api/parts`):** `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`
- **Invoices (`/api/invoices`):** `GET /`, `GET /:id`, `POST /`, `PUT /:id`
- **Payments (`/api/payments`):** `GET /settings`, `PUT /settings`, `GET /`, `POST /`, `PATCH /:id/confirm`
- **Reviews (`/api/reviews`):** `GET /public`, `GET /`, `POST /`
- **Admin (`/api/admin`):** `GET /notifications`, `GET /dashboard`, `GET /users`, `POST /users`, `PATCH /users/:id/toggle`

---

## 6. How to Run Locally & Cloud Deployment

### Local Development
1. **Start MySQL / MariaDB** on `127.0.0.1:3306`.
2. **Backend (`server/`):**
   ```powershell
   cd c:\Users\medst\vehicle-service-management\server
   npm install
   npm run init-db
   npm run dev
   ```
   Runs at `http://localhost:5000`.
3. **Frontend (`client/`):**
   ```powershell
   cd c:\Users\medst\vehicle-service-management\client
   npm install
   npm run dev
   ```
   Runs at `http://localhost:5173`.

### Cloud Architecture (Vercel + Aiven MySQL)
- **Database:** Hosted on **Aiven MySQL** (`defaultdb`, port `25529`, `DB_SSL=true`).
- **Backend Vercel Project (`Root Directory: server`):** Connected to Aiven via Environment Variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL=true`, `JWT_SECRET`).
- **Frontend Vercel Project (`Root Directory: client`, Vite):** Connected to the backend via `VITE_API_URL=https://<your-backend>.vercel.app/api`.

### Default Demo Accounts (Password: `Password@123`)
- **Admin:** `admin@apexdrive.io`
- **Mechanic:** `marcus@apexdrive.io` (also `elena@apexdrive.io`, `devon@apexdrive.io`)
- **Customer:** `liam@client.io` (also `sophia@client.io`, `noah@client.io`, `anu@gmail.com`, `ravi@gmail.com`, `priya@gmail.com`)
