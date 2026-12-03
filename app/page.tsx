'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatStatus, formatReason } from '@/lib/utils'

interface Stats {
  byStatus: Record<string, number>
  byReason: Record<string, number>
  total: number
  recentRequests: number
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStats()
  }, [])

  async function fetchStats() {
    try {
      const res = await fetch('/api/stats')
      if (!res.ok) throw new Error('Failed to fetch stats')
      const data = await res.json()
      setStats(data.data)
    } catch (err) {
      setError('Failed to load statistics')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-48"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
            {error}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">ReturnDesk</h1>
          <p className="text-gray-600 mt-1">Returns Management Dashboard</p>
        </div>

        {/* Quick Actions */}
        <div className="mb-8 flex gap-4">
          <Link
            href="/returns"
            className="bg-white px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition"
          >
            View All Returns
          </Link>
          <Link
            href="/returns/new"
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Create Return Request
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-600">Total Requests</div>
            <div className="text-3xl font-bold text-gray-900 mt-2">{stats?.total || 0}</div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-600">Recent (7 days)</div>
            <div className="text-3xl font-bold text-blue-600 mt-2">{stats?.recentRequests || 0}</div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-600">In Review</div>
            <div className="text-3xl font-bold text-yellow-600 mt-2">
              {stats?.byStatus?.IN_REVIEW || 0}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-sm font-medium text-gray-600">Completed</div>
            <div className="text-3xl font-bold text-green-600 mt-2">
              {stats?.byStatus?.COMPLETED || 0}
            </div>
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">By Status</h2>
            <div className="space-y-3">
              {stats?.byStatus && Object.entries(stats.byStatus).map(([status, count]) => (
                <div key={status} className="flex justify-between items-center">
                  <span className="text-gray-700">{formatStatus(status)}</span>
                  <span className="font-semibold text-gray-900">{count}</span>
                </div>
              ))}
              {(!stats?.byStatus || Object.keys(stats.byStatus).length === 0) && (
                <p className="text-gray-500 text-sm">No requests yet</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">By Reason</h2>
            <div className="space-y-3">
              {stats?.byReason && Object.entries(stats.byReason).map(([reason, count]) => (
                <div key={reason} className="flex justify-between items-center">
                  <span className="text-gray-700">{formatReason(reason)}</span>
                  <span className="font-semibold text-gray-900">{count}</span>
                </div>
              ))}
              {(!stats?.byReason || Object.keys(stats.byReason).length === 0) && (
                <p className="text-gray-500 text-sm">No requests yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
