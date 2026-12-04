import React, { useState, useEffect } from 'react';
import {
  Award,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  FileText,
  RotateCw,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import {
  getCalibrationOverview,
  getCalibrationRecords,
  recordCalibration,
} from '../api/calibrationApi';
import { getDownloadToken, getDownloadUrlByToken } from '../api/fileApi';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { canRecordCalibration } from '../utils/roleHelper';
import FileUpload from '../components/common/FileUpload';

export default function Calibration() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Equipment for recording
  const [equipmentList, setEquipmentList] = useState([]);

  // Modal State
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [certFile, setCertFile] = useState(null);
  const [formData, setFormData] = useState({
    equipmentId: '',
    calibrationDate: new Date().toISOString().slice(0, 10),
    expirationDate: '',
    calibratedBy: '',
    certificateNotes: '',
  });

  useEffect(() => {
    fetchData();
    fetchEquipment();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [overviewData, recordsData] = await Promise.all([
        getCalibrationOverview(),
        getCalibrationRecords({ size: 50 }),
      ]);
      setOverview(overviewData);
      setRecords(recordsData?.content || (Array.isArray(recordsData) ? recordsData : []));
    } catch (err) {
      setError(err.message || 'Failed to load calibration data.');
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
      console.error('Failed to load equipment', err);
      setEquipmentList([]);
    }
  };

  const handleRecordCalibration = async (e) => {
    e.preventDefault();
    if (!formData.equipmentId || !formData.expirationDate) return;

    try {
      setSubmitting(true);
      setModalError('');
      await recordCalibration({
        equipmentId: Number(formData.equipmentId),
        calibrationDate: formData.calibrationDate,
        nextDueDate: formData.expirationDate,
        expirationDate: formData.expirationDate,
        performedBy: formData.calibratedBy || user?.name || user?.fullName || 'Authorized Technician',
        calibratedBy: formData.calibratedBy || user?.name || user?.fullName || 'Authorized Technician',
        notes: formData.certificateNotes,
        certificateNotes: formData.certificateNotes,
        certificateUrl: certFile?.storedFileName || null,
        certificateDocumentPath: certFile?.storedFileName || null,
      });

      setShowRecordModal(false);
      setCertFile(null);
      setModalError('');
      setFormData({
        equipmentId: '',
        calibrationDate: new Date().toISOString().slice(0, 10),
        expirationDate: '',
        calibratedBy: '',
        certificateNotes: '',
      });
      fetchData();
    } catch (err) {
      setModalError(err.message || 'Failed to record calibration.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadCertificate = async (record) => {
    const filePath = record.certificateUrl || record.certificateDocumentPath;
    if (!filePath) return;
    try {
      if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
        window.open(filePath, '_blank');
        return;
      }
      if (filePath.includes('/files/download?token=')) {
        const tokenPart = filePath.split('token=')[1]?.split('&')[0];
        if (tokenPart) {
          window.open(getDownloadUrlByToken(tokenPart), '_blank');
          return;
        }
      }
      const tokenRes = await getDownloadToken(
        filePath,
        `Calibration_Cert_${record.assetTag || record.equipmentCode || record.equipmentName}.pdf`,
        'application/pdf'
      );
      const token = typeof tokenRes === 'string' ? tokenRes : tokenRes.token || tokenRes.data;
      window.open(getDownloadUrlByToken(token), '_blank');
    } catch (err) {
      alert('Failed to generate secure temporary download URL: ' + (err.message || err));
    }
  };

  const getStatusBadge = (state) => {
    switch (state) {
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertTriangle className="w-3 h-3" /> Expired
          </span>
        );
      case 'DUE_SOON':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3" /> Due Soon
          </span>
        );
      case 'VALID':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Valid
          </span>
        );
    }
  };

  const canManage = canRecordCalibration(user);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Award className="w-7 h-7 text-teal-600" /> Equipment Calibration Tracking
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor sensor accuracy, calibration compliance, ISO audit readiness, and certificate expiration dates.
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => setShowRecordModal(true)}
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 self-start"
          >
            <Plus className="w-4 h-4" /> Record Calibration
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-24 flex justify-center items-center">
          <RotateCw className="w-8 h-8 text-teal-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
          {error}
        </div>
      ) : (
        <>
          {/* Top Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Tracked Instruments
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  {overview?.totalTracked ?? 0}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Compliant / Valid
                </span>
                <span className="text-2xl font-black text-emerald-600 mt-0.5 block">
                  {overview?.validCount ?? 0}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Due Soon (&le;30 Days)
                </span>
                <span className="text-2xl font-black text-amber-600 mt-0.5 block">
                  {overview?.dueSoonCount ?? 0}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Expired Calibration
                </span>
                <span className="text-2xl font-black text-rose-600 mt-0.5 block">
                  {overview?.expiredCount ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* Upcoming Expirations Alert Panel */}
          {overview?.upcomingExpirations && overview.upcomingExpirations.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Upcoming Expirations Requiring Immediate Scheduling</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {overview.upcomingExpirations.map((exp, idx) => {
                  const dueStr = exp.nextDueDate || exp.expirationDate;
                  return (
                  <div
                    key={exp.id || exp.equipmentId || idx}
                    className="p-3 bg-white rounded-xl border border-amber-200/70 shadow-sm flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{exp.equipmentName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{exp.assetTag || exp.equipmentCode}</div>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-semibold text-rose-600 block">
                        Expires {dueStr ? new Date(dueStr).toLocaleDateString() : 'N/A'}
                      </span>
                      {getStatusBadge(exp.status || exp.state)}
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Calibration History Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" /> Complete Calibration History & Audit Trail
              </h2>
              <span className="text-xs text-slate-400">{records.length} records</span>
            </div>

            {records.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Equipment</th>
                    <th className="px-6 py-3.5">Calibrated Date</th>
                    <th className="px-6 py-3.5">Expiration Date</th>
                    <th className="px-6 py-3.5">Calibrated By</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {records.map((rec) => {
                    const dueDate = rec.nextDueDate || rec.expirationDate;
                    const performer = rec.performedBy || rec.calibratedBy;
                    const noteText = rec.notes || rec.certificateNotes;
                    const certPath = rec.certificateUrl || rec.certificateDocumentPath;
                    const statusVal = rec.status || rec.state;
                    return (
                    <tr key={rec.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-900 block">{rec.equipmentName}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{rec.assetTag || rec.equipmentCode || rec.equipmentModel}</span>
                        {noteText && (
                          <span className="text-[11px] text-slate-500 mt-1 block line-clamp-1">
                            {noteText}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {rec.calibrationDate ? new Date(rec.calibrationDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {dueDate ? new Date(dueDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-slate-700">{performer || 'N/A'}</td>
                      <td className="px-6 py-4">{getStatusBadge(statusVal)}</td>
                      <td className="px-6 py-4 text-right">
                        {certPath ? (
                          <button
                            onClick={() => handleDownloadCertificate(rec)}
                            className="inline-flex items-center gap-1.5 px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg text-xs font-semibold transition"
                          >
                            <FileText className="w-3.5 h-3.5" /> Download
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px]">No Certificate</span>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                No calibration records logged yet.
              </div>
            )}
          </div>
        </>
      )}

      {/* MODAL: Record Calibration */}
      {showRecordModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900">Record Equipment Calibration</h3>
            {modalError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
                {modalError}
              </div>
            )}
            <form onSubmit={handleRecordCalibration} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Equipment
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Calibration Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.calibrationDate}
                    onChange={(e) => setFormData({ ...formData, calibrationDate: e.target.value })}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Expiration Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.expirationDate}
                    onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Calibrated By (Vendor or Technician)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Fluke Calibration Services Inc."
                  value={formData.calibratedBy}
                  onChange={(e) => setFormData({ ...formData, calibratedBy: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Standards & Verification Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. NIST-traceable standard calibration test; tolerance within ±0.02nm."
                  value={formData.certificateNotes}
                  onChange={(e) => setFormData({ ...formData, certificateNotes: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <FileUpload
                  label="Upload Calibration Certificate (PDF / PNG / JPG)"
                  onUploadSuccess={(file) => setCertFile(file)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRecordModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  {submitting && <RotateCw className="w-3.5 h-3.5 animate-spin" />} Save Calibration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
