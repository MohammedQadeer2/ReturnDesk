// POST /api/returns/[id]/reject - Reject return request

import { NextRequest, NextResponse } from 'next/server'
import { rejectRequest } from '@/services/returnService'
import { RejectRequestSchema } from '@/lib/schemas'
import { handleApiError } from '@/lib/apiError'

/**
 * POST /api/returns/[id]/reject
 * Reject a return request with optional reason
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    
    // Validate request body
    const validated = RejectRequestSchema.parse(body)
    
    // Reject request
    const result = await rejectRequest(id, validated.reason)
    
    return NextResponse.json({ data: result }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}
