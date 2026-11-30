import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  AlertTriangle,
  Clock,
  Calendar,
  Wrench,
  CheckCircle2,
  ExternalLink,
  RotateCw,
  User,
} from 'lucide-react';
import { getMyTasks } from '../api/calibrationApi';
import { startWorkOrder } from '../api/maintenanceApi';
import { useAuth } from '../context/AuthContext';

export default function MyTasks() {
  const { user } = useAuth();
  const [taskGroups, setTaskGroups] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyTasks();
      setTaskGroups(data);
    } catch (err) {
      setError(err.message || 'Failed to load technician tasks.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTask = async (workOrderId) => {
    try {
      setActionLoading(true);
      await startWorkOrder(workOrderId);
      fetchTasks();
    } catch (err) {
      alert(err.message || 'Failed to start task.');
    } finally {
      setActionLoading(false);
    }
  };

  const renderTaskCard = (task, isOverdue = false) => {
    return (
      <div
        key={task.id}
        className={`bg-white rounded-2xl p-5 border shadow-sm space-y-3 transition hover:shadow-md ${
          isOverdue ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200/80'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-xs font-bold text-teal-700 block">
              {task.orderNumber}
            </span>
            <h3 className="font-bold text-slate-900 text-sm mt-0.5 line-clamp-1">
              {task.equipment?.name || 'Equipment'}
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">
              Code: {task.equipment?.code || 'N/A'}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              task.status === 'IN_PROGRESS'
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {task.status}
          </span>
        </div>

        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
          {task.description || 'No description provided.'}
        </p>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {task.scheduledDate
                ? new Date(task.scheduledDate).toLocaleDateString()
                : 'Unscheduled'}
            </span>
          </div>

          <span
            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              task.priority === 'CRITICAL'
                ? 'bg-rose-100 text-rose-800'
                : task.priority === 'HIGH'
                ? 'bg-orange-100 text-orange-800'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {task.priority}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          {task.status === 'OPEN' && (
            <button
              onClick={() => handleStartTask(task.id)}
              disabled={actionLoading}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1"
            >
              <Wrench className="w-3 h-3" /> Start
            </button>
          )}

          <Link
            to={`/work-orders/${task.id}`}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1"
          >
            Details <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>
    );
  };

  const totalTasks =
    (taskGroups?.overdueTasks?.length || 0) +
    (taskGroups?.todayTasks?.length || 0) +
    (taskGroups?.thisWeekTasks?.length || 0) +
    (taskGroups?.laterTasks?.length || 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <CheckSquare className="w-7 h-7 text-teal-600" /> My Assigned Work Orders &amp; Tasks
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Personal technician workbench categorized by delivery deadline and urgency.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto bg-white px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 shadow-sm">
          <span>Active Tasks Assigned:</span>
          <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-extrabold">
            {totalTasks}
          </span>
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
      ) : totalTasks === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">All clear! No pending tasks</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You do not have any open or in-progress work orders assigned to your account right now.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Overdue Lane */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b-2 border-rose-500">
              <span className="font-bold text-xs uppercase tracking-wider text-rose-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Overdue
              </span>
              <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                {taskGroups?.overdueTasks?.length || 0}
              </span>
            </div>
            <div className="space-y-3">
              {taskGroups?.overdueTasks?.length > 0 ? (
                taskGroups.overdueTasks.map((t) => renderTaskCard(t, true))
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center italic">No overdue tasks</p>
              )}
            </div>
          </div>

          {/* Today Lane */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b-2 border-blue-500">
              <span className="font-bold text-xs uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Due Today
              </span>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                {taskGroups?.todayTasks?.length || 0}
              </span>
            </div>
            <div className="space-y-3">
              {taskGroups?.todayTasks?.length > 0 ? (
                taskGroups.todayTasks.map((t) => renderTaskCard(t))
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center italic">No tasks due today</p>
              )}
            </div>
          </div>

          {/* This Week Lane */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b-2 border-indigo-500">
              <span className="font-bold text-xs uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> This Week
              </span>
              <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                {taskGroups?.thisWeekTasks?.length || 0}
              </span>
            </div>
            <div className="space-y-3">
              {taskGroups?.thisWeekTasks?.length > 0 ? (
                taskGroups.thisWeekTasks.map((t) => renderTaskCard(t))
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center italic">No tasks this week</p>
              )}
            </div>
          </div>

          {/* Later Lane */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b-2 border-slate-400">
              <span className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Scheduled Later
              </span>
              <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                {taskGroups?.laterTasks?.length || 0}
              </span>
            </div>
            <div className="space-y-3">
              {taskGroups?.laterTasks?.length > 0 ? (
                taskGroups.laterTasks.map((t) => renderTaskCard(t))
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center italic">No future scheduled tasks</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
