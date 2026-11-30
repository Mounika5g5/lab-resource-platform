import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getWorkOrders,
  createWorkOrder,
  getStartPreview,
  startWorkOrder,
  assignTechnician,
  completeWorkOrder,
  cancelWorkOrder
} from '../api/maintenanceApi';
import api from '../api/client';
import { canManageMaintenance, isLabTechnician } from '../utils/roleHelper';
import {
  ClipboardList,
  Plus,
  Play,
  UserCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Filter,
  Eye,
  Loader2,
  Calendar,
  DollarSign,
  FileCheck,
  ChevronRight
} from 'lucide-react';
import FileUpload from '../components/common/FileUpload';

export default function WorkOrders() {
  const { user } = useAuth();
  const isManager = canManageMaintenance(user);
  const isTech = isLabTechnician(user);

  const [workOrders, setWorkOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const [selectedWo, setSelectedWo] = useState(null);
  const [startPreview, setStartPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Data helpers
  const [equipmentList, setEquipmentList] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    equipmentId: '',
    type: 'CORRECTIVE',
    priority: 'MEDIUM',
    assignedTechnicianId: '',
    scheduledDate: '',
    expectedEndDate: '',
    description: ''
  });
  const [assignTechId, setAssignTechId] = useState('');
  const [completeForm, setCompleteForm] = useState({ resolutionNotes: '', cost: '', certificateUrl: '' });
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    fetchWorkOrders();
    fetchEquipment();
    if (isManager) fetchTechnicians();
  }, [statusFilter, typeFilter, priorityFilter]);

  const fetchWorkOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const res = await getWorkOrders(params);
      const list = res?.content || res?.data || (Array.isArray(res) ? res : []);
      setWorkOrders(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || 'Failed to load work orders.');
      setWorkOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchEquipment = async () => {
    try {
      const res = await api.get('/equipment');
      const list = res?.data || res?.content || (Array.isArray(res) ? res : []);
      setEquipmentList(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error(e);
      setEquipmentList([]);
    }
  };

  const fetchTechnicians = async () => {
    try {
      const res = await api.get('/technicians/workload');
      const list = res?.data || res?.content || (Array.isArray(res) ? res : []);
      setTechnicians(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error(e);
      setTechnicians([]);
    }
  };

  const handleOpenCreate = () => {
    setCreateForm({
      equipmentId: '',
      type: 'CORRECTIVE',
      priority: 'MEDIUM',
      assignedTechnicianId: '',
      scheduledDate: '',
      expectedEndDate: '',
      description: ''
    });
    setShowCreateModal(true);
  };

  const handleCreateWorkOrder = async (e) => {
    e.preventDefault();
    if (!createForm.equipmentId || !createForm.type) {
      alert('Equipment and Type are required.');
      return;
    }
    setSubmitting(true);
    try {
      await createWorkOrder(createForm);
      setShowCreateModal(false);
      fetchWorkOrders();
    } catch (err) {
      alert(err.message || 'Failed to create work order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenStart = async (wo) => {
    setSelectedWo(wo);
    setShowStartModal(true);
    setPreviewLoading(true);
    try {
      const preview = await getStartPreview(wo.id);
      setStartPreview(preview);
    } catch (e) {
      console.error(e);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleConfirmStart = async () => {
    setSubmitting(true);
    try {
      await startWorkOrder(selectedWo.id);
      setShowStartModal(false);
      fetchWorkOrders();
    } catch (err) {
      alert(err.message || 'Failed to start work order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenAssign = (wo) => {
    setSelectedWo(wo);
    setAssignTechId(wo.assignedTechnicianId || '');
    setShowAssignModal(true);
  };

  const handleConfirmAssign = async (e) => {
    e.preventDefault();
    if (!assignTechId) {
      alert('Please select a technician.');
      return;
    }
    setSubmitting(true);
    try {
      await assignTechnician(selectedWo.id, { technicianId: assignTechId });
      setShowAssignModal(false);
      fetchWorkOrders();
    } catch (err) {
      alert(err.message || 'Failed to assign technician.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenComplete = (wo) => {
    setSelectedWo(wo);
    setCompleteForm({ resolutionNotes: '', cost: '', certificateUrl: '' });
    setShowCompleteModal(true);
  };

  const handleConfirmComplete = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await completeWorkOrder(selectedWo.id, {
        resolutionNotes: completeForm.resolutionNotes,
        cost: completeForm.cost ? parseFloat(completeForm.cost) : 0,
        certificateUrl: completeForm.certificateUrl
      });
      setShowCompleteModal(false);
      fetchWorkOrders();
    } catch (err) {
      alert(err.message || 'Failed to complete work order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenCancel = (wo) => {
    setSelectedWo(wo);
    setCancelReason('');
    setShowCancelModal(true);
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      alert('Cancellation reason is required.');
      return;
    }
    setSubmitting(true);
    try {
      await cancelWorkOrder(selectedWo.id, { cancellationReason: cancelReason });
      setShowCancelModal(false);
      fetchWorkOrders();
    } catch (err) {
      alert(err.message || 'Failed to cancel work order.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'OPEN':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">Open</span>;
      case 'ASSIGNED':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">Assigned</span>;
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 animate-pulse">In Progress</span>;
      case 'COMPLETED':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Completed</span>;
      case 'CANCELLED':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">Cancelled</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'PREVENTIVE':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">Preventive (PM)</span>;
      case 'CORRECTIVE':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">Corrective</span>;
      case 'CALIBRATION':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">Calibration</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700">{type}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-5 border-b border-slate-200">
        <div className="flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-700 to-blue-500 flex items-center justify-center text-white shadow-sm">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Work Orders</h1>
            <p className="text-xs text-slate-500">Manage corrective maintenance, scheduled PMs, downtime, and technical repairs.</p>
          </div>
        </div>

        {isManager && (
          <div className="mt-4 md:mt-0 flex items-center space-x-3">
            <button
              onClick={handleOpenCreate}
              className="flex items-center space-x-1.5 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              <span>Create Work Order</span>
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 bg-slate-50 p-3 rounded-2xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-1.5 text-xs text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            <span className="font-medium">Filter by:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
          >
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
          >
            <option value="">All Types</option>
            <option value="CORRECTIVE">Corrective</option>
            <option value="PREVENTIVE">Preventive</option>
            <option value="CALIBRATION">Calibration</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing {workOrders.length} work orders
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          <p className="text-xs">Loading work orders...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
          {error}
        </div>
      ) : workOrders.length === 0 ? (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-800">No work orders match the criteria</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your filters or create a new work order.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {workOrders.map((wo) => (
            <div
              key={wo.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-0.5 rounded">
                    {wo.workOrderNumber}
                  </span>
                  {getTypeBadge(wo.type)}
                  {getStatusBadge(wo.status)}
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {wo.priority} PRIORITY
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {wo.equipmentName} ({wo.equipmentModel || 'General'})
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {wo.resolutionNotes || wo.maintenanceRequestTitle || 'Service order created for lab maintenance'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-500 pt-1">
                  <div>
                    <span className="text-slate-600">Location:</span>{' '}
                    <span className="text-slate-700 font-medium">{wo.location || 'Lab'}</span>
                  </div>
                  <div>
                    <span className="text-slate-600">Technician:</span>{' '}
                    <span className="text-slate-700 font-medium">
                      {wo.assignedTechnicianName ? wo.assignedTechnicianName : 'Unassigned'}
                    </span>
                  </div>
                  {wo.downtimeMinutes > 0 && (
                    <div>
                      <span className="text-slate-600">Downtime:</span>{' '}
                      <span className="text-rose-600 font-bold">{wo.downtimeMinutes} mins</span>
                    </div>
                  )}
                  {wo.cost > 0 && (
                    <div>
                      <span className="text-slate-600">Cost:</span>{' '}
                      <span className="text-emerald-700 font-bold">${wo.cost}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                {/* Start preview / start */}
                {(wo.status === 'OPEN' || wo.status === 'ASSIGNED') && (isManager || isTech) && (
                  <button
                    onClick={() => handleOpenStart(wo)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Work</span>
                  </button>
                )}

                {/* Assign */}
                {isManager && (wo.status === 'OPEN' || wo.status === 'ASSIGNED') && (
                  <button
                    onClick={() => handleOpenAssign(wo)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold transition border border-blue-200"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Assign</span>
                  </button>
                )}

                {/* Complete */}
                {wo.status === 'IN_PROGRESS' && (isManager || isTech) && (
                  <button
                    onClick={() => handleOpenComplete(wo)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Complete</span>
                  </button>
                )}

                {/* Cancel */}
                {isManager && (wo.status === 'OPEN' || wo.status === 'ASSIGNED' || wo.status === 'IN_PROGRESS') && (
                  <button
                    onClick={() => handleOpenCancel(wo)}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold transition border border-rose-200"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                )}

                <Link
                  to={`/work-orders/${wo.id}`}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Start Preview Modal */}
      {showStartModal && selectedWo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Start Work Order &amp; Place Under Maintenance</h2>
            <p className="text-xs text-slate-500 mb-4">
              Starting <b>{selectedWo.workOrderNumber}</b> will transition equipment <b>{selectedWo.equipmentName}</b> to <span className="font-semibold text-amber-700">UNDER_MAINTENANCE</span>.
            </p>

            {previewLoading ? (
              <div className="py-8 flex flex-col items-center justify-center space-y-2 text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
                <span className="text-xs">Checking for overlapping reservations...</span>
              </div>
            ) : startPreview && startPreview.overlappingBookingsCount > 0 ? (
              <div className="mb-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-2 text-xs text-amber-800 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Warning: Overlapping Bookings Found!</span>
                    <p className="mt-0.5">
                      Starting this maintenance will automatically <b>cancel {startPreview.overlappingBookingsCount} active reservation(s)</b> and notify the affected researchers.
                    </p>
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
                  {startPreview.affectedBookings.map((b) => (
                    <div key={b.bookingId} className="p-2.5 flex items-center justify-between bg-slate-50/50">
                      <div>
                        <span className="font-semibold text-slate-800">{b.userName}</span>
                        <span className="text-slate-500 block text-[11px]">{b.userEmail}</span>
                      </div>
                      <div className="text-right text-[11px] text-slate-600">
                        <span>{new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center space-x-2 text-xs text-emerald-800 mb-4">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>No overlapping bookings detected. Equipment can be placed offline safely.</span>
              </div>
            )}

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowStartModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmStart}
                disabled={submitting}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50 flex items-center space-x-1.5"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm &amp; Place Offline</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Technician Modal */}
      {showAssignModal && selectedWo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Assign Work Order</h2>
            <p className="text-xs text-slate-500 mb-4">Assign <b>{selectedWo.workOrderNumber}</b> to a qualified technician.</p>

            <form onSubmit={handleConfirmAssign} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Technician *</label>
                <select
                  required
                  value={assignTechId}
                  onChange={(e) => setAssignTechId(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">Select a technician...</option>
                  {(Array.isArray(technicians) ? technicians : []).map((t) => (
                    <option key={t.technicianId} value={t.technicianId}>
                      {t.name} ({t.departmentName}) • {t.assignedCount} Active Tasks
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Assignment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete Modal */}
      {showCompleteModal && selectedWo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Complete Work Order</h2>
            <p className="text-xs text-slate-500 mb-4">
              Closing <b>{selectedWo.workOrderNumber}</b> will compute downtime and restore equipment to <span className="font-semibold text-emerald-700">AVAILABLE</span>.
            </p>

            <form onSubmit={handleConfirmComplete} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Resolution Summary *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe parts replaced, tests run, calibration performed, and resolution outcome..."
                  value={completeForm.resolutionNotes}
                  onChange={(e) => setCompleteForm({ ...completeForm, resolutionNotes: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Total Repair / Service Cost ($)</label>
                <div className="relative">
                  <DollarSign className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={completeForm.cost}
                    onChange={(e) => setCompleteForm({ ...completeForm, cost: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              {selectedWo.type === 'CALIBRATION' && (
                <div>
                  <FileUpload
                    label="Attach Calibration Certificate / Report"
                    onUploadSuccess={(res) => setCompleteForm({ ...completeForm, certificateUrl: res?.fileUrl || '' })}
                  />
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Complete &amp; Restore Equipment</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && selectedWo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Cancel Work Order</h2>
            <p className="text-xs text-slate-500 mb-4">Provide a cancellation rationale for <b>{selectedWo.workOrderNumber}</b>.</p>

            <form onSubmit={handleConfirmCancel} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Cancellation Reason *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Explain why this work order is being terminated..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Cancellation</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Work Order Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Create Maintenance Work Order</h2>
            <p className="text-xs text-slate-500 mb-4">Initiate technical maintenance, preventive service, or calibration.</p>

            <form onSubmit={handleCreateWorkOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Equipment *</label>
                <select
                  required
                  value={createForm.equipmentId}
                  onChange={(e) => setCreateForm({ ...createForm, equipmentId: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">Select an instrument...</option>
                  {(Array.isArray(equipmentList) ? equipmentList : []).map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.name} ({eq.assetTag}) - {eq.locationRoom || 'Lab'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Work Order Type *</label>
                  <select
                    value={createForm.type}
                    onChange={(e) => setCreateForm({ ...createForm, type: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="CORRECTIVE">Corrective Repair</option>
                    <option value="PREVENTIVE">Preventive Maintenance</option>
                    <option value="CALIBRATION">Calibration</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Priority</label>
                  <select
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Assign Technician (Optional)</label>
                <select
                  value={createForm.assignedTechnicianId}
                  onChange={(e) => setCreateForm({ ...createForm, assignedTechnicianId: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">Leave unassigned (Open)</option>
                  {(Array.isArray(technicians) ? technicians : []).map((t) => (
                    <option key={t.technicianId} value={t.technicianId}>
                      {t.name} ({t.assignedCount} active tasks)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Scheduled Start</label>
                  <input
                    type="datetime-local"
                    value={createForm.scheduledDate}
                    onChange={(e) => setCreateForm({ ...createForm, scheduledDate: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Expected End Date</label>
                  <input
                    type="datetime-local"
                    value={createForm.expectedEndDate}
                    onChange={(e) => setCreateForm({ ...createForm, expectedEndDate: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Task Scope / Description</label>
                <textarea
                  rows={2}
                  placeholder="Scope of work, special tools required, vendor contact if applicable..."
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Create Work Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
