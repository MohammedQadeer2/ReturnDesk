// POST /api/returns/[id]/complete - Complete approved return request

import { NextRequest, NextResponse } from 'next/server'
import { completeRequest } from '@/services/returnService'
import { CompleteRequestSchema } from '@/lib/schemas'
import { handleApiError } from '@/lib/apiError'

/**
 * POST /api/returns/[id]/complete
 * Complete an approved return request
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    
    // Validate request body
    const validated = CompleteRequestSchema.parse(body)
    
    // Complete request
    const result = await completeRequest(id, validated.note)
    
    return NextResponse.json({ data: result }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}
