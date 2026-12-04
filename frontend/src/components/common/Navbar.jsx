import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  canApproveBookings,
  canBookEquipment,
  canViewUtilizationAnalytics,
  canManageSharing,
  canRequestSharedAccess,
  canManageMaintenance,
  canViewTechnicianTasks,
  canManageBilling,
  canViewReports,
  canViewOperations,
  isResearcherStudent,
  isLabManager,
  isInstitutionAdmin,
  isSystemAdmin,
  isDepartmentHead,
  isLabTechnician,
  normalizeRole,
} from '../../utils/roleHelper';
import {
  Beaker,
  Calendar,
  CheckSquare,
  User,
  LogOut,
  Shield,
  Activity,
  BarChart3,
  Share2,
  ListOrdered,
  Menu,
  X,
  FileText,
  Bell,
  Wrench,
  Award,
  DollarSign,
  PieChart,
  Wallet,
  FileSpreadsheet,
  Building2,
  ChevronDown,
  RotateCw,
  ExternalLink,
} from 'lucide-react';
import { getUnreadCount, getNotifications, markNotificationAsRead } from '../../api/notificationApi';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Notification Bell State
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef(null);

  // Dropdown states for navigation menus
  const [openDropdown, setOpenDropdown] = useState(null); // 'maintenance', 'operations', 'billing', 'dashboards'
  const navRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000); // 30s poll
      return () => clearInterval(interval);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // Close dropdowns on route change
    setOpenDropdown(null);
    setShowNotificationDropdown(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotificationDropdown(false);
      }
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const res = await getUnreadCount();
      const count = typeof res === 'number' ? res : res?.unreadCount ?? 0;
      setUnreadCount(count);
    } catch (err) {
      // silent
    }
  };

  const handleToggleNotificationDropdown = async () => {
    const willOpen = !showNotificationDropdown;
    setShowNotificationDropdown(willOpen);
    if (willOpen) {
      try {
        setNotifLoading(true);
        const res = await getNotifications({ size: 5 });
        setRecentNotifications(res?.content || (Array.isArray(res) ? res : []));
      } catch (err) {
        // silent
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
      try {
        await markNotificationAsRead(notif.id);
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        // silent
      }
    }
    setShowNotificationDropdown(false);
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    } else {
      navigate('/notifications');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40 shadow-sm" ref={navRef}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-5">
            <Link to="/" className="flex items-center space-x-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-tr from-teal-700 via-teal-600 to-emerald-500 rounded-xl flex items-center justify-center text-white shadow-sm group-hover:shadow transition">
                <Beaker className="w-5 h-5" />
              </div>
              <div>
                <span className="text-base font-extrabold text-slate-900 tracking-tight">LabResource</span>
                <span className="text-[10px] block text-teal-700 font-bold tracking-widest uppercase">
                  Platform
                </span>
              </div>
            </Link>

            {/* Main Nav Links (Desktop) */}
            <div className="hidden lg:flex items-center space-x-1">
              <Link
                to="/"
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  isActive('/')
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                Catalog
              </Link>

              {/* Inter-Institution Sharing Dropdown (Visible to all roles) */}
              <div className="relative">
                <button
                  onClick={() => setOpenDropdown(openDropdown === 'sharing' ? null : 'sharing')}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    location.pathname.startsWith('/shared-equipment') ||
                    location.pathname.startsWith('/access-requests') ||
                    location.pathname.startsWith('/my-shared-access') ||
                    location.pathname.startsWith('/agreements') ||
                    location.pathname.startsWith('/sharing-analytics')
                      ? 'bg-indigo-50 text-indigo-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Sharing</span>
                  <ChevronDown className="w-3 h-3 text-slate-400" />
                </button>

                {openDropdown === 'sharing' && (
                  <div className="absolute left-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-fadeIn">
                    <Link
                      to="/shared-equipment"
                      className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                    >
                      <Share2 className="w-3.5 h-3.5 text-indigo-600" /> Shared Labs Marketplace
                    </Link>
                    {isAuthenticated && canRequestSharedAccess(user) && (
                      <>
                        <Link
                          to="/access-requests"
                          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                        >
                          <ListOrdered className="w-3.5 h-3.5 text-teal-600" /> My Access Requests
                        </Link>
                        <Link
                          to="/my-shared-access"
                          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                        >
                          <Shield className="w-3.5 h-3.5 text-emerald-600" /> My Active Grants
                        </Link>
                      </>
                    )}
                    {isAuthenticated && canManageSharing(user) && (
                      <>
                        <div className="my-1 border-t border-slate-100" />
                        <Link
                          to="/access-requests"
                          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                        >
                          <CheckSquare className="w-3.5 h-3.5 text-amber-600" /> Review Access Requests
                        </Link>
                        <Link
                          to="/agreements"
                          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                        >
                          <FileText className="w-3.5 h-3.5 text-indigo-600" /> Bilateral Agreements (MOUs)
                        </Link>
                        <Link
                          to="/sharing-analytics"
                          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                        >
                          <BarChart3 className="w-3.5 h-3.5 text-blue-600" /> Sharing Analytics
                        </Link>
                      </>
                    )}
                  </div>
                )}
              </div>

              <Link
                to="/monitoring"
                className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  isActive('/monitoring')
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Live Monitor</span>
              </Link>

              {isAuthenticated && canBookEquipment(user) && (
                <>
                  <Link
                    to="/my-bookings"
                    className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                      isActive('/my-bookings')
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>My Bookings</span>
                  </Link>

                  <Link
                    to="/my-costs"
                    className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                      isActive('/my-costs')
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>My Costs</span>
                  </Link>
                </>
              )}

              {/* Booking Approvals */}
              {isAuthenticated && canApproveBookings(user) && (
                <Link
                  to="/pending-approvals"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    isActive('/pending-approvals')
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5 text-teal-600" />
                  <span>Approvals</span>
                </Link>
              )}

              {/* Maintenance Dropdown */}
              {isAuthenticated && (canManageMaintenance(user) || isLabTechnician(user)) && (
                <div className="relative">
                  <button
                    onClick={() =>
                      setOpenDropdown(openDropdown === 'maintenance' ? null : 'maintenance')
                    }
                    className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                      location.pathname.startsWith('/maintenance') ||
                      location.pathname.startsWith('/work-orders')
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Maintenance</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>

                  {openDropdown === 'maintenance' && (
                    <div className="absolute left-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-fadeIn">
                      <Link
                        to="/work-orders"
                        className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                      >
                        <Wrench className="w-3.5 h-3.5 text-teal-600" /> Work Orders
                      </Link>
                      {canManageMaintenance(user) && (
                        <>
                          <Link
                            to="/maintenance/requests"
                            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                          >
                            <CheckSquare className="w-3.5 h-3.5 text-amber-600" /> Approval Queue
                          </Link>
                          <Link
                            to="/maintenance/schedules"
                            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                          >
                            <Calendar className="w-3.5 h-3.5 text-indigo-600" /> PM Schedules
                          </Link>
                          <Link
                            to="/maintenance/overview"
                            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                          >
                            <Activity className="w-3.5 h-3.5 text-rose-600" /> Downtime Analytics
                          </Link>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Operations & Staff Dropdown */}
              {isAuthenticated && canViewOperations(user) && (
                <div className="relative">
                  <button
                    onClick={() =>
                      setOpenDropdown(openDropdown === 'operations' ? null : 'operations')
                    }
                    className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                      location.pathname.startsWith('/calibration') ||
                      location.pathname.startsWith('/my-tasks') ||
                      location.pathname.startsWith('/technicians')
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Operations</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>

                  {openDropdown === 'operations' && (
                    <div className="absolute left-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-fadeIn">
                      {canViewTechnicianTasks(user) && (
                        <Link
                          to="/my-tasks"
                          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                        >
                          <CheckSquare className="w-3.5 h-3.5 text-teal-600" /> My Assigned Tasks
                        </Link>
                      )}
                      <Link
                        to="/calibration"
                        className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                      >
                        <Award className="w-3.5 h-3.5 text-amber-600" /> Calibration Records
                      </Link>
                      {canManageMaintenance(user) && (
                        <Link
                          to="/technicians"
                          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                        >
                          <Activity className="w-3.5 h-3.5 text-indigo-600" /> Technician Workload
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Billing & Finance Dropdown */}
              {isAuthenticated && canManageBilling(user) && (
                <div className="relative">
                  <button
                    onClick={() => setOpenDropdown(openDropdown === 'billing' ? null : 'billing')}
                    className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                      location.pathname.startsWith('/billing')
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Finance</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>

                  {openDropdown === 'billing' && (
                    <div className="absolute left-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-fadeIn">
                      <Link
                        to="/billing/costs"
                        className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                      >
                        <PieChart className="w-3.5 h-3.5 text-teal-600" /> Cost Allocation
                      </Link>
                      <Link
                        to="/billing/budgets"
                        className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                      >
                        <Wallet className="w-3.5 h-3.5 text-amber-600" /> Department Budgets
                      </Link>
                      <Link
                        to="/billing/invoices"
                        className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-900"
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-600" /> Invoices &amp; Statements
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Sharing & Partnerships moved to Sharing dropdown */}

              {/* Reports */}
              {isAuthenticated && canViewReports(user) && (
                <Link
                  to="/reports"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    isActive('/reports')
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Reports</span>
                </Link>
              )}

              {/* Dashboards Shortcut based on role */}
              {isAuthenticated && (
                <Link
                  to={
                    isResearcherStudent(user)
                      ? '/dashboard/researcher'
                      : isLabManager(user)
                      ? '/dashboard/manager'
                      : isInstitutionAdmin(user) || isSystemAdmin(user)
                      ? '/dashboard/institution'
                      : isLabTechnician(user)
                      ? '/my-tasks'
                      : '/dashboard/researcher'
                  }
                  className={`flex items-center space-x-1 px-3 py-2 rounded-lg text-xs font-semibold transition ${
                    location.pathname.startsWith('/dashboard') ||
                    (isLabTechnician(user) && location.pathname === '/my-tasks')
                      ? 'bg-teal-600 text-white'
                      : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>{isLabTechnician(user) ? 'Workbench' : 'Dashboard'}</span>
                </Link>
              )}
            </div>
          </div>

          {/* Right Action Area */}
          <div className="flex items-center space-x-3">
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                {/* Notification Bell with Badge */}
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={handleToggleNotificationDropdown}
                    className="p-2 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-xl transition relative"
                    title="Notifications"
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-600 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-pulse">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Notification Dropdown Preview */}
                  {showNotificationDropdown && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-fadeIn">
                      <div className="p-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Bell className="w-3.5 h-3.5 text-teal-600" /> Notifications
                          {unreadCount > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                              {unreadCount} unread
                            </span>
                          )}
                        </span>
                        <Link
                          to="/notifications"
                          onClick={() => setShowNotificationDropdown(false)}
                          className="text-[11px] font-bold text-teal-700 hover:text-teal-900"
                        >
                          View All
                        </Link>
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifLoading ? (
                          <div className="p-8 text-center">
                            <RotateCw className="w-5 h-5 text-teal-600 animate-spin mx-auto" />
                          </div>
                        ) : recentNotifications.length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-400">
                            No notifications right now.
                          </div>
                        ) : (
                          recentNotifications.map((n) => (
                            <div
                              key={n.id}
                              onClick={() => handleNotificationClick(n)}
                              className={`p-3.5 text-xs cursor-pointer hover:bg-slate-50 transition ${
                                !n.read ? 'bg-teal-50/40' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h4
                                  className={`font-semibold ${
                                    !n.read ? 'text-slate-900 font-bold' : 'text-slate-700'
                                  }`}
                                >
                                  {n.title}
                                </h4>
                                <span className="text-[10px] text-slate-400 whitespace-nowrap">
                                  {new Date(n.createdAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="text-slate-600 text-[11px] mt-1 line-clamp-2">
                                {n.message}
                              </p>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                        <Link
                          to="/notifications"
                          onClick={() => setShowNotificationDropdown(false)}
                          className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center justify-center gap-1"
                        >
                          Go to Notification Center <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-xs font-bold text-slate-800 leading-tight">
                    {user.fullName || user.name}
                  </span>
                  <span className="text-[10px] text-teal-700 font-semibold inline-flex items-center justify-end gap-0.5">
                    <Shield className="w-2.5 h-2.5" />
                    {normalizeRole(user.role).replace('_', ' ')}
                  </span>
                </div>

                <Link
                  to="/profile"
                  className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-slate-100 rounded-lg transition"
                  title="View Profile"
                >
                  <User className="w-4 h-4" />
                </Link>

                <button
                  onClick={handleLogout}
                  className="inline-flex items-center px-2.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5 sm:mr-1" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-slate-200 space-y-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Equipment Catalog
            </Link>
            <Link
              to="/monitoring"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Live Equipment Monitor
            </Link>

            <div className="px-3 pt-2 text-[10px] font-bold text-slate-400 uppercase">
              Inter-Institution Sharing
            </div>
            <Link
              to="/shared-equipment"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
            >
              Shared Labs Marketplace
            </Link>
            {isAuthenticated && canRequestSharedAccess(user) && (
              <>
                <Link
                  to="/access-requests"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  My Access Requests
                </Link>
                <Link
                  to="/my-shared-access"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  My Active Grants
                </Link>
              </>
            )}

            {/* Booking Approvals */}
            {isAuthenticated && canApproveBookings(user) && (
              <Link
                to="/pending-approvals"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100"
              >
                Booking Approvals
              </Link>
            )}

            {isAuthenticated && canBookEquipment(user) && (
              <>
                <Link
                  to="/my-bookings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  My Reservations
                </Link>
                <Link
                  to="/my-costs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  My Usage Costs
                </Link>
              </>
            )}

            {isAuthenticated && (canManageMaintenance(user) || isLabTechnician(user)) && (
              <>
                <div className="px-3 pt-2 text-[10px] font-bold text-slate-400 uppercase">
                  Maintenance
                </div>
                <Link
                  to="/work-orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Work Orders
                </Link>
                {canManageMaintenance(user) && (
                  <>
                    <Link
                      to="/maintenance/requests"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      Approval Queue
                    </Link>
                    <Link
                      to="/maintenance/schedules"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      PM Schedules
                    </Link>
                    <Link
                      to="/maintenance/overview"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      Downtime Overview
                    </Link>
                  </>
                )}
              </>
            )}

            {isAuthenticated && canViewOperations(user) && (
              <>
                <div className="px-3 pt-2 text-[10px] font-bold text-slate-400 uppercase">
                  Operations &amp; Tasks
                </div>
                {canViewTechnicianTasks(user) && (
                  <Link
                    to="/my-tasks"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    My Tasks
                  </Link>
                )}
                <Link
                  to="/calibration"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Calibration Records
                </Link>
                {canManageMaintenance(user) && (
                  <Link
                    to="/technicians"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    Technician Workload
                  </Link>
                )}
              </>
            )}

            {isAuthenticated && canManageBilling(user) && (
              <>
                <div className="px-3 pt-2 text-[10px] font-bold text-slate-400 uppercase">
                  Financials
                </div>
                <Link
                  to="/billing/costs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Cost Allocation
                </Link>
                <Link
                  to="/billing/budgets"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Budgets
                </Link>
                <Link
                  to="/billing/invoices"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Invoices
                </Link>
              </>
            )}

            {isAuthenticated && canManageSharing(user) && (
              <>
                <Link
                  to="/access-requests"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Review Access Requests
                </Link>
                <Link
                  to="/agreements"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Bilateral Agreements (MOUs)
                </Link>
                <Link
                  to="/sharing-analytics"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                >
                  Sharing Analytics
                </Link>
              </>
            )}

            {isAuthenticated && canViewReports(user) && (
              <Link
                to="/reports"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reports &amp; Export
              </Link>
            )}

            {isAuthenticated && (
              <Link
                to={
                  isResearcherStudent(user)
                    ? '/dashboard/researcher'
                    : isLabManager(user)
                    ? '/dashboard/manager'
                    : isInstitutionAdmin(user) || isSystemAdmin(user)
                    ? '/dashboard/institution'
                    : isLabTechnician(user)
                    ? '/my-tasks'
                    : '/dashboard/researcher'
                }
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100"
              >
                {isLabTechnician(user) ? 'Workbench' : 'Dashboard'}
              </Link>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
