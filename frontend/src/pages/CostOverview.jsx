import React, { useState, useEffect } from 'react';
import {
  PieChart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Wrench,
  Building,
  RotateCw,
  Search,
  Filter,
} from 'lucide-react';
import { getCostOverview } from '../api/billingApi';

export default function CostOverview() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    fetchCostOverview();
  }, []);

  const fetchCostOverview = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await getCostOverview(params);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load financial overview.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = (e) => {
    e.preventDefault();
    fetchCostOverview();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <PieChart className="w-7 h-7 text-teal-600" /> Financial Cost Allocation &amp; Equipment ROI
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Departmental spending breakdown, usage revenue generation, and maintenance cost recovery.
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
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
          >
            Filter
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
          {/* Financial KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Total Usage Revenue */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Usage Revenue
                </span>
                <span className="text-2xl font-black text-emerald-600 mt-0.5 block">
                  ${(data?.totalUsageRevenue ?? 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Total Maintenance Cost */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Maintenance Cost
                </span>
                <span className="text-2xl font-black text-rose-600 mt-0.5 block">
                  ${(data?.totalMaintenanceCost ?? 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Net Balance */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  (data?.netBalance ?? 0) >= 0
                    ? 'bg-teal-50 text-teal-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
              >
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Net Operating Balance
                </span>
                <span
                  className={`text-2xl font-black mt-0.5 block ${
                    (data?.netBalance ?? 0) >= 0 ? 'text-teal-700' : 'text-amber-700'
                  }`}
                >
                  ${(data?.netBalance ?? 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Department Breakdown Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <Building className="w-4 h-4 text-teal-600" /> Department Spend &amp; Allocation Share
              </h2>
              <span className="text-xs text-slate-400">
                {data?.departmentBreakdown?.length || 0} departments
              </span>
            </div>

            {data?.departmentBreakdown && data.departmentBreakdown.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Department</th>
                    <th className="px-6 py-3.5 text-center">Hours Logged</th>
                    <th className="px-6 py-3.5 text-right">Total Spend ($)</th>
                    <th className="px-6 py-3.5 w-64">Share of Total Usage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.departmentBreakdown.map((dept) => {
                    const percent = Math.min(100, Math.max(0, dept.percentOfTotal || 0));
                    return (
                      <tr key={dept.departmentId} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-4 font-bold text-slate-900">
                          {dept.departmentName}
                        </td>
                        <td className="px-6 py-4 text-center font-medium text-slate-600">
                          {(dept.hoursLogged ?? 0).toFixed(1)} hrs
                        </td>
                        <td className="px-6 py-4 text-right font-black text-slate-900">
                          ${(dept.totalSpend ?? 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-teal-600 rounded-full"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-slate-700 w-12 text-right">
                              {percent.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                No departmental spend logged in the chosen period.
              </div>
            )}
          </div>

          {/* Equipment ROI Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-teal-600" /> Equipment Financial Performance &amp; Profitability
              </h2>
              <span className="text-xs text-slate-400">
                {data?.equipmentRoi?.length || 0} instruments
              </span>
            </div>

            {data?.equipmentRoi && data.equipmentRoi.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Equipment</th>
                    <th className="px-6 py-3.5 text-right">Revenue Generated</th>
                    <th className="px-6 py-3.5 text-right">Maintenance Expense</th>
                    <th className="px-6 py-3.5 text-right">Net Operational Return</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.equipmentRoi.map((item) => {
                    const isPositive = (item.netProfit ?? 0) >= 0;
                    return (
                      <tr key={item.equipmentId} className="hover:bg-slate-50/70 transition">
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-900 block">{item.equipmentName}</span>
                          <span className="text-[11px] text-slate-400 font-mono">{item.equipmentCode}</span>
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-emerald-600">
                          ${(item.usageRevenue ?? 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-rose-600">
                          ${(item.maintenanceCost ?? 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-right font-black">
                          <span className={isPositive ? 'text-teal-700' : 'text-rose-700'}>
                            ${(item.netProfit ?? 0).toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                No equipment financial records available.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
