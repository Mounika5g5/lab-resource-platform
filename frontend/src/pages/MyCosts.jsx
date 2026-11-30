import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Calendar,
  Clock,
  RotateCw,
  Search,
  FileText,
  CreditCard,
  PieChart,
} from 'lucide-react';
import { getMyCosts } from '../api/billingApi';

export default function MyCosts() {
  const [charges, setCharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchMyCosts();
  }, []);

  const fetchMyCosts = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getMyCosts({ size: 100 });
      setCharges(res?.content || (Array.isArray(res) ? res : []));
    } catch (err) {
      setError(err.message || 'Failed to load cost history.');
    } finally {
      setLoading(false);
    }
  };

  const totalSpent = charges.reduce((sum, c) => sum + (c.totalCharge || 0), 0);
  const totalHours = charges.reduce((sum, c) => sum + (c.hoursUsed || 0), 0);
  const chargesCount = charges.length;

  const filtered = charges.filter((c) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.equipmentName?.toLowerCase().includes(q) ||
      c.equipmentCode?.toLowerCase().includes(q) ||
      c.chargeNumber?.toLowerCase().includes(q) ||
      c.bookingReference?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          <DollarSign className="w-7 h-7 text-teal-600" /> My Equipment Usage Charges &amp; Expenses
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review itemized session fees, hourly charges, and billing breakdown for your research bookings.
        </p>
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
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Billed Expense
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  ${totalSpent.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Instrument Hours
                </span>
                <span className="text-2xl font-black text-blue-600 mt-0.5 block">
                  {totalHours.toFixed(1)} hrs
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Sessions Billed
                </span>
                <span className="text-2xl font-black text-indigo-600 mt-0.5 block">
                  {chargesCount}
                </span>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search charges by equipment, charge #, or booking reference..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Charges Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-teal-600" /> Itemized Charges
              </h2>
              <span className="text-xs text-slate-400">{filtered.length} entries</span>
            </div>

            {filtered.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Charge Number</th>
                    <th className="px-6 py-3.5">Equipment</th>
                    <th className="px-6 py-3.5">Booking Ref</th>
                    <th className="px-6 py-3.5">Duration</th>
                    <th className="px-6 py-3.5">Rate</th>
                    <th className="px-6 py-3.5 text-right">Total Charge</th>
                    <th className="px-6 py-3.5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4 font-mono font-bold text-teal-700">
                        {c.chargeNumber || `#${c.id}`}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-900 block">{c.equipmentName}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{c.equipmentCode}</span>
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-500">
                        {c.bookingReference || 'Manual Entry'}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {c.hoursUsed != null ? `${c.hoursUsed.toFixed(1)} hrs` : '—'}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        ${c.hourlyRate?.toFixed(2) || '0.00'}/hr
                      </td>
                      <td className="px-6 py-4 text-right font-black text-slate-900">
                        ${c.totalCharge?.toFixed(2) || '0.00'}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-500">
                        {c.recordedAt ? new Date(c.recordedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                No equipment usage charges recorded yet.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
