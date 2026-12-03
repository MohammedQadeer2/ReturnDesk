// GET /api/returns/[id] - Get single return request
// PATCH /api/returns/[id] - Update return request
// DELETE /api/returns/[id] - Soft delete return request

import { NextRequest, NextResponse } from 'next/server'
import { getRequest, updateRequest, deleteRequest } from '@/services/returnService'
import { UpdateRequestSchema } from '@/lib/schemas'
import { handleApiError } from '@/lib/apiError'

/**
 * GET /api/returns/[id]
 * Get a single return request with notes
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const result = await getRequest(id)
    return NextResponse.json({ data: result }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PATCH /api/returns/[id]
 * Update a return request (with business rule validation)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    
    // Validate request body
    const validated = UpdateRequestSchema.parse(body)
    
    // Update request
    const result = await updateRequest(id, validated)
    
    return NextResponse.json({ data: result }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/returns/[id]
 * Soft delete a return request (only if eligible)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await deleteRequest(id)
    
    return NextResponse.json(
      {
        data: {
          id,
          message: 'Return request deleted successfully',
        },
      },
      { status: 200 }
    )
  } catch (error) {
    return handleApiError(error)
  }
}
