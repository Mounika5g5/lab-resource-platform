import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/common/Navbar';
import ProtectedRoute from './components/common/ProtectedRoute';
import RoleGuard from './components/common/RoleGuard';

// Pages - Milestone 1
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Profile from './pages/Profile';
import EquipmentCatalog from './pages/EquipmentCatalog';
import EquipmentDetail from './pages/EquipmentDetail';
import MyBookings from './pages/MyBookings';
import PendingApprovals from './pages/PendingApprovals';

// Pages - Milestone 2
import LiveMonitoring from './pages/LiveMonitoring';
import UtilizationAnalytics from './pages/UtilizationAnalytics';
import MyWaitlist from './pages/MyWaitlist';
import SharedEquipment from './pages/SharedEquipment';
import AccessRequests from './pages/AccessRequests';
import Agreements from './pages/Agreements';
import MySharedAccess from './pages/MySharedAccess';
import SharingAnalytics from './pages/SharingAnalytics';

// Pages - Milestone 3
import MaintenanceRequests from './pages/MaintenanceRequests';
import WorkOrders from './pages/WorkOrders';
import WorkOrderDetail from './pages/WorkOrderDetail';
import MaintenanceSchedules from './pages/MaintenanceSchedules';
import MaintenanceOverview from './pages/MaintenanceOverview';
import Calibration from './pages/Calibration';
import MyTasks from './pages/MyTasks';
import Technicians from './pages/Technicians';
import MyCosts from './pages/MyCosts';
import CostOverview from './pages/CostOverview';
import Budgets from './pages/Budgets';
import Invoices from './pages/Invoices';
import InvoiceDetail from './pages/InvoiceDetail';
import NotificationCenter from './pages/NotificationCenter';
import NotificationPreferences from './pages/NotificationPreferences';
import ResearcherDashboard from './pages/ResearcherDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import InstitutionDashboard from './pages/InstitutionDashboard';
import Reports from './pages/Reports';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col font-sans text-slate-800">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<EquipmentCatalog />} />
              <Route path="/equipment/:id" element={<EquipmentDetail />} />
              <Route path="/shared-equipment" element={<SharedEquipment />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              {/* Authenticated Routes - General User */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute>
                    <MyBookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/waitlist"
                element={
                  <ProtectedRoute>
                    <MyWaitlist />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-shared-access"
                element={
                  <ProtectedRoute>
                    <MySharedAccess />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/access-requests"
                element={
                  <ProtectedRoute>
                    <AccessRequests />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/monitoring"
                element={
                  <ProtectedRoute>
                    <LiveMonitoring />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-costs"
                element={
                  <ProtectedRoute>
                    <MyCosts />
                  </ProtectedRoute>
                }
              />

              {/* Notifications */}
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <NotificationCenter />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications/preferences"
                element={
                  <ProtectedRoute>
                    <NotificationPreferences />
                  </ProtectedRoute>
                }
              />

              {/* Maintenance Management Routes */}
              <Route
                path="/maintenance/requests"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <MaintenanceRequests />
                  </RoleGuard>
                }
              />
              <Route
                path="/work-orders"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_TECHNICIAN',
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <WorkOrders />
                  </RoleGuard>
                }
              />
              <Route
                path="/work-orders/:id"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_TECHNICIAN',
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <WorkOrderDetail />
                  </RoleGuard>
                }
              />
              <Route
                path="/maintenance/schedules"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <MaintenanceSchedules />
                  </RoleGuard>
                }
              />
              <Route
                path="/maintenance/overview"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <MaintenanceOverview />
                  </RoleGuard>
                }
              />

              {/* Calibration & Technician Workbench */}
              <Route
                path="/calibration"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_TECHNICIAN',
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <Calibration />
                  </RoleGuard>
                }
              />
              <Route
                path="/my-tasks"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_TECHNICIAN',
                      'ROLE_LAB_MANAGER',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <MyTasks />
                  </RoleGuard>
                }
              />
              <Route
                path="/technicians"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <Technicians />
                  </RoleGuard>
                }
              />

              {/* Financial & Billing Routes */}
              <Route
                path="/billing/costs"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <CostOverview />
                  </RoleGuard>
                }
              />
              <Route
                path="/billing/budgets"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <Budgets />
                  </RoleGuard>
                }
              />
              <Route
                path="/billing/invoices"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <Invoices />
                  </RoleGuard>
                }
              />
              <Route
                path="/billing/invoices/:id"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <InvoiceDetail />
                  </RoleGuard>
                }
              />

              {/* Dashboards */}
              <Route
                path="/dashboard/researcher"
                element={
                  <ProtectedRoute>
                    <ResearcherDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/manager"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <ManagerDashboard />
                  </RoleGuard>
                }
              />
              <Route
                path="/dashboard/institution"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <InstitutionDashboard />
                  </RoleGuard>
                }
              />

              {/* Reports */}
              <Route
                path="/reports"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <Reports />
                  </RoleGuard>
                }
              />

              {/* Role-Protected Routes for Lab Management (Milestone 1 & 2) */}
              <Route
                path="/pending-approvals"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <PendingApprovals />
                  </RoleGuard>
                }
              />
              <Route
                path="/analytics"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <UtilizationAnalytics />
                  </RoleGuard>
                }
              />
              <Route
                path="/agreements"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <Agreements />
                  </RoleGuard>
                }
              />
              <Route
                path="/sharing-analytics"
                element={
                  <RoleGuard
                    allowedRoles={[
                      'ROLE_LAB_MANAGER',
                      'ROLE_DEPARTMENT_HEAD',
                      'ROLE_INSTITUTION_ADMIN',
                      'ROLE_SYSTEM_ADMIN',
                    ]}
                  >
                    <SharingAnalytics />
                  </RoleGuard>
                }
              />

              {/* Catch-all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          {/* Footer */}
          <footer className="bg-white/90 backdrop-blur-sm border-t border-slate-200/80 py-8 mt-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 bg-teal-700 rounded-md flex items-center justify-center text-white font-bold text-[11px] shadow-xs">
                  LR
                </div>
                <span className="font-semibold text-slate-700">LabResource Platform</span>
                <span className="hidden sm:inline text-slate-300">•</span>
                <span className="hidden sm:inline">Multi-Institution Equipment Sharing &amp; Optimization</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-slate-500 font-medium">
                <Link to="/catalog" className="hover:text-teal-700 transition">Catalog</Link>
                <Link to="/sharing/equipment" className="hover:text-teal-700 transition">Shared Labs</Link>
                <Link to="/sharing/agreements" className="hover:text-teal-700 transition">Agreements</Link>
                <Link to="/status" className="hover:text-teal-700 transition">Live Monitor</Link>
              </div>
            </div>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
