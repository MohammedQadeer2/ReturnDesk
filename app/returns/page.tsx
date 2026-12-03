import Link from 'next/link';
import { formatDate, formatCurrency, getStatusColor } from '@/lib/utils';

interface ReturnRequest {
  id: string;
  reference: string;
  customerName: string;
  customerEmail: string;
  orderNumber: string;
  itemName: string;
  itemSku: string;
  quantity: number;
  purchasePrice: number;
  returnReason: string;
  status: string;
  createdAt: string;
}

interface PaginationData {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

interface ApiResponse {
  data: {
    items: ReturnRequest[];
    pagination: PaginationData;
  };
}

async function getReturns(searchParams: { page?: string; status?: string; search?: string }): Promise<ApiResponse> {
  const params = new URLSearchParams();
  if (searchParams.page) params.set('page', searchParams.page);
  if (searchParams.status) params.set('status', searchParams.status);
  if (searchParams.search) params.set('search', searchParams.search);

  const url = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'}/api/returns?${params.toString()}`;
  
  const res = await fetch(url, { cache: 'no-store' });
  
  if (!res.ok) {
    throw new Error('Failed to fetch returns');
  }
  
  return res.json();
}

export default async function ReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; search?: string }>;
}) {
  const params = await searchParams;
  const response = await getReturns(params);
  const returns = response.data.items || [];
  const pagination = response.data.pagination;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Return Requests</h1>
        <Link
          href="/returns/new"
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          + New Return
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-4">
        <form action="/returns" method="get" className="flex gap-2 flex-1">
          <input
            type="text"
            name="search"
            placeholder="Search by reference, email, order, or SKU..."
            defaultValue={params.search}
            className="flex-1 border rounded px-3 py-2"
          />
          <button
            type="submit"
            className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
          >
            Search
          </button>
        </form>

        <form action="/returns" method="get" className="flex gap-2">
          {params.search && <input type="hidden" name="search" value={params.search} />}
          <select
            name="status"
            defaultValue={params.status || ''}
            className="border rounded px-3 py-2"
          >
            <option value="">All Status</option>
            <option value="OPEN">Open</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="COMPLETED">Completed</option>
          </select>
          <button
            type="submit"
            className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Returns List */}
      {returns.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded">
          <p className="text-gray-600">No return requests found</p>
        </div>
      ) : (
        <>
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Reference</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {returns.map((returnReq) => (
                  <tr key={returnReq.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">
                      {returnReq.reference}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div>{returnReq.customerName}</div>
                      <div className="text-gray-500 text-xs">{returnReq.customerEmail}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{returnReq.orderNumber}</td>
                    <td className="px-6 py-4 text-sm">
                      <div>{returnReq.itemName}</div>
                      <div className="text-gray-500 text-xs">{returnReq.itemSku}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{returnReq.quantity}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">{formatCurrency(returnReq.purchasePrice)}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-semibold rounded ${getStatusColor(returnReq.status)}`}>
                        {returnReq.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(returnReq.createdAt)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <Link
                        href={`/returns/${returnReq.id}`}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="mt-6 flex justify-center gap-2">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
                <Link
                  key={page}
                  href={`/returns?page=${page}${params.status ? `&status=${params.status}` : ''}${params.search ? `&search=${params.search}` : ''}`}
                  className={`px-4 py-2 rounded ${
                    page === pagination.page
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {page}
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
