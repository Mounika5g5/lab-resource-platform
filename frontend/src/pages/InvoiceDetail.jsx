import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  FileText,
  Download,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeft,
  DollarSign,
  Building,
  RotateCw,
  Send,
  CreditCard,
} from 'lucide-react';
import {
  getInvoice,
  issueInvoice,
  payInvoice,
  cancelInvoice,
  downloadInvoicePdf,
} from '../api/billingApi';
import { useAuth } from '../context/AuthContext';
import { canManageBilling, canGenerateInvoices } from '../utils/roleHelper';

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getInvoice(id);
      setInvoice(data);
    } catch (err) {
      setError(err.message || 'Failed to load invoice details.');
    } finally {
      setLoading(false);
    }
  };

  const handleIssue = async () => {
    if (!window.confirm('Issue this invoice? It will become visible to the department as a formal statement.')) return;
    try {
      setActionLoading(true);
      await issueInvoice(id);
      fetchInvoice();
    } catch (err) {
      alert(err.message || 'Failed to issue invoice.');
    } finally {
      setActionLoading(false);
    }
  };

  const handlePay = async () => {
    if (!window.confirm('Mark this invoice as fully paid?')) return;
    try {
      setActionLoading(true);
      await payInvoice(id);
      fetchInvoice();
    } catch (err) {
      alert(err.message || 'Failed to record payment.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Cancel this invoice? Associated usage charges will return to unbilled status.')) return;
    try {
      setActionLoading(true);
      await cancelInvoice(id);
      fetchInvoice();
    } catch (err) {
      alert(err.message || 'Failed to cancel invoice.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      const blob = await downloadInvoicePdf(id);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${invoice.invoiceNumber || 'Invoice'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to download PDF invoice: ' + (err.message || err));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Paid
          </span>
        );
      case 'ISSUED':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3.5 h-3.5" /> Issued
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
            <XCircle className="w-3.5 h-3.5" /> Cancelled
          </span>
        );
      case 'DRAFT':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            Draft Statement
          </span>
        );
    }
  };

  const isBillingAdmin = canManageBilling(user);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 flex justify-center items-center">
        <RotateCw className="w-8 h-8 text-teal-600 animate-spin" />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800">
          <p className="font-semibold">{error || 'Invoice not found.'}</p>
          <Link
            to="/billing/invoices"
            className="inline-flex items-center gap-2 mt-4 text-sm font-medium text-rose-700 hover:text-rose-900"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Invoices
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/billing/invoices')}
            className="p-2 hover:bg-slate-200 rounded-xl transition text-slate-600"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {invoice.invoiceNumber}
              </h1>
              {getStatusBadge(invoice.status)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Department:{' '}
              <span className="font-semibold text-slate-800">{invoice.departmentName}</span> •{' '}
              {invoice.institutionName}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            {downloadingPdf ? (
              <RotateCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}{' '}
            Download PDF
          </button>

          {isBillingAdmin && (
            <>
              {invoice.status === 'DRAFT' && canGenerateInvoices(user) && (
                <button
                  onClick={handleIssue}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" /> Issue Invoice
                </button>
              )}

              {invoice.status === 'ISSUED' && (
                <button
                  onClick={handlePay}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Mark Paid
                </button>
              )}

              {invoice.status !== 'PAID' && invoice.status !== 'CANCELLED' && canGenerateInvoices(user) && (
                <button
                  onClick={handleCancel}
                  disabled={actionLoading}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Invoice Card (Print-styled) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-8">
        {/* Invoice Header Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
          <div>
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Billed To</h2>
            <div className="mt-2 space-y-1 text-xs text-slate-700">
              <p className="text-sm font-bold text-slate-900">{invoice.departmentName}</p>
              <p>{invoice.institutionName || 'Host Academic Institution'}</p>
              <p className="text-slate-400">Institutional Laboratory Resource Account</p>
            </div>
          </div>

          <div className="md:text-right space-y-1 text-xs text-slate-700">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Statement Info</h2>
            <div className="mt-2 space-y-1">
              <p>
                <span className="text-slate-500">Period: </span>
                <span className="font-semibold text-slate-900">
                  {(invoice.periodStart || invoice.billingPeriodStart)
                    ? new Date(invoice.periodStart || invoice.billingPeriodStart).toLocaleDateString()
                    : '-'}{' '}
                  to {(invoice.periodEnd || invoice.billingPeriodEnd)
                    ? new Date(invoice.periodEnd || invoice.billingPeriodEnd).toLocaleDateString()
                    : '-'}
                </span>
              </p>
              <p>
                <span className="text-slate-500">Payment Due: </span>
                <span className="font-semibold text-slate-900">
                  {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'Upon receipt'}
                </span>
              </p>
              {invoice.issuedAt && (
                <p>
                  <span className="text-slate-500">Issued On: </span>
                  <span>{new Date(invoice.issuedAt).toLocaleDateString()}</span>
                </p>
              )}
              {invoice.paidAt && (
                <p className="text-emerald-700 font-semibold">
                  Paid On: {new Date(invoice.paidAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
            Itemized Usage Sessions
          </h3>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
              <tr>
                <th className="px-4 py-3">Equipment / Service</th>
                <th className="px-4 py-3">Booking Ref</th>
                <th className="px-4 py-3 text-right">Hours</th>
                <th className="px-4 py-3 text-right">Hourly Rate</th>
                <th className="px-4 py-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {(invoice.lineItems || invoice.items)?.length > 0 ? (
                (invoice.lineItems || invoice.items).map((item) => {
                  const hours = item.hours ?? (item.durationMinutes != null ? item.durationMinutes / 60.0 : 0);
                  const rate = item.rate ?? item.hourlyRate ?? 0;
                  const amount = item.amount ?? item.totalCost ?? 0;
                  return (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">{item.equipmentName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {item.equipmentModel || item.equipmentCode || 'Lab Instrument'}
                        {item.userName ? ` • ${item.userName}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-500">
                      {item.bookingReference || (item.bookingId ? `BK-${item.bookingId}` : 'Usage Record')}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium">
                      {Number(hours).toFixed(2)} hrs
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate-500">
                      ${Number(rate).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                      ${Number(amount).toFixed(2)}
                    </td>
                  </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    No individual line items recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Summary Totals */}
        <div className="flex justify-end pt-4 border-t border-slate-100">
          <div className="w-72 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal:</span>
              <span className="font-semibold text-slate-900">
                ${(invoice.subtotalAmount ?? invoice.totalAmount ?? 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tax / Institutional Fee:</span>
              <span className="font-semibold text-slate-900">
                ${(invoice.taxAmount ?? 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Balance Due:</span>
              <span className="text-teal-700">
                ${(invoice.totalAmount ?? 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
