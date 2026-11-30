import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Clock,
  TrendingDown,
  Calendar,
  RotateCw,
  Building,
  Wrench,
} from 'lucide-react';
import { getDowntimeSummary } from '../api/maintenanceApi';

export default function MaintenanceOverview() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Date filters
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    fetchDowntime();
  }, []);

  const fetchDowntime = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;
      const data = await getDowntimeSummary(params);
      setSummary(data);
    } catch (err) {
      setError(err.message || 'Failed to load downtime analytics.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = (e) => {
    e.preventDefault();
    fetchDowntime();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Activity className="w-7 h-7 text-teal-600" /> Equipment Downtime & Reliability Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Analyze equipment outages, MTTR (Mean Time to Repair), and operational availability impact.
          </p>
        </div>

        {/* Date Filter Bar */}
        <form onSubmit={handleApplyFilter} className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            Apply
          </button>
        </form>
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
          {/* KPI Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total Incidents */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Outage Incidents
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  {summary?.totalIncidents ?? 0}
                </span>
              </div>
            </div>

            {/* Total Downtime Hours */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Downtime
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  {(summary?.totalDowntimeHours ?? 0).toFixed(1)} hrs
                </span>
              </div>
            </div>

            {/* Open Hours Downtime */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                <Building className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Operating Hours Lost
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  {(summary?.openHoursDowntimeHours ?? 0).toFixed(1)} hrs
                </span>
              </div>
            </div>

            {/* % Open Hours Lost */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <TrendingDown className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Lost Capacity Rate
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  {(summary?.percentOpenHoursLost ?? 0).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Wrench className="w-4 h-4 text-teal-600" /> Equipment-Wise Downtime Breakdown
              </h2>
              <span className="text-xs text-slate-400">
                {summary?.equipmentBreakdown?.length || 0} items tracked
              </span>
            </div>

            {summary?.equipmentBreakdown && summary.equipmentBreakdown.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Equipment</th>
                    <th className="px-6 py-3.5">Department</th>
                    <th className="px-6 py-3.5 text-center">Incidents</th>
                    <th className="px-6 py-3.5 text-right">Total Downtime</th>
                    <th className="px-6 py-3.5 text-right">Operating Hours Lost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {summary.equipmentBreakdown.map((eq) => (
                    <tr key={eq.equipmentId} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-900 block">{eq.equipmentName}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{eq.equipmentCode}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{eq.departmentName || 'General'}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {eq.incidentCount}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-900">
                        {(eq.totalDowntimeHours ?? 0).toFixed(1)} hrs
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-rose-700">
                        {(eq.openHoursLost ?? 0).toFixed(1)} hrs
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-10 text-center text-slate-400 text-xs">
                No recorded downtime incidents in the selected time range.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
