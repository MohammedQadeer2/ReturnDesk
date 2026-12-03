// POST /api/returns/[id]/approve - Approve return request

import { NextRequest, NextResponse } from 'next/server'
import { approveRequest } from '@/services/returnService'
import { ApproveRequestSchema } from '@/lib/schemas'
import { handleApiError } from '@/lib/apiError'

/**
 * POST /api/returns/[id]/approve
 * Approve a return request with resolution details
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    
    // Validate request body
    const validated = ApproveRequestSchema.parse(body)
    
    // Approve request
    const result = await approveRequest(id, validated)
    
    return NextResponse.json({ data: result }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}
