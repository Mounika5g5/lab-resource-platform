import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Wrench,
  Calendar,
  Clock,
  User,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  DollarSign,
  PlusCircle,
  FileText,
  AlertCircle,
  RotateCw,
  ExternalLink,
} from 'lucide-react';
import {
  getWorkOrder,
  getStartPreview,
  startWorkOrder,
  assignTechnician,
  extendWorkOrder,
  completeWorkOrder,
  cancelWorkOrder,
  addWorkOrderLog,
} from '../api/maintenanceApi';
import { useAuth } from '../context/AuthContext';
import { canManageMaintenance, isLabTechnician } from '../utils/roleHelper';
import FileUpload from '../components/common/FileUpload';

export default function WorkOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workOrder, setWorkOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals state
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [startPreview, setStartPreview] = useState(null);

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignedTechnicianId, setAssignedTechnicianId] = useState('');

  const [showExtendModal, setShowExtendModal] = useState(false);
  const [extendDate, setExtendDate] = useState('');
  const [extendReason, setExtendReason] = useState('');

  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completeCost, setCompleteCost] = useState('');
  const [completeNotes, setCompleteNotes] = useState('');
  const [completeCertFile, setCompleteCertFile] = useState(null);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // Service Log Form
  const [newLogNote, setNewLogNote] = useState('');
  const [newLogHours, setNewLogHours] = useState('');
  const [submittingLog, setSubmittingLog] = useState(false);

  useEffect(() => {
    fetchWorkOrder();
  }, [id]);

  const fetchWorkOrder = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getWorkOrder(id);
      setWorkOrder(data);
    } catch (err) {
      setError(err.message || 'Failed to load work order details.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenStartPreview = async () => {
    try {
      setActionLoading(true);
      const preview = await getStartPreview(id);
      setStartPreview(preview);
      setShowPreviewModal(true);
    } catch (err) {
      alert(err.message || 'Failed to load start preview.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmStart = async () => {
    try {
      setActionLoading(true);
      await startWorkOrder(id);
      setShowPreviewModal(false);
      fetchWorkOrder();
    } catch (err) {
      alert(err.message || 'Failed to start work order.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignedTechnicianId) return;
    try {
      setActionLoading(true);
      await assignTechnician(id, { technicianId: Number(assignedTechnicianId) });
      setShowAssignModal(false);
      fetchWorkOrder();
    } catch (err) {
      alert(err.message || 'Failed to assign technician.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExtend = async (e) => {
    e.preventDefault();
    if (!extendDate) return;
    try {
      setActionLoading(true);
      await extendWorkOrder(id, {
        extendedDate: extendDate,
        reason: extendReason,
      });
      setShowExtendModal(false);
      fetchWorkOrder();
    } catch (err) {
      alert(err.message || 'Failed to extend date.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await completeWorkOrder(id, {
        actualCost: completeCost ? parseFloat(completeCost) : null,
        resolutionNotes: completeNotes,
        completionCertificatePath: completeCertFile?.storedFileName || null,
      });
      setShowCompleteModal(false);
      fetchWorkOrder();
    } catch (err) {
      alert(err.message || 'Failed to complete work order.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await cancelWorkOrder(id, { reason: cancelReason });
      setShowCancelModal(false);
      fetchWorkOrder();
    } catch (err) {
      alert(err.message || 'Failed to cancel work order.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddLog = async (e) => {
    e.preventDefault();
    if (!newLogNote.trim()) return;
    try {
      setSubmittingLog(true);
      await addWorkOrderLog(id, {
        notes: newLogNote,
        hoursLogged: newLogHours ? parseFloat(newLogHours) : null,
      });
      setNewLogNote('');
      setNewLogHours('');
      fetchWorkOrder();
    } catch (err) {
      alert(err.message || 'Failed to record service log entry.');
    } finally {
      setSubmittingLog(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      OPEN: 'bg-amber-100 text-amber-800 border-amber-200',
      IN_PROGRESS: 'bg-blue-100 text-blue-800 border-blue-200',
      COMPLETED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      CANCELLED: 'bg-slate-100 text-slate-700 border-slate-200',
    };
    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-bold border ${map[status] || 'bg-slate-100 text-slate-800'}`}
      >
        {status}
      </span>
    );
  };

  const getPriorityBadge = (priority) => {
    const map = {
      CRITICAL: 'bg-rose-100 text-rose-800 border-rose-200',
      HIGH: 'bg-orange-100 text-orange-800 border-orange-200',
      MEDIUM: 'bg-amber-100 text-amber-800 border-amber-200',
      LOW: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    };
    return (
      <span
        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[priority] || 'bg-slate-100'}`}
      >
        {priority}
      </span>
    );
  };

  const isManagerOrAdmin = canManageMaintenance(user);
  const isAssigned = isLabTechnician(user) && workOrder?.assignedTechnician?.id === user?.id;
  const canOperate = isManagerOrAdmin || isAssigned;

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 flex justify-center items-center">
        <RotateCw className="w-8 h-8 text-teal-600 animate-spin" />
      </div>
    );
  }

  if (error || !workOrder) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800">
          <p className="font-semibold">{error || 'Work order not found.'}</p>
          <Link
            to="/work-orders"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-rose-700 hover:text-rose-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Work Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/work-orders')}
            className="p-2 hover:bg-slate-200 rounded-xl transition text-slate-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {workOrder.orderNumber}
              </h1>
              {getStatusBadge(workOrder.status)}
              {getPriorityBadge(workOrder.priority)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Created on {new Date(workOrder.createdAt).toLocaleString()} • Type:{' '}
              <span className="font-semibold text-slate-700">{workOrder.orderType}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons based on status */}
        {canOperate && (
          <div className="flex flex-wrap items-center gap-2">
            {workOrder.status === 'OPEN' && (
              <button
                onClick={handleOpenStartPreview}
                disabled={actionLoading}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
              >
                <Wrench className="w-4 h-4" /> Start Work Order
              </button>
            )}

            {isManagerOrAdmin && workOrder.status !== 'COMPLETED' && workOrder.status !== 'CANCELLED' && (
              <button
                onClick={() => setShowAssignModal(true)}
                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <User className="w-4 h-4" /> {workOrder.assignedTechnician ? 'Reassign' : 'Assign'}
              </button>
            )}

            {workOrder.status === 'IN_PROGRESS' && (
              <>
                <button
                  onClick={() => setShowExtendModal(true)}
                  className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Calendar className="w-4 h-4" /> Extend Date
                </button>
                <button
                  onClick={() => setShowCompleteModal(true)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Complete Work Order
                </button>
              </>
            )}

            {isManagerOrAdmin && workOrder.status !== 'COMPLETED' && workOrder.status !== 'CANCELLED' && (
              <button
                onClick={() => setShowCancelModal(true)}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <XCircle className="w-4 h-4" /> Cancel
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Core Info & Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Work Order Description & Equipment */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Issue & Resolution Details
            </h2>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-sm text-slate-700 leading-relaxed">
              {workOrder.description || 'No description provided.'}
            </div>

            {workOrder.resolutionNotes && (
              <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 text-sm text-emerald-950 space-y-1">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                  Resolution Notes
                </span>
                <p>{workOrder.resolutionNotes}</p>
              </div>
            )}

            {workOrder.completionCertificatePath && (
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                <div className="flex items-center gap-2 text-slate-700 font-medium">
                  <FileText className="w-4 h-4 text-teal-600" />
                  <span>Completion Certificate Attached</span>
                </div>
                <span className="text-slate-500 font-mono text-[11px]">
                  {workOrder.completionCertificatePath}
                </span>
              </div>
            )}
          </div>

          {/* Service Log Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-teal-600" /> Service Logs & Activity
              </h2>
              <span className="text-xs text-slate-400">
                {workOrder.serviceLogs?.length || 0} entries
              </span>
            </div>

            {/* Timeline */}
            <div className="space-y-4">
              {workOrder.serviceLogs && workOrder.serviceLogs.length > 0 ? (
                workOrder.serviceLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 bg-slate-50/70 border border-slate-200/70 rounded-xl space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="font-bold text-slate-800">
                        {log.authorName || 'Technician'}
                      </span>
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-slate-700 text-sm leading-relaxed">{log.notes}</p>
                    {log.hoursLogged && (
                      <div className="text-[11px] font-semibold text-teal-700">
                        ⏱ Time logged: {log.hoursLogged} hours
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No service logs recorded yet.
                </p>
              )}
            </div>

            {/* Add Service Log Entry */}
            {canOperate && workOrder.status === 'IN_PROGRESS' && (
              <form onSubmit={handleAddLog} className="pt-4 border-t border-slate-100 space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Add New Service Log Entry
                </label>
                <textarea
                  rows={3}
                  value={newLogNote}
                  onChange={(e) => setNewLogNote(e.target.value)}
                  placeholder="Detail work performed, parts replaced, or diagnostic observations..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                  required
                />
                <div className="flex items-center justify-between gap-4">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="Hours spent (optional)"
                    value={newLogHours}
                    onChange={(e) => setNewLogHours(e.target.value)}
                    className="w-48 text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="submit"
                    disabled={submittingLog || !newLogNote.trim()}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Submit Log
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Metadata & Details */}
        <div className="space-y-6">
          {/* Equipment Info Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Target Equipment
            </h3>
            <div className="space-y-1">
              <Link
                to={`/equipment/${workOrder.equipment?.id}`}
                className="font-bold text-slate-900 hover:text-teal-600 transition flex items-center gap-1"
              >
                {workOrder.equipment?.name} <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </Link>
              <p className="text-xs text-slate-500 font-mono">
                Code: {workOrder.equipment?.code || 'N/A'}
              </p>
              <p className="text-xs text-slate-500">
                Category: {workOrder.equipment?.category || 'General'}
              </p>
              <p className="text-xs text-slate-500">
                Department: {workOrder.equipment?.departmentName || 'N/A'}
              </p>
            </div>
          </div>

          {/* Assigned Technician Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Assigned Personnel
            </h3>
            {workOrder.assignedTechnician ? (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 font-bold flex items-center justify-center text-sm">
                  {workOrder.assignedTechnician.name?.[0] || 'T'}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    {workOrder.assignedTechnician.name}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {workOrder.assignedTechnician.email}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 font-medium">
                No technician currently assigned
              </p>
            )}
          </div>

          {/* Schedule & Downtime Metrics */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Schedule & Financials
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Scheduled Date</span>
                <span className="font-semibold text-slate-800">
                  {workOrder.scheduledDate
                    ? new Date(workOrder.scheduledDate).toLocaleDateString()
                    : 'Not Scheduled'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Actual Start</span>
                <span className="font-semibold text-slate-800">
                  {workOrder.actualStartDate
                    ? new Date(workOrder.actualStartDate).toLocaleString()
                    : '—'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Actual Completion</span>
                <span className="font-semibold text-slate-800">
                  {workOrder.actualCompletionDate
                    ? new Date(workOrder.actualCompletionDate).toLocaleString()
                    : '—'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Downtime Duration</span>
                <span className="font-bold text-teal-700">
                  {workOrder.downtimeHours != null
                    ? `${workOrder.downtimeHours.toFixed(1)} hrs`
                    : '—'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Estimated Cost</span>
                <span className="font-semibold text-slate-800">
                  ${workOrder.estimatedCost?.toFixed(2) || '0.00'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500">Actual Cost</span>
                <span className="font-bold text-slate-900">
                  ${workOrder.actualCost?.toFixed(2) || '0.00'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: Start Preview Modal */}
      {showPreviewModal && startPreview && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <AlertTriangle className="w-6 h-6 flex-shrink-0" />
              <h3 className="text-base font-bold text-slate-900">
                Confirm Work Order Execution
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Starting this work order will transition the target equipment to{' '}
              <span className="font-bold text-rose-600">UNDER_MAINTENANCE</span> status.
            </p>

            <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
              <div className="font-bold">Impact Summary:</div>
              <p>
                {startPreview.affectedBookingsCount || 0} active/upcoming reservation(s) will be
                automatically cancelled and affected researchers will receive immediate notification.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirmStart}
                disabled={actionLoading}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2"
              >
                {actionLoading && <RotateCw className="w-3.5 h-3.5 animate-spin" />} Confirm & Start
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Assign Technician */}
      {showAssignModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Assign Technician</h3>
            <form onSubmit={handleAssign} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Technician User ID
                </label>
                <input
                  type="number"
                  required
                  placeholder="Enter User ID of technician"
                  value={assignedTechnicianId}
                  onChange={(e) => setAssignedTechnicianId(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Save Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Extend Work Order */}
      {showExtendModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Extend Scheduled Date</h3>
            <form onSubmit={handleExtend} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Target Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={extendDate}
                  onChange={(e) => setExtendDate(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Extension
                </label>
                <textarea
                  rows={3}
                  required
                  value={extendReason}
                  onChange={(e) => setExtendReason(e.target.value)}
                  placeholder="e.g. Waiting for replacement parts from vendor"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExtendModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Confirm Extension
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Complete Work Order */}
      {showCompleteModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Complete Work Order</h3>
            <p className="text-xs text-slate-500">
              Target equipment will be restored to{' '}
              <span className="font-bold text-emerald-600">AVAILABLE</span> status.
            </p>
            <form onSubmit={handleComplete} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Actual Total Cost ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={completeCost}
                  onChange={(e) => setCompleteCost(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Resolution Notes
                </label>
                <textarea
                  rows={3}
                  required
                  value={completeNotes}
                  onChange={(e) => setCompleteNotes(e.target.value)}
                  placeholder="Describe testing performed, corrective actions, and equipment operational verification"
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <FileUpload
                  label="Upload Completion Certificate or Service Report"
                  onUploadSuccess={(file) => setCompleteCertFile(file)}
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCompleteModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Mark as Completed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Cancel Work Order */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Cancel Work Order</h3>
            <form onSubmit={handleCancel} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cancellation Reason
                </label>
                <textarea
                  rows={3}
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Explain why this work order is being cancelled..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Go Back
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition"
                >
                  Confirm Cancellation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
