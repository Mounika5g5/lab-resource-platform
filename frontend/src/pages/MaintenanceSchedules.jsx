import React, { useState, useEffect } from 'react';
import {
  CalendarClock,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  RotateCw,
  Power,
  Trash2,
} from 'lucide-react';
import {
  getPreventiveSchedules,
  createPreventiveSchedule,
  updatePreventiveSchedule,
  deletePreventiveSchedule,
} from '../api/maintenanceApi';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { canManageMaintenance } from '../utils/roleHelper';

export default function MaintenanceSchedules() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [equipmentList, setEquipmentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    equipmentId: '',
    frequencyDays: 30,
    description: '',
    nextDueDate: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchSchedules();
    fetchEquipment();
  }, [statusFilter]);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const data = await getPreventiveSchedules(params);
      setSchedules(data?.content || (Array.isArray(data) ? data : []));
    } catch (err) {
      setError(err.message || 'Failed to load preventive schedules.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEquipment = async () => {
    try {
      const res = await api.get('/equipment', { params: { size: 100 } });
      const list = res?.data || res?.content || (Array.isArray(res) ? res : []);
      setEquipmentList(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load equipment list', err);
      setEquipmentList([]);
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    if (!formData.equipmentId || !formData.nextDueDate) return;
    try {
      setSubmitting(true);
      await createPreventiveSchedule({
        equipmentId: Number(formData.equipmentId),
        repeatPeriodDays: Number(formData.frequencyDays),
        frequencyDays: Number(formData.frequencyDays),
        description: formData.description,
        nextDueDate: formData.nextDueDate,
      });
      setShowCreateModal(false);
      setFormData({
        equipmentId: '',
        frequencyDays: 30,
        description: '',
        nextDueDate: '',
      });
      fetchSchedules();
    } catch (err) {
      alert(err.message || 'Failed to schedule preventive maintenance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (schedule) => {
    try {
      await updatePreventiveSchedule(schedule.id, {
        active: !schedule.active,
        equipmentId: schedule.equipmentId,
        repeatPeriodDays: schedule.repeatPeriodDays || schedule.frequencyDays || 30,
        frequencyDays: schedule.repeatPeriodDays || schedule.frequencyDays || 30,
        description: schedule.description,
        nextDueDate: schedule.nextDueDate,
      });
      fetchSchedules();
    } catch (err) {
      alert(err.message || 'Failed to update schedule status.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this preventive maintenance schedule?')) return;
    try {
      await deletePreventiveSchedule(id);
      fetchSchedules();
    } catch (err) {
      alert(err.message || 'Failed to delete schedule.');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'OVERDUE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertTriangle className="w-3 h-3" /> Overdue
          </span>
        );
      case 'DUE_SOON':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3" /> Due Soon
          </span>
        );
      case 'OK':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> OK
          </span>
        );
    }
  };

  const isManager = canManageMaintenance(user);

  const filtered = schedules.filter((s) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      s.equipmentName?.toLowerCase().includes(q) ||
      s.equipmentCode?.toLowerCase().includes(q) ||
      s.description?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <CalendarClock className="w-7 h-7 text-teal-600" /> Preventive Maintenance Schedules
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Automate recurring maintenance cycles, track due dates, and prevent equipment downtime.
          </p>
        </div>
        {isManager && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 self-start"
          >
            <Plus className="w-4 h-4" /> Add PM Schedule
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by equipment name, code, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 text-xs rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="">All Statuses</option>
            <option value="OVERDUE">Overdue Only</option>
            <option value="DUE_SOON">Due Soon (within 7 days)</option>
            <option value="OK">OK</option>
          </select>
        </div>
      </div>

      {/* Content Table */}
      {loading ? (
        <div className="py-20 flex justify-center items-center">
          <RotateCw className="w-8 h-8 text-teal-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No preventive maintenance schedules found matching your criteria.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-6 py-3.5">Equipment</th>
                <th className="px-6 py-3.5">Interval</th>
                <th className="px-6 py-3.5">Last Performed</th>
                <th className="px-6 py-3.5">Next Due Date</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Active</th>
                {isManager && <th className="px-6 py-3.5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{item.equipmentName}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{item.equipmentModel || item.equipmentCode || item.location}</div>
                    {item.description && (
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                        {item.description}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800">
                    Every {item.repeatPeriodDays ?? item.frequencyDays} days
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {item.lastCompletedDate
                      ? new Date(item.lastCompletedDate).toLocaleDateString()
                      : 'Never'}
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-bold text-slate-900">
                      {item.nextDueDate ? new Date(item.nextDueDate).toLocaleDateString() : 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4">{getStatusBadge(item.status)}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}
                    >
                      {item.active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </td>
                  {isManager && (
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggleActive(item)}
                        title={item.active ? 'Pause Schedule' : 'Activate Schedule'}
                        className={`p-1.5 rounded-lg border transition ${
                          item.active
                            ? 'text-amber-600 hover:bg-amber-50 border-amber-200'
                            : 'text-emerald-600 hover:bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        title="Delete Schedule"
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: Create Schedule */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Create Preventive Maintenance Schedule
            </h3>
            <form onSubmit={handleCreateSchedule} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Equipment
                </label>
                <select
                  required
                  value={formData.equipmentId}
                  onChange={(e) => setFormData({ ...formData, equipmentId: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- Choose Equipment --</option>
                  {(Array.isArray(equipmentList) ? equipmentList : []).map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.name} ({eq.code || eq.assetTag})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Frequency Interval (Days)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.frequencyDays}
                  onChange={(e) => setFormData({ ...formData, frequencyDays: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Next Due Date
                </label>
                <input
                  type="date"
                  required
                  value={formData.nextDueDate}
                  onChange={(e) => setFormData({ ...formData, nextDueDate: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Service Checklist / Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. Inspect laser mirrors, recalibrate sensor diodes, clean intake filters"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  {submitting && <RotateCw className="w-3.5 h-3.5 animate-spin" />} Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
