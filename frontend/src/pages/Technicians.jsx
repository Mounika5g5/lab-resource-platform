import React, { useState, useEffect } from 'react';
import {
  Users,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RotateCw,
  Mail,
  Building,
  Briefcase,
} from 'lucide-react';
import { getTechnicianWorkload } from '../api/calibrationApi';

export default function Technicians() {
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchWorkload();
  }, []);

  const fetchWorkload = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTechnicianWorkload();
      setTechnicians(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load technician workload.');
    } finally {
      setLoading(false);
    }
  };

  const totalTechnicians = technicians.length;
  const totalInProgress = technicians.reduce((sum, t) => sum + (t.inProgressCount || 0), 0);
  const totalOverdue = technicians.reduce((sum, t) => sum + (t.overdueCount || 0), 0);
  const totalCompleted = technicians.reduce((sum, t) => sum + (t.completedTotal || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          <Users className="w-7 h-7 text-teal-600" /> Technician Workload &amp; Resource Allocation
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Monitor service personnel bandwidth, current assignments, and resolve maintenance bottlenecks.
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Active Technicians
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  {totalTechnicians}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  In Progress Orders
                </span>
                <span className="text-2xl font-black text-blue-600 mt-0.5 block">
                  {totalInProgress}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Overdue Tasks
                </span>
                <span className="text-2xl font-black text-rose-600 mt-0.5 block">
                  {totalOverdue}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Completed Lifetime
                </span>
                <span className="text-2xl font-black text-emerald-600 mt-0.5 block">
                  {totalCompleted}
                </span>
              </div>
            </div>
          </div>

          {/* Workload Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-teal-600" /> Technician Roster &amp; Assignment Load
              </h2>
              <span className="text-xs text-slate-400">{technicians.length} staff members</span>
            </div>

            {technicians.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Technician</th>
                    <th className="px-6 py-3.5">Department</th>
                    <th className="px-6 py-3.5 text-center">Assigned (Open)</th>
                    <th className="px-6 py-3.5 text-center">In Progress</th>
                    <th className="px-6 py-3.5 text-center">Overdue</th>
                    <th className="px-6 py-3.5 text-center">Completed Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {technicians.map((t) => (
                    <tr key={t.technicianId} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 font-bold flex items-center justify-center text-xs">
                            {t.technicianName?.[0] || 'T'}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">{t.technicianName}</span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Mail className="w-3 h-3" /> {t.email}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        <span className="flex items-center gap-1">
                          <Building className="w-3 h-3 text-slate-400" /> {t.departmentName || 'General Lab'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {t.assignedCount || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {t.inProgressCount || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            (t.overdueCount || 0) > 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200'
                          }`}
                        >
                          {t.overdueCount || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-emerald-600">
                        {t.completedTotal || 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                No technicians registered in your institution yet.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
