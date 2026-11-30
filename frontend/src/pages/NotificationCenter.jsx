import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wrench,
  DollarSign,
  Award,
  Calendar,
  Check,
  RotateCw,
  ExternalLink,
  Settings,
} from 'lucide-react';
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../api/notificationApi';

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, [filterUnreadOnly]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { size: 50 };
      if (filterUnreadOnly) params.unreadOnly = true;
      const res = await getNotifications(params);
      setNotifications(res?.content || (Array.isArray(res) ? res : []));
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      alert('Failed to mark all as read: ' + err.message);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'BOOKING_REMINDER':
        return <Calendar className="w-5 h-5 text-teal-600" />;
      case 'CALIBRATION_DUE':
        return <Award className="w-5 h-5 text-amber-600" />;
      case 'IDLE_EQUIPMENT':
        return <Clock className="w-5 h-5 text-indigo-600" />;
      case 'WORK_ORDER_UPDATE':
      case 'MAINTENANCE_ALERT':
        return <Wrench className="w-5 h-5 text-rose-600" />;
      case 'BILLING_ALERT':
        return <DollarSign className="w-5 h-5 text-emerald-600" />;
      default:
        return <Bell className="w-5 h-5 text-slate-600" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Bell className="w-7 h-7 text-teal-600" /> Notifications &amp; Alerts Center
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            System announcements, booking reminders, maintenance dispatches, and billing notices.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link
            to="/notifications/preferences"
            className="p-2 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-xl transition"
            title="Notification Preferences"
          >
            <Settings className="w-4 h-4" />
          </Link>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* Tabs / Filters */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setFilterUnreadOnly(false)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
            !filterUnreadOnly
              ? 'bg-teal-50 text-teal-700 border border-teal-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Notifications
        </button>
        <button
          onClick={() => setFilterUnreadOnly(true)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
            filterUnreadOnly
              ? 'bg-teal-50 text-teal-700 border border-teal-200'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <span>Unread Only</span>
          {unreadCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-teal-600 text-white text-[10px] flex items-center justify-center font-bold">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="py-20 flex justify-center items-center">
          <RotateCw className="w-8 h-8 text-teal-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
          {error}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-slate-50 text-slate-400 mx-auto flex items-center justify-center">
            <Bell className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No notifications</h3>
          <p className="text-xs text-slate-400">
            {filterUnreadOnly
              ? 'You have caught up with all your unread alerts.'
              : 'No alerts in your history.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition flex items-start gap-4 ${
                item.read
                  ? 'bg-white border-slate-200/80'
                  : 'bg-teal-50/30 border-teal-200 shadow-sm'
              }`}
            >
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex-shrink-0">
                {getIcon(item.type)}
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3
                    className={`text-sm ${
                      item.read ? 'font-semibold text-slate-800' : 'font-black text-slate-900'
                    }`}
                  >
                    {item.title}
                  </h3>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>

                <div className="flex items-center justify-between pt-2">
                  {item.actionUrl ? (
                    <Link
                      to={item.actionUrl}
                      onClick={() => !item.read && handleMarkAsRead(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:text-teal-900 transition"
                    >
                      View Details <ExternalLink className="w-3 h-3" />
                    </Link>
                  ) : (
                    <span />
                  )}

                  {!item.read && (
                    <button
                      onClick={() => handleMarkAsRead(item.id)}
                      className="text-[11px] text-slate-500 hover:text-slate-800 font-medium"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
