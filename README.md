# ApexDrive — Vehicle Service Management System

A full-stack, commercial-grade **Vehicle Service Management System** built strictly in **JavaScript** across the entire stack (**React + Vite**, **Node.js + Express**, and **MySQL** via `mysql2`).

## Architecture & Project Structure

```
vehicle-service-management/
├── client/                 # React 18 + Vite frontend
│   ├── public/
│   └── src/
│       ├── assets/         # Workshop & studio visuals
│       ├── components/     # Reusable UI, charts, timelines, invoice printer, modals
│       ├── context/        # AuthContext & ToastContext
│       ├── layouts/        # Responsive DashboardLayout (sidebar, topbar, notifications)
│       ├── pages/          # Landing, Auth, Admin, Customer, and Mechanic portals
│       ├── services/       # Axios API client with JWT interceptor
│       ├── styles/         # Dark luxury neon-green design system
│       ├── App.jsx
│       └── main.jsx
├── server/                 # Node.js + Express REST API
│   ├── config/             # MySQL2 connection pool & transaction helper
│   ├── controllers/        # Role-aware business logic & automated billing
│   ├── middleware/         # JWT authentication, RBAC authorization, error handler
│   ├── routes/             # /api/auth, /customers, /mechanics, /vehicles, /services, /bookings, /parts, /invoices, /payments, /reviews, /admin
│   ├── utils/              # initDb seeder & billing helpers
│   ├── .env.example
│   └── server.js
└── database/
    └── schema.sql          # Full MySQL relational schema (11+ normalized tables)
```

## Setup & Running Locally

### 1. Database (MySQL)
Ensure MySQL 8+ is running locally. Configure `server/.env` from `server/.env.example`:
```env
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=vehicle_service_db
JWT_SECRET=your_super_secret_jwt_key
```

Initialize the schema and seed realistic sample records:
```bash
cd server
npm install
npm run init-db
npm run dev
```

### 2. Frontend (React + Vite)
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo Credentials (Password: `Password@123`)

| Role | Email | Portal |
|---|---|---|
| **ADMIN** | `admin@apexdrive.io` | `/admin` |
| **CUSTOMER** | `liam@client.io` | `/customer` |
| **MECHANIC** | `marcus@apexdrive.io` | `/mechanic` |
