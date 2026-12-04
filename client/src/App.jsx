import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  CalendarPlus,
  Car,
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  Shield,
  User as UserIcon,
  Users,
  Wrench
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import AdminOverview from './pages/admin/AdminOverview';
import AdminBookings from './pages/admin/AdminBookings';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminVehicles from './pages/admin/AdminVehicles';
import AdminMechanics from './pages/admin/AdminMechanics';
import AdminServices from './pages/admin/AdminServices';
import AdminInvoices from './pages/admin/AdminInvoices';
import AdminReports from './pages/admin/AdminReports';
import AdminUsers from './pages/admin/AdminUsers';

import CustomerOverview from './pages/customer/CustomerOverview';
import CustomerVehicles from './pages/customer/CustomerVehicles';
import BookServicePage from './pages/customer/BookServicePage';
import CustomerBookings from './pages/customer/CustomerBookings';
import CustomerInvoices from './pages/customer/CustomerInvoices';
import CustomerProfile from './pages/customer/CustomerProfile';

import MechanicOverview from './pages/mechanic/MechanicOverview';
import MechanicJobs from './pages/mechanic/MechanicJobs';
import MechanicProfile from './pages/mechanic/MechanicProfile';

const ADMIN_NAV = [
  { to: '/admin', label: 'Command Center', icon: LayoutDashboard, end: true },
  { to: '/admin/bookings', label: 'Appointments', icon: Calendar },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/vehicles', label: 'Vehicles', icon: Car },
  { to: '/admin/mechanics', label: 'Mechanics', icon: Wrench },
  { to: '/admin/services', label: 'Services & Parts', icon: ClipboardList },
  { to: '/admin/invoices', label: 'Invoices & Payments', icon: FileText },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/users', label: 'User Access', icon: Shield }
];

const CUSTOMER_NAV = [
  { to: '/customer', label: 'Garage Overview', icon: LayoutDashboard, end: true },
  { to: '/customer/vehicles', label: 'My Vehicles', icon: Car },
  { to: '/customer/book', label: 'Book a Service', icon: CalendarPlus },
  { to: '/customer/bookings', label: 'Bookings & Records', icon: History },
  { to: '/customer/invoices', label: 'Invoices & Payments', icon: FileText },
  { to: '/customer/profile', label: 'Profile Settings', icon: UserIcon }
];

const MECHANIC_NAV = [
  { to: '/mechanic', label: 'Day Overview', icon: LayoutDashboard, end: true },
  { to: '/mechanic/jobs', label: 'Assigned Jobs', icon: Wrench },
  { to: '/mechanic/history', label: 'Completed History', icon: History },
  { to: '/mechanic/profile', label: 'Technician Profile', icon: UserIcon }
];

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <DashboardLayout navItems={ADMIN_NAV} portalLabel="Admin Console" />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverview />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="vehicles" element={<AdminVehicles />} />
              <Route path="mechanics" element={<AdminMechanics />} />
              <Route path="services" element={<AdminServices />} />
              <Route path="invoices" element={<AdminInvoices />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="users" element={<AdminUsers />} />
            </Route>

            {/* Customer Portal */}
            <Route
              path="/customer"
              element={
                <ProtectedRoute allowedRoles={['CUSTOMER']}>
                  <DashboardLayout navItems={CUSTOMER_NAV} portalLabel="Customer Portal" />
                </ProtectedRoute>
              }
            >
              <Route index element={<CustomerOverview />} />
              <Route path="vehicles" element={<CustomerVehicles />} />
              <Route path="book" element={<BookServicePage />} />
              <Route path="bookings" element={<CustomerBookings />} />
              <Route path="invoices" element={<CustomerInvoices />} />
              <Route path="profile" element={<CustomerProfile />} />
            </Route>

            {/* Mechanic Portal */}
            <Route
              path="/mechanic"
              element={
                <ProtectedRoute allowedRoles={['MECHANIC']}>
                  <DashboardLayout navItems={MECHANIC_NAV} portalLabel="Technician Day" />
                </ProtectedRoute>
              }
            >
              <Route index element={<MechanicOverview />} />
              <Route path="jobs" element={<MechanicJobs mode="active" />} />
              <Route path="history" element={<MechanicJobs mode="history" />} />
              <Route path="profile" element={<MechanicProfile />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
