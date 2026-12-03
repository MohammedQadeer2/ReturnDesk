// Statistics Service
// Dashboard statistics and aggregations

import { prisma } from '@/lib/prisma'
import { DashboardStats } from '@/types'

/**
 * Get dashboard statistics
 * - Counts by status
 * - Counts by return reason
 * - Total active requests
 * - Recent requests (last 7 days)
 */
export async function getStats(): Promise<DashboardStats> {
  // Get counts by status
  const byStatusRaw = await prisma.returnRequest.groupBy({
    by: ['status'],
    where: { isDeleted: false },
    _count: true,
  })
  
  // Get counts by return reason
  const byReasonRaw = await prisma.returnRequest.groupBy({
    by: ['returnReason'],
    where: { isDeleted: false },
    _count: true,
  })
  
  // Get total count
  const total = await prisma.returnRequest.count({
    where: { isDeleted: false },
  })
  
  // Get recent requests (last 7 days)
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
  
  const recentRequests = await prisma.returnRequest.count({
    where: {
      isDeleted: false,
      createdAt: {
        gte: sevenDaysAgo,
      },
    },
  })
  
  // Format status counts
  const byStatus: Record<string, number> = {}
  byStatusRaw.forEach((item) => {
    byStatus[item.status] = item._count
  })
  
  // Format reason counts
  const byReason: Record<string, number> = {}
  byReasonRaw.forEach((item) => {
    byReason[item.returnReason] = item._count
  })
  
  return {
    byStatus,
    byReason,
    total,
    recentRequests,
  }
}
