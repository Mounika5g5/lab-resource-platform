import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Download,
  Calendar,
  RotateCw,
  Eye,
  Filter,
  CheckCircle2,
} from 'lucide-react';
import {
  getReportRegistry,
  getReportData,
  exportReportPdf,
  exportReportExcel,
} from '../api/reportApi';

export default function Reports() {
  const [registry, setRegistry] = useState([]);
  const [selectedType, setSelectedType] = useState('UTILIZATION');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchRegistry();
  }, []);

  const fetchRegistry = async () => {
    try {
      const data = await getReportRegistry();
      const list = Array.isArray(data) ? data : [];
      setRegistry(list);
      if (list.length > 0) setSelectedType(list[0].type || list[0].id || 'UTILIZATION');
    } catch (err) {
      console.error('Failed to load report registry', err);
    }
  };

  const handlePreview = async (e) => {
    if (e) e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const data = await getReportData(selectedType, from || null, to || null);
      setReportData(data);
    } catch (err) {
      setError(err.message || 'Failed to generate report preview.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      setExportingPdf(true);
      const blob = await exportReportPdf(selectedType, from || null, to || null);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${selectedType}_Report_${new Date().toISOString().slice(0, 10)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to export PDF report: ' + (err.message || err));
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      const blob = await exportReportExcel(selectedType, from || null, to || null);
      const url = window.URL.createObjectURL(
        new Blob([blob], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        })
      );
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${selectedType}_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to export Excel report: ' + (err.message || err));
    } finally {
      setExportingExcel(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
          <FileSpreadsheet className="w-7 h-7 text-teal-600" /> Export &amp; Reporting Engine
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Generate formal audit, utilization, maintenance, calibration, and financial reports in PDF and Excel (.xlsx) formats.
        </p>
      </div>

      {/* Control Configuration Panel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <form onSubmit={handlePreview} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Report Category
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
            >
              {registry.length > 0 ? (
                registry.map((r) => (
                  <option key={r.type || r.id} value={r.type || r.id}>
                    {r.name || r.title || r.type}
                  </option>
                ))
              ) : (
                <>
                  <option value="UTILIZATION">Equipment Utilization &amp; Booking Hours</option>
                  <option value="MAINTENANCE">Maintenance Outages &amp; Work Orders</option>
                  <option value="FINANCIAL">Department Billing &amp; Usage Revenue</option>
                  <option value="INTER_INSTITUTION">Cross-Institution Sharing &amp; Resource Exchanges</option>
                  <option value="CALIBRATION">Equipment Calibration Compliance &amp; Audits</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Start Date (Optional)
            </label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              End Date (Optional)
            </label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
            >
              {loading ? (
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}{' '}
              Preview Data
            </button>
          </div>
        </form>

        {/* Export Buttons */}
        <div className="flex flex-wrap items-center justify-between pt-4 border-t border-slate-100 gap-3">
          <span className="text-xs text-slate-400 font-medium">
            Export data stream directly to standard enterprise formats:
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exportingPdf}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              {exportingPdf ? (
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}{' '}
              Export PDF
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exportingExcel}
              className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              {exportingExcel ? (
                <RotateCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}{' '}
              Export Excel (.xlsx)
            </button>
          </div>
        </div>
      </div>

      {/* Preview Table */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
          {error}
        </div>
      )}

      {reportData && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {reportData.reportTitle || selectedType}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Date Range: {reportData.dateRange || 'All Time'} • Generated at{' '}
                {reportData.generatedAt ? new Date(reportData.generatedAt).toLocaleString() : new Date().toLocaleString()}
              </p>
            </div>
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200 self-start">
              {reportData.rows?.length || 0} records
            </span>
          </div>

          {reportData.rows && reportData.rows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-semibold">
                  <tr>
                    {reportData.columns?.map((col, idx) => (
                      <th key={idx} className="px-4 py-3">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {reportData.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/60">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-3 font-medium">
                          {cell !== null && cell !== undefined ? String(cell) : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs">
              No matching records found for the selected parameters.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
