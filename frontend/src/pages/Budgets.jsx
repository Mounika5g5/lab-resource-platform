import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Building,
  Plus,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  RotateCw,
  Search,
  Filter,
} from 'lucide-react';
import { getBudgets, saveBudget } from '../api/billingApi';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { canManageBilling, isInstitutionAdmin, isSystemAdmin } from '../utils/roleHelper';

export default function Budgets() {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [fiscalYear, setFiscalYear] = useState(new Date().getFullYear());
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    departmentId: '',
    fiscalYear: new Date().getFullYear(),
    allocatedAmount: '',
  });

  useEffect(() => {
    fetchBudgets();
    fetchDepartments();
  }, [fiscalYear]);

  const fetchBudgets = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getBudgets({ fiscalYear });
      setBudgets(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(err.message || 'Failed to load department budgets.');
    } finally {
      setLoading(false);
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

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!formData.departmentId || !formData.allocatedAmount) return;
    try {
      setSubmitting(true);
      await saveBudget({
        departmentId: Number(formData.departmentId),
        fiscalYear: Number(formData.fiscalYear),
        allocatedAmount: parseFloat(formData.allocatedAmount),
      });
      setShowModal(false);
      setFormData({
        departmentId: '',
        fiscalYear: new Date().getFullYear(),
        allocatedAmount: '',
      });
      fetchBudgets();
    } catch (err) {
      alert(err.message || 'Failed to save budget.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'EXCEEDED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <AlertTriangle className="w-3 h-3" /> Exceeded
          </span>
        );
      case 'WARNING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3 h-3" /> Warning (&ge;80%)
          </span>
        );
      case 'OK':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Healthy
          </span>
        );
    }
  };

  const canEdit = isInstitutionAdmin(user) || isSystemAdmin(user);

  const totalAllocated = budgets.reduce((sum, b) => sum + (b.allocatedAmount || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (b.spentAmount || 0), 0);
  const totalRemaining = budgets.reduce((sum, b) => sum + (b.remainingAmount || 0), 0);

  const filtered = budgets.filter((b) => {
    if (!searchTerm) return true;
    return b.departmentName?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-teal-600" /> Department Budgets &amp; Fiscal Allocations
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track annual laboratory operating budgets, spending thresholds, and budget variance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={fiscalYear}
            onChange={(e) => setFiscalYear(Number(e.target.value))}
            className="bg-white border border-slate-200 text-xs rounded-xl px-3 py-2 font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                FY {y}
              </option>
            ))}
          </select>

          {canEdit && (
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Set Budget
            </button>
          )}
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
      ) : (
        <>
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Allocated (FY {fiscalYear})
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  ${totalAllocated.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <TrendingDown className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Spent to Date
                </span>
                <span className="text-2xl font-black text-rose-600 mt-0.5 block">
                  ${totalSpent.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Remaining Available
                </span>
                <span
                  className={`text-2xl font-black mt-0.5 block ${
                    totalRemaining >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  ${totalRemaining.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by department name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Department Budget Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Building className="w-4 h-4 text-teal-600" /> Department Budget Health &amp; Burn Rate
              </h2>
              <span className="text-xs text-slate-400">{filtered.length} departments</span>
            </div>

            {filtered.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Department</th>
                    <th className="px-6 py-3.5 text-right">Allocated</th>
                    <th className="px-6 py-3.5 text-right">Spent</th>
                    <th className="px-6 py-3.5 text-right">Remaining</th>
                    <th className="px-6 py-3.5 w-60">Utilization %</th>
                    <th className="px-6 py-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((b) => {
                    const pct = Math.min(100, Math.max(0, b.percentUsed || 0));
                    return (
                      <tr key={b.id || b.departmentId} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-4 font-bold text-slate-900">
                          {b.departmentName}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-slate-800">
                          ${(b.allocatedAmount ?? 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-rose-600">
                          ${(b.spentAmount ?? 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right font-black">
                          <span
                            className={
                              (b.remainingAmount ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }
                          >
                            ${(b.remainingAmount ?? 0).toFixed(2)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 100
                                    ? 'bg-rose-500'
                                    : pct >= 80
                                    ? 'bg-amber-500'
                                    : 'bg-teal-600'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-slate-700 w-12 text-right">
                              {(b.percentUsed ?? 0).toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">{getStatusBadge(b.status)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                No departmental budgets configured for FY {fiscalYear}.
              </div>
            )}
          </div>
        </>
      )}

      {/* MODAL: Configure Budget */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Configure Department Budget</h3>
            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  required
                  value={formData.departmentId}
                  onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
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
                  Fiscal Year
                </label>
                <input
                  type="number"
                  required
                  value={formData.fiscalYear}
                  onChange={(e) => setFormData({ ...formData, fiscalYear: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Allocated Annual Limit ($)
                </label>
                <input
                  type="number"
                  step="100"
                  min="0"
                  required
                  placeholder="e.g. 50000"
                  value={formData.allocatedAmount}
                  onChange={(e) => setFormData({ ...formData, allocatedAmount: e.target.value })}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  {submitting && <RotateCw className="w-3.5 h-3.5 animate-spin" />} Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
