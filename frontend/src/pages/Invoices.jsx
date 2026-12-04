import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Plus,
  Filter,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  RotateCw,
  Eye,
  Calendar,
  Building,
} from 'lucide-react';
import { getInvoices, generateDraftInvoice, getCharges } from '../api/billingApi';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { canManageBilling, canGenerateInvoices } from '../utils/roleHelper';

export default function Invoices() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [unbilledCharges, setUnbilledCharges] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [equipmentList, setEquipmentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Smart defaults: 1st of current month -> today
  const getDefaultPeriod = () => {
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const today = now.toISOString().slice(0, 10);
    return { first, today };
  };

  // Generate Draft Modal
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generateForm, setGenerateForm] = useState(() => {
    const { first, today } = getDefaultPeriod();
    return {
      departmentId: '',
      equipmentId: '',
      periodStart: first,
      periodEnd: today,
      dueDate: '',
    };
  });

  useEffect(() => {
    fetchInvoices();
    fetchUnbilledCharges();
    fetchDepartments();
    fetchEquipment();
  }, [statusFilter]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await getInvoices(params);
      setInvoices(res?.content || (Array.isArray(res) ? res : []));
    } catch (err) {
      setError(err.message || 'Failed to load invoices.');
    } finally {
      setLoading(false);
    }
  };

  const fetchUnbilledCharges = async () => {
    try {
      const res = await getCharges({ billed: false, size: 50 });
      setUnbilledCharges(res?.content || (Array.isArray(res) ? res : []));
    } catch (err) {
      console.warn('Could not fetch unbilled charges preview', err);
    }
  };

  const fetchDepartments = async () => {
    try {
      const res = await api.get('/institutions/departments');
      setDepartments(Array.isArray(res) ? res : res?.data || []);
    } catch (err) {
      console.error('Failed to load departments', err);
    }
  };

  const fetchEquipment = async () => {
    try {
      const res = await api.get('/equipment');
      const list = res?.data || res?.content || (Array.isArray(res) ? res : []);
      setEquipmentList(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load equipment list', err);
      setEquipmentList([]);
    }
  };

  const handleGenerateDraft = async (e) => {
    e.preventDefault();
    if (!generateForm.departmentId || !generateForm.periodStart || !generateForm.periodEnd) return;

    try {
      setGenerating(true);
      await generateDraftInvoice({
        departmentId: Number(generateForm.departmentId),
        equipmentId: generateForm.equipmentId ? Number(generateForm.equipmentId) : null,
        periodStart: generateForm.periodStart,
        periodEnd: generateForm.periodEnd,
        dueDate: generateForm.dueDate || null,
      });

      setShowGenerateModal(false);
      const { first, today } = getDefaultPeriod();
      setGenerateForm({
        departmentId: '',
        equipmentId: '',
        periodStart: first,
        periodEnd: today,
        dueDate: '',
      });
      fetchInvoices();
      fetchUnbilledCharges();
    } catch (err) {
      alert(err.message || 'Failed to generate invoice.');
    } finally {
      setGenerating(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Paid
          </span>
        );
      case 'ISSUED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3 h-3" /> Issued
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
            <XCircle className="w-3 h-3" /> Cancelled
          </span>
        );
      case 'DRAFT':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            Draft
          </span>
        );
    }
  };

  const isBillingAdmin = canManageBilling(user);

  const filtered = invoices.filter((inv) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      inv.invoiceNumber?.toLowerCase().includes(q) ||
      inv.departmentName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-teal-600" /> Department Invoices &amp; Billing Statements
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Generate formal monthly statements, itemized usage invoices, and track payments.
          </p>
        </div>

        {canGenerateInvoices(user) && (
          <button
            onClick={() => setShowGenerateModal(true)}
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-2 self-start"
          >
            <Plus className="w-4 h-4" /> Generate Invoice Draft
          </button>
        )}
      </div>

      {/* How Invoicing Works + Unbilled Usage Charges Banner */}
      <div className="bg-gradient-to-r from-teal-50 via-white to-indigo-50 border border-teal-200/80 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[11px] font-bold uppercase tracking-wider">
              3-Step Billing Workflow
            </span>
            <span className="text-xs font-bold text-slate-700">
              {unbilledCharges.length} unbilled usage {unbilledCharges.length === 1 ? 'charge' : 'charges'} waiting
            </span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>1.</strong> Researchers complete sessions (<em>Check Out</em>) → usage charges are automatically logged.{' '}
            <strong>2.</strong> Click <strong>Generate Invoice Draft</strong> to bundle a department&apos;s unbilled charges for a period.{' '}
            <strong>3.</strong> Click <strong>View</strong> on any Draft to <strong>Issue</strong>, <strong>Mark Paid</strong>, or <strong>Download PDF</strong>.
          </p>
        </div>

        {canGenerateInvoices(user) && unbilledCharges.length > 0 && (
          <button
            onClick={() => {
              const sample = unbilledCharges[0];
              const { first, today } = getDefaultPeriod();
              setGenerateForm({
                departmentId: sample.departmentId ? String(sample.departmentId) : '',
                equipmentId: '',
                periodStart: first,
                periodEnd: today,
                dueDate: '',
              });
              setShowGenerateModal(true);
            }}
            className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow-sm transition whitespace-nowrap self-start lg:self-center"
          >
            Invoice {unbilledCharges[0]?.departmentName || 'Unbilled'} Charges
          </button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by invoice number or department..."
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
            <option value="">All Invoices</option>
            <option value="DRAFT">Draft</option>
            <option value="ISSUED">Issued</option>
            <option value="PAID">Paid</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-24 flex justify-center items-center">
          <RotateCw className="w-8 h-8 text-teal-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-slate-400 text-xs">
          No invoices found matching your filter criteria.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-6 py-3.5">Invoice #</th>
                <th className="px-6 py-3.5">Department</th>
                <th className="px-6 py-3.5">Billing Period</th>
                <th className="px-6 py-3.5 text-right">Total Amount</th>
                <th className="px-6 py-3.5">Due Date</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                  <td className="px-6 py-4 font-mono font-bold text-slate-900">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-6 py-4 font-semibold text-slate-800">
                    {inv.departmentName || 'All Departments'}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {(inv.periodStart || inv.billingPeriodStart)
                      ? new Date(inv.periodStart || inv.billingPeriodStart).toLocaleDateString()
                      : '-'}{' '}
                    - {(inv.periodEnd || inv.billingPeriodEnd)
                      ? new Date(inv.periodEnd || inv.billingPeriodEnd).toLocaleDateString()
                      : '-'}
                  </td>
                  <td className="px-6 py-4 text-right font-black text-slate-900">
                    ${(inv.totalAmount ?? 0).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : 'Upon receipt'}
                  </td>
                  <td className="px-6 py-4">{getStatusBadge(inv.status)}</td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      to={`/billing/invoices/${inv.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: Generate Draft Invoice */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Generate Draft Invoice</h3>
            <p className="text-xs text-slate-500">
              Aggregates unbilled usage charges within the selected period for the department.
            </p>
            <form onSubmit={handleGenerateDraft} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  required
                  value={generateForm.departmentId}
                  onChange={(e) => setGenerateForm({ ...generateForm, departmentId: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- Choose Department --</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Equipment / Instrument (Optional)
                </label>
                <select
                  value={generateForm.equipmentId}
                  onChange={(e) => setGenerateForm({ ...generateForm, equipmentId: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">-- All Equipment --</option>
                  {(Array.isArray(equipmentList) ? equipmentList : []).map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.name} ({eq.assetTag || eq.code || 'ID #' + eq.id})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  Leave as "All Equipment" to aggregate all instruments, or choose a specific instrument.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Period Start
                  </label>
                  <input
                    type="date"
                    required
                    value={generateForm.periodStart}
                    onChange={(e) => setGenerateForm({ ...generateForm, periodStart: e.target.value })}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Period End
                  </label>
                  <input
                    type="date"
                    required
                    value={generateForm.periodEnd}
                    onChange={(e) => setGenerateForm({ ...generateForm, periodEnd: e.target.value })}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Due Date (Optional)
                </label>
                <input
                  type="date"
                  value={generateForm.dueDate}
                  onChange={(e) => setGenerateForm({ ...generateForm, dueDate: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  {generating && <RotateCw className="w-3.5 h-3.5 animate-spin" />} Create Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
