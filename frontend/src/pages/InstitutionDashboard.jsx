import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  DollarSign,
  TrendingUp,
  Share2,
  Wrench,
  Sparkles,
  RotateCw,
  Wallet,
  ChevronRight,
  TrendingDown,
  FileText,
} from 'lucide-react';
import { getInstitutionDashboard } from '../api/dashboardApi';
import { useAuth } from '../context/AuthContext';

export default function InstitutionDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getInstitutionDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load institutional dashboard.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <Building2 className="w-7 h-7 text-teal-600" /> Executive &amp; Institutional Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Capital asset valuation, sharing agreements, departmental fiscal governance, and procurement ROI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/agreements"
            className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" /> Sharing Agreements ({data?.activeAgreementsCount ?? 0})
          </Link>
          <Link
            to="/billing/budgets"
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
          >
            <Wallet className="w-4 h-4" /> Manage Budgets
          </Link>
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
          {/* Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total Asset Value */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Total Asset Value
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  ${(data?.totalAssetValue ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Monthly Usage Revenue */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Monthly Usage Revenue
                </span>
                <span className="text-2xl font-black text-emerald-600 mt-0.5 block">
                  ${(data?.totalUsageRevenueThisMonth ?? 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Monthly Maintenance */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Maintenance Expense
                </span>
                <span className="text-2xl font-black text-rose-600 mt-0.5 block">
                  ${(data?.totalMaintenanceExpenseThisMonth ?? 0).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Cross-Institution Agreements */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Share2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Active Bilateral MOUs
                </span>
                <span className="text-2xl font-black text-indigo-600 mt-0.5 block">
                  {data?.activeAgreementsCount ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* 2-Column Section: Capital Procurement Recommendations & Department Budgets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Procurement Insights */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Capital Procurement Recommendations
                </h2>
                <span className="text-xs text-slate-400">Demand &amp; Waitlist Intelligence</span>
              </div>

              {data?.procurementRecommendations && data.procurementRecommendations.length > 0 ? (
                <div className="space-y-3">
                  {data.procurementRecommendations.map((rec, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-amber-50/40 border border-amber-200/70 rounded-xl space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">
                          {rec.category}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                          {(rec.utilizationPercentage ?? 0).toFixed(1)}% Capacity
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed font-medium">
                        {rec.recommendationAction}
                      </p>
                      {rec.estimatedTurnawayLoss && (
                        <span className="text-[11px] text-amber-900 font-semibold block">
                          Estimated Turnaway Loss: ${rec.estimatedTurnawayLoss.toFixed(2)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  All equipment categories operating within balanced utilization limits.
                </div>
              )}
            </div>

            {/* Department Budgets Health */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-teal-600" /> Department Fiscal Health
                </h2>
                <Link
                  to="/billing/budgets"
                  className="text-xs font-bold text-teal-700 hover:text-teal-900 transition flex items-center gap-1"
                >
                  All Budgets <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data?.departmentBudgets && data.departmentBudgets.length > 0 ? (
                <div className="space-y-4">
                  {data.departmentBudgets.map((b) => {
                    const pct = Math.min(100, Math.max(0, b.percentUsed || 0));
                    return (
                      <div key={b.departmentId || b.id} className="space-y-1 text-xs">
                        <div className="flex justify-between items-center font-bold text-slate-800">
                          <span>{b.departmentName}</span>
                          <span>
                            ${(b.spentAmount ?? 0).toFixed(0)} / ${(b.allocatedAmount ?? 0).toFixed(0)} (
                            {pct.toFixed(0)}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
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
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No department budgets configured for current fiscal year.
                </div>
              )}
            </div>
          </div>

          {/* Equipment ROI & Lifecycle Performance Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-teal-600" /> Equipment Capital ROI &amp; Lifecycle Return
              </h2>
              <span className="text-xs text-slate-400">
                {data?.equipmentRoiList?.length || 0} tracked capital assets
              </span>
            </div>

            {data?.equipmentRoiList && data.equipmentRoiList.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Equipment</th>
                    <th className="px-6 py-3.5 text-right">Purchase Cost</th>
                    <th className="px-6 py-3.5 text-right">Lifetime Revenue</th>
                    <th className="px-6 py-3.5 text-right">Maintenance Expense</th>
                    <th className="px-6 py-3.5 text-right">Capital Recovery ROI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.equipmentRoiList.map((item) => (
                    <tr key={item.equipmentId} className="hover:bg-slate-50/70 transition">
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-900 block">{item.equipmentName}</span>
                        <span className="text-[11px] text-slate-400 font-mono">{item.equipmentCode}</span>
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-slate-600">
                        ${(item.purchaseCost ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-emerald-600">
                        ${(item.totalRevenue ?? 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-rose-600">
                        ${(item.totalMaintenanceCost ?? 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`font-black text-xs ${
                            (item.netRoiPercentage ?? 0) >= 0 ? 'text-teal-700' : 'text-slate-500'
                          }`}
                        >
                          {(item.netRoiPercentage ?? 0).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400 text-xs">
                No capital asset ROI data available.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
