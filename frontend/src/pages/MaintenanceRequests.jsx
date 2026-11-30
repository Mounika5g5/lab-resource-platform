import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getMyMaintenanceRequests,
  getMaintenanceQueue,
  submitMaintenanceRequest,
  approveMaintenanceRequest,
  rejectMaintenanceRequest
} from '../api/maintenanceApi';
import api from '../api/client';
import { canManageMaintenance } from '../utils/roleHelper';
import {
  Wrench,
  Plus,
  AlertTriangle,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Filter,
  Check,
  X,
  Loader2,
  Calendar,
  Building
} from 'lucide-react';

export default function MaintenanceRequests() {
  const { user } = useAuth();
  const isManager = canManageMaintenance(user);

  const [activeTab, setActiveTab] = useState(isManager ? 'queue' : 'my');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Form states
  const [equipmentList, setEquipmentList] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [submitForm, setSubmitForm] = useState({ equipmentId: '', title: '', description: '', priority: 'MEDIUM' });
  const [approveForm, setApproveForm] = useState({ assignedTechnicianId: '', priority: 'MEDIUM', scheduledDate: '', expectedEndDate: '', notes: '' });
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchRequests();
    fetchEquipment();
    if (isManager) fetchTechnicians();
  }, [activeTab, statusFilter]);

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const res = (activeTab === 'queue' && isManager)
        ? await getMaintenanceQueue(params)
        : await getMyMaintenanceRequests(params);
      const list = res?.content || res?.data || (Array.isArray(res) ? res : []);
      setRequests(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || 'Failed to load maintenance requests.');
      setRequests([]);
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
      console.error('Failed to load equipment list', e);
      setEquipmentList([]);
    }
  };

  const fetchTechnicians = async () => {
    try {
      const res = await api.get('/technicians/workload');
      const list = res?.data || res?.content || (Array.isArray(res) ? res : []);
      setTechnicians(Array.isArray(list) ? list : []);
    } catch (e) {
      console.error('Failed to load technicians', e);
      setTechnicians([]);
    }
  };

  const handleOpenSubmit = () => {
    setSubmitForm({ equipmentId: '', title: '', description: '', priority: 'MEDIUM' });
    setShowSubmitModal(true);
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!submitForm.equipmentId || !submitForm.title || !submitForm.description) {
      alert('Please fill out all required fields.');
      return;
    }
    setSubmitting(true);
    try {
      await submitMaintenanceRequest(submitForm);
      setShowSubmitModal(false);
      fetchRequests();
    } catch (err) {
      alert(err.message || 'Error submitting request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenApprove = (req) => {
    setSelectedRequest(req);
    setApproveForm({
      assignedTechnicianId: '',
      priority: req.priority || 'MEDIUM',
      scheduledDate: '',
      expectedEndDate: '',
      notes: ''
    });
    setShowApproveModal(true);
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await approveMaintenanceRequest(selectedRequest.id, approveForm);
      setShowApproveModal(false);
      fetchRequests();
    } catch (err) {
      alert(err.message || 'Error approving request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenReject = (req) => {
    setSelectedRequest(req);
    setRejectRemarks('');
    setShowRejectModal(true);
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectRemarks.trim()) {
      alert('Remarks are required when rejecting a request.');
      return;
    }
    setSubmitting(true);
    try {
      await rejectMaintenanceRequest(selectedRequest.id, { remarks: rejectRemarks });
      setShowRejectModal(false);
      fetchRequests();
    } catch (err) {
      alert(err.message || 'Error rejecting request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800"><Clock className="w-3 h-3 mr-1" /> Pending Review</span>;
      case 'APPROVED':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800"><CheckCircle className="w-3 h-3 mr-1" /> Approved</span>;
      case 'REJECTED':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800"><XCircle className="w-3 h-3 mr-1" /> Rejected</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">{status}</span>;
    }
  };

  const getPriorityBadge = (p) => {
    switch (p) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">HIGH</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">MEDIUM</span>;
      case 'LOW':
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">LOW</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">{p}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-500 flex items-center justify-center text-white shadow-sm">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Maintenance Requests</h1>
              <p className="text-xs text-slate-500">Report equipment defects, request repairs, and monitor corrective service.</p>
            </div>
          </div>
        </div>
        <div className="mt-4 md:mt-0 flex items-center space-x-3">
          <button
            onClick={handleOpenSubmit}
            className="flex items-center space-x-1.5 px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>Report a Problem</span>
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center space-x-2 bg-slate-100 p-1 rounded-xl">
          {isManager && (
            <button
              onClick={() => setActiveTab('queue')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
                activeTab === 'queue' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Approval Queue
            </button>
          )}
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === 'my' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Submitted Requests
          </button>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending Review</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          <p className="text-xs">Loading maintenance requests...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
          {error}
        </div>
      ) : (!Array.isArray(requests) || requests.length === 0) ? (
        <div className="text-center py-16 bg-white border border-slate-200 rounded-2xl shadow-sm">
          <CheckCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-800">No maintenance requests found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {activeTab === 'queue' ? 'All maintenance requests have been processed.' : 'You have not reported any equipment issues yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(Array.isArray(requests) ? requests : []).map((req) => (
            <div
              key={req.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <span className="text-[11px] font-mono font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    REQ-{req.id}
                  </span>
                  <div className="flex items-center space-x-2">
                    {getPriorityBadge(req.priority)}
                    {getStatusBadge(req.status)}
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-900 line-clamp-1 mb-1">
                  {req.title}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                  {req.description}
                </p>

                <div className="space-y-1.5 pt-3 border-t border-slate-100 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Equipment:</span>
                    <span className="font-semibold text-slate-800 truncate max-w-[180px]">{req.equipmentName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Location:</span>
                    <span className="text-slate-700">{req.location || 'General Lab'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Reported By:</span>
                    <span className="text-slate-700">{req.userName}</span>
                  </div>
                  {req.linkedWorkOrderNumber && (
                    <div className="flex items-center justify-between text-teal-700 font-semibold pt-1">
                      <span>Work Order:</span>
                      <a href={`/work-orders/${req.linkedWorkOrderId}`} className="underline hover:text-teal-900">
                        {req.linkedWorkOrderNumber}
                      </a>
                    </div>
                  )}
                  {req.reviewerNotes && (
                    <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-600">
                      <span className="font-semibold block text-slate-700">Review Remarks:</span>
                      {req.reviewerNotes}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              {isManager && activeTab === 'queue' && req.status === 'PENDING' && (
                <div className="flex items-center space-x-2 mt-4 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenApprove(req)}
                    className="flex-1 flex items-center justify-center space-x-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleOpenReject(req)}
                    className="flex-1 flex items-center justify-center space-x-1 py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Submit Problem Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Report Equipment Issue</h2>
            <p className="text-xs text-slate-500 mb-4">Submit a defect report for laboratory instruments to request maintenance.</p>

            <form onSubmit={handleSubmitRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Equipment *</label>
                <select
                  required
                  value={submitForm.equipmentId}
                  onChange={(e) => setSubmitForm({ ...submitForm, equipmentId: e.target.value })}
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Issue Summary *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Laser calibration misaligned, abnormal vibration"
                  value={submitForm.title}
                  onChange={(e) => setSubmitForm({ ...submitForm, title: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Priority</label>
                <select
                  value={submitForm.priority}
                  onChange={(e) => setSubmitForm({ ...submitForm, priority: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="LOW">Low - Minor cosmetic or non-blocking</option>
                  <option value="MEDIUM">Medium - Normal operational issue</option>
                  <option value="HIGH">High - Significant malfunction, affects accuracy</option>
                  <option value="CRITICAL">Critical - Complete breakdown / safety hazard</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Detailed Description *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe error codes, symptoms, experimental context, or when the problem started..."
                  value={submitForm.description}
                  onChange={(e) => setSubmitForm({ ...submitForm, description: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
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
                  <span>Submit Report</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {showApproveModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Approve Maintenance Request</h2>
            <p className="text-xs text-slate-500 mb-4">
              Approving creates a Corrective Work Order for <b>{selectedRequest.equipmentName}</b>.
            </p>

            <form onSubmit={handleApprove} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Assign Technician (Optional)</label>
                <select
                  value={approveForm.assignedTechnicianId}
                  onChange={(e) => setApproveForm({ ...approveForm, assignedTechnicianId: e.target.value })}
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

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Priority</label>
                <select
                  value={approveForm.priority}
                  onChange={(e) => setApproveForm({ ...approveForm, priority: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Scheduled Date</label>
                  <input
                    type="datetime-local"
                    value={approveForm.scheduledDate}
                    onChange={(e) => setApproveForm({ ...approveForm, scheduledDate: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Expected End Date</label>
                  <input
                    type="datetime-local"
                    value={approveForm.expectedEndDate}
                    onChange={(e) => setApproveForm({ ...approveForm, expectedEndDate: e.target.value })}
                    className="w-full text-xs border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Approval Notes</label>
                <textarea
                  rows={2}
                  placeholder="Instructions for technician or lab supervisor..."
                  value={approveForm.notes}
                  onChange={(e) => setApproveForm({ ...approveForm, notes: e.target.value })}
                  className="w-full text-xs border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowApproveModal(false)}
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
                  <span>Approve &amp; Create Work Order</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative">
            <h2 className="text-lg font-bold text-slate-900 mb-1">Reject Maintenance Request</h2>
            <p className="text-xs text-slate-500 mb-4">
              Provide feedback for rejecting request #<b>{selectedRequest.id}</b>.
            </p>

            <form onSubmit={handleReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Rejection Remarks *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Explain why this request is rejected (e.g. user error, scheduled PM covers this, duplicate request)..."
                  value={rejectRemarks}
                  onChange={(e) => setRejectRemarks(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRejectModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-50 flex items-center space-x-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Rejection</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
