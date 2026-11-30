import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  Wrench,
  AlertTriangle,
  Clock,
  Users,
  CheckSquare,
  RotateCw,
  ExternalLink,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { getManagerDashboard } from '../api/dashboardApi';
import { useAuth } from '../context/AuthContext';

export default function ManagerDashboard() {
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
      const res = await getManagerDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load manager dashboard.');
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
            <Activity className="w-7 h-7 text-teal-600" /> Lab Manager Operational Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time facility utilization, equipment availability, open work orders, and technician capacity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/pending-approvals"
            className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
          >
            <CheckSquare className="w-4 h-4 text-amber-600" />
            <span>Pending Approvals ({data?.pendingBookingApprovals ?? 0})</span>
          </Link>
          <Link
            to="/work-orders"
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
          >
            <Wrench className="w-4 h-4" /> Work Orders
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
          {/* Operational Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Available */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Available Instruments
                </span>
                <span className="text-2xl font-black text-emerald-600 mt-0.5 block">
                  {data?.availableEquipmentCount ?? 0}
                </span>
              </div>
            </div>

            {/* In Use */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Currently In Use
                </span>
                <span className="text-2xl font-black text-blue-600 mt-0.5 block">
                  {data?.inUseCount ?? 0}
                </span>
              </div>
            </div>

            {/* Under Maintenance */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Wrench className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Under Maintenance
                </span>
                <span className="text-2xl font-black text-rose-600 mt-0.5 block">
                  {data?.underMaintenanceCount ?? 0}
                </span>
              </div>
            </div>

            {/* Lab Utilization Rate */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Lab Utilization Rate
                </span>
                <span className="text-2xl font-black text-teal-700 mt-0.5 block">
                  {(data?.labUtilizationRate ?? 0).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>

          {/* 2-Column Section: Equipment Requiring Attention & Technician Workload */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Equipment Requiring Attention */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600" /> Equipment Requiring Attention
                </h2>
                <Link
                  to="/maintenance/overview"
                  className="text-xs font-bold text-teal-700 hover:text-teal-900 transition flex items-center gap-1"
                >
                  Reliability Overview <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data?.equipmentRequiringAttention && data.equipmentRequiringAttention.length > 0 ? (
                <div className="space-y-3">
                  {data.equipmentRequiringAttention.map((eq) => (
                    <div
                      key={eq.equipmentId}
                      className="p-4 bg-rose-50/30 border border-rose-200/60 rounded-xl flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{eq.equipmentName}</span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {eq.equipmentCode}
                          </span>
                        </div>
                        <span className="text-rose-700 font-medium block mt-1">
                          ⚠️ {eq.reason}
                        </span>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border ${
                          eq.urgency === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : 'bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        {eq.urgency}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  All equipment operational. No overdue calibrations or outages.
                </div>
              )}
            </div>

            {/* Technician Workload Summary */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-teal-600" /> Active Staff Bandwidth
                </h2>
                <Link
                  to="/technicians"
                  className="text-xs font-bold text-teal-700 hover:text-teal-900 transition flex items-center gap-1"
                >
                  View All Staff <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data?.technicianWorkload && data.technicianWorkload.length > 0 ? (
                <div className="space-y-3">
                  {data.technicianWorkload.map((tech) => (
                    <div
                      key={tech.technicianId}
                      className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 font-bold flex items-center justify-center text-xs">
                          {tech.technicianName?.[0] || 'T'}
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block">
                            {tech.technicianName}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {tech.departmentName || 'General Lab'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-right">
                        <div>
                          <span className="font-bold text-slate-800 block">
                            {tech.inProgressCount || 0} active
                          </span>
                          {(tech.overdueCount || 0) > 0 && (
                            <span className="text-[11px] text-rose-600 font-semibold block">
                              {tech.overdueCount} overdue
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No technician staff registered.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
