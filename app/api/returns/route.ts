// POST /api/returns - Create return request
// GET /api/returns - List return requests with filters

import { NextRequest, NextResponse } from 'next/server'
import { createRequest, listRequests } from '@/services/returnService'
import { CreateRequestSchema, ListQuerySchema } from '@/lib/schemas'
import { handleApiError } from '@/lib/apiError'

/**
 * POST /api/returns
 * Create a new return request
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate request body
    const validated = CreateRequestSchema.parse(body)
    
    // Create request
    const result = await createRequest(validated)
    
    return NextResponse.json({ data: result }, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * GET /api/returns
 * List return requests with server-side filtering, search, sort, and pagination
 */
export async function GET(request: NextRequest) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const params = Object.fromEntries(searchParams.entries())
    
    // Validate query parameters
    const validated = ListQuerySchema.parse(params)
    
    // Get paginated results
    const result = await listRequests(validated)
    
    return NextResponse.json({ data: result }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}
