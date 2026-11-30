import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings,
  Mail,
  Bell,
  Smartphone,
  Calendar,
  Wrench,
  DollarSign,
  Award,
  ArrowLeft,
  RotateCw,
  CheckCircle2,
} from 'lucide-react';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from '../api/notificationApi';

export default function NotificationPreferences() {
  const navigate = useNavigate();
  const [prefs, setPrefs] = useState({
    emailNotifications: true,
    inAppNotifications: true,
    pushNotifications: false,
    bookingReminders: true,
    maintenanceAlerts: true,
    billingAlerts: true,
    calibrationAlerts: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPrefs();
  }, []);

  const fetchPrefs = async () => {
    try {
      setLoading(true);
      const data = await getNotificationPreferences();
      if (data) {
        setPrefs({
          emailNotifications: data.emailNotifications ?? true,
          inAppNotifications: data.inAppNotifications ?? true,
          pushNotifications: data.pushNotifications ?? false,
          bookingReminders: data.bookingReminders ?? true,
          maintenanceAlerts: data.maintenanceAlerts ?? true,
          billingAlerts: data.billingAlerts ?? true,
          calibrationAlerts: data.calibrationAlerts ?? true,
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load preferences.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
    setSavedSuccess(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await updateNotificationPreferences(prefs);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const renderToggle = (key, title, description, icon) => {
    const isChecked = Boolean(prefs[key]);
    return (
      <div
        key={key}
        onClick={() => handleToggle(key)}
        className="flex items-center justify-between p-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm cursor-pointer hover:border-teal-300 transition"
      >
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-teal-600">
            {icon}
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-800">{title}</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">{description}</p>
          </div>
        </div>

        <button
          type="button"
          className={`w-11 h-6 flex items-center rounded-full p-1 transition duration-200 ease-in-out ${
            isChecked ? 'bg-teal-600' : 'bg-slate-200'
          }`}
        >
          <div
            className={`bg-white w-4 h-4 rounded-full shadow-md transform transition duration-200 ease-in-out ${
              isChecked ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/notifications')}
            className="p-2 hover:bg-slate-200 rounded-xl transition text-slate-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Settings className="w-6 h-6 text-teal-600" /> Notification Preferences
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose how and when you want to receive alerts from the platform.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center items-center">
          <RotateCw className="w-8 h-8 text-teal-600 animate-spin" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
              {error}
            </div>
          )}

          {savedSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Preferences saved successfully!</span>
            </div>
          )}

          {/* Delivery Channels */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Delivery Channels
            </h2>
            {renderToggle(
              'emailNotifications',
              'Email Notifications',
              'Receive alerts directly in your registered inbox',
              <Mail className="w-4 h-4" />
            )}
            {renderToggle(
              'inAppNotifications',
              'In-App Notification Center',
              'Display notification badge and dropdown in top navbar',
              <Bell className="w-4 h-4" />
            )}
            {renderToggle(
              'pushNotifications',
              'Push / Mobile Device Alerts',
              'Send notifications to registered push tokens',
              <Smartphone className="w-4 h-4" />
            )}
          </div>

          {/* Notification Topics */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Alert Subscriptions &amp; Categories
            </h2>
            {renderToggle(
              'bookingReminders',
              'Reservation Reminders (60 min prior)',
              'Advance reminders before your scheduled lab sessions begin',
              <Calendar className="w-4 h-4" />
            )}
            {renderToggle(
              'maintenanceAlerts',
              'Work Order & Maintenance Notices',
              'Updates regarding service dispatches and downtime',
              <Wrench className="w-4 h-4" />
            )}
            {renderToggle(
              'billingAlerts',
              'Invoices & Spending Thresholds',
              'Alerts on new invoices and departmental budget warnings',
              <DollarSign className="w-4 h-4" />
            )}
            {renderToggle(
              'calibrationAlerts',
              'Equipment Calibration Due Warnings',
              'Alerts when instrument compliance certificates approach expiration',
              <Award className="w-4 h-4" />
            )}
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm"
            >
              {saving && <RotateCw className="w-3.5 h-3.5 animate-spin" />} Save Preferences
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
