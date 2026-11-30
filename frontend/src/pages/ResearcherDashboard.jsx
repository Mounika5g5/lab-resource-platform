import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Calendar,
  Clock,
  DollarSign,
  Beaker,
  ArrowRight,
  RotateCw,
  ExternalLink,
  ChevronRight,
  Award,
} from 'lucide-react';
import { getResearcherDashboard } from '../api/dashboardApi';
import { useAuth } from '../context/AuthContext';

export default function ResearcherDashboard() {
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
      const res = await getResearcherDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load researcher dashboard.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-teal-800 to-teal-600 rounded-3xl p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="px-3 py-1 rounded-full bg-white/20 text-teal-100 text-xs font-bold uppercase tracking-wider backdrop-blur-sm inline-block">
            Researcher Workbench
          </span>
          <h1 className="text-3xl font-black tracking-tight">
            Welcome back, {user?.name || user?.fullName || 'Researcher'}!
          </h1>
          <p className="text-teal-100 text-xs sm:text-sm max-w-xl leading-relaxed">
            Here is your personalized overview of active reservations, monthly utilization spend, and smart equipment recommendations for your research.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 bg-white text-teal-800 hover:bg-teal-50 rounded-xl text-xs font-extrabold shadow-sm transition flex items-center gap-2"
          >
            <Beaker className="w-4 h-4" /> Browse Equipment
          </Link>
          <Link
            to="/my-bookings"
            className="px-5 py-2.5 bg-teal-900/40 hover:bg-teal-900/60 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 border border-teal-500/30"
          >
            <Calendar className="w-4 h-4" /> My Bookings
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
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Active Reservations
                </span>
                <span className="text-2xl font-black text-slate-900 mt-0.5 block">
                  {data?.activeReservationsCount ?? 0}
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Hours Logged This Month
                </span>
                <span className="text-2xl font-black text-blue-600 mt-0.5 block">
                  {(data?.totalHoursLoggedThisMonth ?? 0).toFixed(1)} hrs
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                  Spend This Month
                </span>
                <span className="text-2xl font-black text-indigo-600 mt-0.5 block">
                  ${(data?.spendThisMonth ?? 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* 2-Column Section: Upcoming Bookings & Recommended Equipment */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Upcoming Reservations */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-teal-600" /> Upcoming Reservations
                </h2>
                <Link
                  to="/my-bookings"
                  className="text-xs font-bold text-teal-700 hover:text-teal-900 transition flex items-center gap-1"
                >
                  View All <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {data?.upcomingBookings && data.upcomingBookings.length > 0 ? (
                <div className="space-y-3">
                  {data.upcomingBookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 bg-slate-50/70 border border-slate-200/70 rounded-xl flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900 block text-sm">
                          {b.equipment?.name || 'Equipment'}
                        </span>
                        <span className="text-slate-500 block mt-0.5">
                          {new Date(b.startTime).toLocaleString()} -{' '}
                          {new Date(b.endTime).toLocaleTimeString()}
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                        {b.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No upcoming reservations scheduled. Book equipment from the catalog!
                </div>
              )}
            </div>

            {/* Smart Equipment Recommendations */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Recommended For You
                </h2>
                <span className="text-xs text-slate-400">Based on usage &amp; availability</span>
              </div>

              {data?.recommendedEquipment && data.recommendedEquipment.length > 0 ? (
                <div className="space-y-3">
                  {data.recommendedEquipment.map((eq) => (
                    <div
                      key={eq.equipmentId}
                      className="p-4 bg-amber-50/30 border border-amber-200/60 rounded-xl flex items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {eq.equipmentName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {eq.equipmentCode}
                          </span>
                        </div>
                        <span className="text-[11px] text-amber-800 block mt-1">
                          💡 {eq.recommendationReason}
                        </span>
                      </div>

                      <Link
                        to={`/equipment/${eq.equipmentId}`}
                        className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 flex-shrink-0"
                      >
                        Book <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs">
                  No equipment recommendations available right now.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
