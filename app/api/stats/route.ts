// GET /api/stats - Get dashboard statistics

import { NextRequest, NextResponse } from 'next/server'
import { getStats } from '@/services/statsService'
import { handleApiError } from '@/lib/apiError'

/**
 * GET /api/stats
 * Get dashboard statistics (counts by status, reason, totals)
 */
export async function GET(request: NextRequest) {
  try {
    const result = await getStats()
    return NextResponse.json({ data: result }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}
