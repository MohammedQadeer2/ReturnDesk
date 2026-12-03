'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatDate, formatCurrency, getStatusColor } from '@/lib/utils';

interface ReturnRequest {
  id: string;
  referenceNumber: string;
  customerName: string;
  customerEmail: string;
  phoneNumber: string;
  orderNumber: string;
  purchaseDate: string;
  itemName: string;
  itemSku: string;
  quantity: number;
  purchasePrice: number;
  reason: string;
  description: string;
  status: string;
  resolutionType: string | null;
  refundAmount: number | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface Note {
  id: string;
  content: string;
  createdAt: string;
}

export default function ReturnDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [returnReq, setReturnReq] = useState<ReturnRequest | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Approve form
  const [showApproveForm, setShowApproveForm] = useState(false);
  const [resolutionType, setResolutionType] = useState('REFUND');
  const [refundAmount, setRefundAmount] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  
  // Reject form
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  
  // Add note form
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteContent, setNoteContent] = useState('');

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    try {
      setLoading(true);
      setError(null);
      
      const [returnRes, notesRes] = await Promise.all([
        fetch(`/api/returns/${id}`),
        fetch(`/api/returns/${id}/notes`),
      ]);

      if (!returnRes.ok) {
        throw new Error('Failed to fetch return request');
      }

      const returnData = await returnRes.json();
      setReturnReq(returnData.data);

      if (notesRes.ok) {
        const notesData = await notesRes.json();
        setNotes(notesData.data || []);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove() {
    if (!refundAmount) {
      alert('Please enter refund amount');
      return;
    }

    try {
      setActionLoading(true);
      const res = await fetch(`/api/returns/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resolutionType,
          refundAmount: Math.round(parseFloat(refundAmount) * 100),
          adminNotes,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to approve return');
      }

      setShowApproveForm(false);
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject() {
    if (!rejectReason) {
      alert('Please enter rejection reason');
      return;
    }

    try {
      setActionLoading(true);
      const res = await fetch(`/api/returns/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminNotes: rejectReason,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to reject return');
      }

      setShowRejectForm(false);
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleComplete() {
    if (!confirm('Mark this return as completed?')) return;

    try {
      setActionLoading(true);
      const res = await fetch(`/api/returns/${id}/complete`, {
        method: 'POST',
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to complete return');
      }

      await fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleAddNote() {
    if (!noteContent) {
      alert('Please enter note content');
      return;
    }

    try {
      setActionLoading(true);
      const res = await fetch(`/api/returns/${id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: noteContent,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to add note');
      }

      setShowNoteForm(false);
      setNoteContent('');
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (error || !returnReq) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 rounded p-4 text-red-700">
          {error || 'Return request not found'}
        </div>
        <Link href="/returns" className="text-blue-600 hover:underline mt-4 inline-block">
          ← Back to Returns
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <Link href="/returns" className="text-blue-600 hover:underline">
          ← Back to Returns
        </Link>
      </div>

      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h1 className="text-3xl font-bold">{returnReq.referenceNumber}</h1>
            <p className="text-gray-600 mt-1">Created {formatDate(returnReq.createdAt)}</p>
          </div>
          <span className={`px-4 py-2 text-sm font-semibold rounded ${getStatusColor(returnReq.status)}`}>
            {returnReq.status.replace('_', ' ')}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-4">
          {returnReq.status === 'OPEN' && (
            <button
              onClick={() => setShowApproveForm(!showApproveForm)}
              disabled={actionLoading}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
            >
              Approve
            </button>
          )}
          {returnReq.status === 'OPEN' && (
            <button
              onClick={() => setShowRejectForm(!showRejectForm)}
              disabled={actionLoading}
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:bg-gray-400"
            >
              Reject
            </button>
          )}
          {returnReq.status === 'APPROVED' && (
            <button
              onClick={handleComplete}
              disabled={actionLoading}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              Mark as Completed
            </button>
          )}
          <button
            onClick={() => setShowNoteForm(!showNoteForm)}
            disabled={actionLoading}
            className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 disabled:bg-gray-400"
          >
            Add Note
          </button>
        </div>

        {/* Approve Form */}
        {showApproveForm && (
          <div className="mt-4 p-4 bg-gray-50 rounded border">
            <h3 className="font-semibold mb-3">Approve Return Request</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Resolution Type</label>
                <select
                  value={resolutionType}
                  onChange={(e) => setResolutionType(e.target.value)}
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="REFUND">Refund</option>
                  <option value="EXCHANGE">Exchange</option>
                  <option value="STORE_CREDIT">Store Credit</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Refund Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  placeholder={`Max: ${(returnReq.purchasePrice / 100).toFixed(2)}`}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Admin Notes (optional)</label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleApprove}
                  disabled={actionLoading}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:bg-gray-400"
                >
                  Confirm Approval
                </button>
                <button
                  onClick={() => setShowApproveForm(false)}
                  className="border px-4 py-2 rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reject Form */}
        {showRejectForm && (
          <div className="mt-4 p-4 bg-gray-50 rounded border">
            <h3 className="font-semibold mb-3">Reject Return Request</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Rejection Reason</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  placeholder="Explain why this return is being rejected..."
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleReject}
                  disabled={actionLoading}
                  className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:bg-gray-400"
                >
                  Confirm Rejection
                </button>
                <button
                  onClick={() => setShowRejectForm(false)}
                  className="border px-4 py-2 rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Note Form */}
        {showNoteForm && (
          <div className="mt-4 p-4 bg-gray-50 rounded border">
            <h3 className="font-semibold mb-3">Add Note</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Note Content</label>
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={3}
                  placeholder="Enter note content..."
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddNote}
                  disabled={actionLoading}
                  className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 disabled:bg-gray-400"
                >
                  Add Note
                </button>
                <button
                  onClick={() => setShowNoteForm(false)}
                  className="border px-4 py-2 rounded hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Customer Information */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Customer Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-600">Name</p>
            <p className="font-medium">{returnReq.customerName}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Email</p>
            <p className="font-medium">{returnReq.customerEmail}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Phone</p>
            <p className="font-medium">{returnReq.phoneNumber}</p>
          </div>
        </div>
      </div>

      {/* Order Information */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Order Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Order Number</p>
            <p className="font-medium">{returnReq.orderNumber}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Purchase Date</p>
            <p className="font-medium">{formatDate(returnReq.purchaseDate)}</p>
          </div>
        </div>
      </div>

      {/* Item Information */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Item Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Item Name</p>
            <p className="font-medium">{returnReq.itemName}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">SKU</p>
            <p className="font-medium">{returnReq.itemSku}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Quantity</p>
            <p className="font-medium">{returnReq.quantity}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Purchase Price</p>
            <p className="font-medium">{formatCurrency(returnReq.purchasePrice)}</p>
          </div>
        </div>
      </div>

      {/* Return Details */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Return Details</h2>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600">Reason</p>
            <p className="font-medium">{returnReq.reason.replace('_', ' ')}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Description</p>
            <p className="font-medium">{returnReq.description}</p>
          </div>
          {returnReq.resolutionType && (
            <div>
              <p className="text-sm text-gray-600">Resolution Type</p>
              <p className="font-medium">{returnReq.resolutionType.replace('_', ' ')}</p>
            </div>
          )}
          {returnReq.refundAmount !== null && (
            <div>
              <p className="text-sm text-gray-600">Refund Amount</p>
              <p className="font-medium">{formatCurrency(returnReq.refundAmount)}</p>
            </div>
          )}
          {returnReq.adminNotes && (
            <div>
              <p className="text-sm text-gray-600">Admin Notes</p>
              <p className="font-medium">{returnReq.adminNotes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Notes */}
      <div className="bg-white shadow rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Notes ({notes.length})</h2>
        {notes.length === 0 ? (
          <p className="text-gray-600">No notes yet</p>
        ) : (
          <div className="space-y-3">
            {notes.map((note) => (
              <div key={note.id} className="border-l-4 border-blue-500 pl-4 py-2">
                <p className="font-medium">{note.content}</p>
                <p className="text-sm text-gray-600 mt-1">
                  {formatDate(note.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
